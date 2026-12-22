"use client";

import { useDeferredValue, useEffect, useId, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";

/* ================================================================== */
/* Types                                                              */
/* ================================================================== */

type Primitive = string | number | boolean | Date | null | undefined;

export type DataTableColumn<T> = {
  id: string;
  header: string;
  /** The raw value — used for sorting, searching, facets and CSV. */
  value: (row: T) => Primitive;
  /** Custom cell. Defaults to the formatted value. */
  cell?: (row: T) => ReactNode;
  align?: "left" | "right" | "center";
  /** CSS width, e.g. "8rem". */
  width?: string;
  sortable?: boolean;
  /** Include in the search box (default true for text columns). */
  searchable?: boolean;
  /** Show a filter menu built from this column's distinct values. */
  facet?: boolean;
  /** Column can be hidden from the Columns menu (default true). */
  hideable?: boolean;
  defaultHidden?: boolean;
  /** Shown in the footer, computed from all rows that match the current search and filters. */
  summary?: (rows: T[]) => ReactNode;
  /** Value written to CSV (defaults to value). */
  csv?: (row: T) => string | number;
  /** Used as the card title on narrow screens. */
  primary?: boolean;
  /** Take the full card width on narrow screens (e.g. a customer with an email). */
  wide?: boolean;
};

export type BulkActionResult = void | string | { message: string; undo?: () => void };

export type DataTableBulkAction<T> = {
  label: string;
  icon?: ReactNode;
  tone?: "default" | "danger";
  /** Ask before running (native confirm-free: a second click confirms). */
  confirm?: boolean;
  run: (rows: T[]) => BulkActionResult | Promise<BulkActionResult>;
};

export type SortRule = { id: string; dir: "asc" | "desc" };

export type DataTableProps<T> = {
  rows: T[];
  columns: DataTableColumn<T>[];
  getRowId: (row: T) => string;
  title?: string;
  description?: string;
  /** Word used in counts and messages, e.g. ["invoice", "invoices"]. */
  noun?: [string, string];
  selectable?: boolean;
  bulkActions?: DataTableBulkAction<T>[];
  /** Expandable detail under a row. */
  renderDetail?: (row: T) => ReactNode;
  pageSizes?: number[];
  initialPageSize?: number;
  initialSort?: SortRule[];
  /** Remember column visibility, density and page size in localStorage. */
  storageKey?: string;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  emptyState?: { title: string; description?: string; action?: ReactNode };
  csvFilename?: string;
  searchPlaceholder?: string;
  onSelectionChange?: (ids: string[]) => void;
  className?: string;
};

/* ================================================================== */
/* Helpers                                                            */
/* ================================================================== */

const MONO = 'ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace';
const GRAIN =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .5 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")";

const toText = (v: Primitive): string => {
  if (v === null || v === undefined) return "";
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  return String(v);
};

const compare = (a: Primitive, b: Primitive): number => {
  const empty = (v: Primitive) => v === null || v === undefined || v === "";
  if (empty(a) && empty(b)) return 0;
  if (empty(a)) return 1; // blanks last
  if (empty(b)) return -1;
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
  if (typeof a === "number" && typeof b === "number") return a - b;
  if (typeof a === "boolean" && typeof b === "boolean") return Number(a) - Number(b);
  return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: "base" });
};

const csvCell = (v: string | number) => {
  const s = String(v);
  return /[",\n\r]/.test(s) || /^[=+\-@]/.test(s) ? `"${(/^[=+\-@]/.test(s) ? "'" : "") + s.replace(/"/g, '""')}"` : s;
};

/** Build CSV text (formula-injection safe) from rows and columns. */
export function toCSV<T>(rows: T[], columns: DataTableColumn<T>[]): string {
  const head = columns.map((c) => csvCell(c.header)).join(",");
  const body = rows.map((r) => columns.map((c) => csvCell(c.csv ? c.csv(r) : toText(c.value(r)))).join(","));
  return [head, ...body].join("\r\n");
}

function download(filename: string, text: string) {
  const url = URL.createObjectURL(new Blob(["\ufeff" + text], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function pageList(page: number, count: number): (number | "…")[] {
  if (count <= 7) return Array.from({ length: count }, (_, i) => i);
  const set = new Set([0, count - 1, page - 1, page, page + 1].filter((p) => p >= 0 && p < count));
  const sorted = [...set].sort((a, b) => a - b);
  const out: (number | "…")[] = [];
  sorted.forEach((p, i) => {
    if (i && p - sorted[i - 1] > 1) out.push("…");
    out.push(p);
  });
  return out;
}

const Icon = ({ d, className = "size-4" }: { d: string; className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);
const I = {
  search: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3",
  filter: "M3 5h18M6 12h12M10 19h4",
  cols: "M4 4h16v16H4zM10 4v16M15 4v16",
  rows: "M4 6h16M4 12h16M4 18h16",
  down: "M12 4v12M6 11l6 6 6-6M5 20h14",
  chev: "M9 6l6 6-6 6",
  x: "M18 6 6 18M6 6l12 12",
  check: "M5 12l5 5L20 7",
  alert: "M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z",
};

/* ---------- small popover (menu) ---------- */
function Popover({ label, badge, icon, children, align = "left" }: { label: string; badge?: number; icon: string; children: ReactNode; align?: "left" | "right" }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        btn.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  return (
    <div ref={wrap} className="relative">
      <button
        ref={btn}
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-[13px] font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--dt-accent)] ${
          badge ? "border-[var(--dt-accent)]/40 bg-[var(--dt-accent)]/[.06] text-[var(--dt-accent)]" : "border-[var(--dt-rule)] bg-white text-[var(--dt-ink)]/80 hover:text-[var(--dt-ink)]"
        }`}
      >
        <Icon d={icon} className="size-3.5" />
        {label}
        {!!badge && <span className="grid h-4.5 min-w-4.5 place-items-center rounded-full bg-[var(--dt-accent)] px-1 text-[10px] font-semibold text-white">{badge}</span>}
      </button>
      {open && (
        <div id={id} className={`dt-pop absolute top-full z-30 mt-1.5 w-60 rounded-xl border border-[var(--dt-rule)] bg-white p-1.5 shadow-[0_18px_40px_-18px_rgba(29,20,48,.35)] ${align === "right" ? "right-0" : "left-0"}`}>
          {children}
        </div>
      )}
    </div>
  );
}

function Check({ checked, indeterminate, onChange, label }: { checked: boolean; indeterminate?: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <span className="relative inline-grid size-5 shrink-0 place-items-center">
      <input
        type="checkbox"
        aria-label={label}
        checked={checked}
        ref={(el) => {
          if (el) el.indeterminate = !!indeterminate;
        }}
        onChange={(e) => onChange(e.target.checked)}
        className="peer size-4 cursor-pointer appearance-none rounded-[5px] border border-[var(--dt-ink)]/30 bg-white transition checked:border-[var(--dt-accent)] checked:bg-[var(--dt-accent)] indeterminate:border-[var(--dt-accent)] indeterminate:bg-[var(--dt-accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--dt-accent)]"
      />
      <svg viewBox="0 0 24 24" className="pointer-events-none absolute size-3 text-white opacity-0 peer-checked:opacity-100" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={I.check} />
      </svg>
      {indeterminate && <span className="pointer-events-none absolute h-[2.5px] w-2 rounded bg-white" aria-hidden="true" />}
    </span>
  );
}

/* ================================================================== */
/* Component                                                          */
/* ================================================================== */

export function DataTable<T>({
  rows,
  columns,
  getRowId,
  title,
  description,
  noun = ["row", "rows"],
  selectable = true,
  bulkActions = [],
  renderDetail,
  pageSizes = [10, 25, 50],
  initialPageSize,
  initialSort = [],
  storageKey,
  loading = false,
  error = null,
  onRetry,
  emptyState,
  csvFilename = "export.csv",
  searchPlaceholder,
  onSelectionChange,
  className = "",
}: DataTableProps<T>) {
  const uid = useId();
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [facets, setFacets] = useState<Record<string, string[]>>({});
  const [sort, setSort] = useState<SortRule[]>(initialSort);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(initialPageSize ?? pageSizes[0]);
  const [hidden, setHidden] = useState<string[]>(() => columns.filter((c) => c.defaultHidden).map((c) => c.id));
  const [density, setDensity] = useState<"comfortable" | "compact">("comfortable");
  const [selected, setSelected] = useState<string[]>([]);
  const [expanded, setExpanded] = useState<string[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [armed, setArmed] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ text: string; tone: "ok" | "error"; undo?: () => void } | null>(null);
  const noticeTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  /* ---------- remembered preferences ---------- */
  const restored = useRef(false);
  useEffect(() => {
    if (!storageKey) return;
    const t = setTimeout(() => {
      try {
        const raw = localStorage.getItem(storageKey);
        if (raw) {
          const p = JSON.parse(raw) as { hidden?: string[]; density?: "comfortable" | "compact"; pageSize?: number };
          if (Array.isArray(p.hidden)) setHidden(p.hidden.filter((id) => columns.some((c) => c.id === id && c.hideable !== false)));
          if (p.density === "compact" || p.density === "comfortable") setDensity(p.density);
          if (p.pageSize && pageSizes.includes(p.pageSize)) setPageSize(p.pageSize);
        }
      } catch {
        /* storage unavailable */
      }
      restored.current = true;
    }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey]);
  useEffect(() => {
    if (!storageKey || !restored.current) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify({ hidden, density, pageSize }));
    } catch {
      /* ignore */
    }
  }, [storageKey, hidden, density, pageSize]);

  useEffect(() => () => clearTimeout(noticeTimer.current), []);
  const showNotice = (n: { text: string; tone: "ok" | "error"; undo?: () => void }) => {
    clearTimeout(noticeTimer.current);
    setNotice(n);
    noticeTimer.current = setTimeout(() => setNotice(null), n.undo ? 8000 : 4500);
  };

  /* ---------- derived data ---------- */
  const visibleCols = columns.filter((c) => !hidden.includes(c.id));
  const facetCols = columns.filter((c) => c.facet);
  const q = deferredQuery.trim().toLowerCase();

  const matches = useMemo(() => {
    const searchCols = columns.filter((c) => c.searchable ?? true);
    const test = (r: T, skip?: string) => {
      if (q && !searchCols.some((c) => toText(c.value(r)).toLowerCase().includes(q))) return false;
      for (const [id, vals] of Object.entries(facets)) {
        if (id === skip || !vals.length) continue;
        const col = columns.find((c) => c.id === id);
        if (col && !vals.includes(toText(col.value(r)))) return false;
      }
      return true;
    };
    return { test, rows: rows.filter((r) => test(r)) };
  }, [rows, columns, q, facets]);
  const filtered = matches.rows;

  const sorted = useMemo(() => {
    if (!sort.length) return filtered;
    const cols = sort.map((s) => ({ col: columns.find((c) => c.id === s.id), dir: s.dir === "asc" ? 1 : -1 })).filter((s) => s.col);
    return filtered
      .map((r, i) => ({ r, i }))
      .sort((a, b) => {
        for (const { col, dir } of cols) {
          const va = col!.value(a.r);
          const vb = col!.value(b.r);
          const blank = (v: Primitive) => v === null || v === undefined || v === "";
          if (blank(va) !== blank(vb)) return blank(va) ? 1 : -1; // blanks always last
          const c = compare(va, vb);
          if (c) return c * dir;
        }
        return a.i - b.i;
      })
      .map((x) => x.r);
  }, [filtered, sort, columns]);

  const pageCount = Math.max(1, Math.ceil(sorted.length / pageSize));
  const safePage = Math.min(page, pageCount - 1);
  const pageRows = sorted.slice(safePage * pageSize, safePage * pageSize + pageSize);

  const rowIds = useMemo(() => new Set(rows.map(getRowId)), [rows, getRowId]);
  const liveSelected = selected.filter((id) => rowIds.has(id)); // drop ids of rows that no longer exist
  const selectedSet = new Set(liveSelected);
  const pageIds = pageRows.map(getRowId);
  const pageAll = pageIds.length > 0 && pageIds.every((id) => selectedSet.has(id));
  const pageSome = pageIds.some((id) => selectedSet.has(id));
  const filteredIds = sorted.map(getRowId);
  const allMatching = filteredIds.length > 0 && filteredIds.every((id) => selectedSet.has(id));

  const setSel = (ids: string[]) => {
    setSelected(ids);
    onSelectionChange?.(ids);
  };
  const toggleRow = (id: string, on: boolean) => setSel(on ? [...liveSelected, id] : liveSelected.filter((x) => x !== id));
  const togglePage = (on: boolean) => setSel(on ? [...new Set([...liveSelected, ...pageIds])] : liveSelected.filter((id) => !pageIds.includes(id)));

  const filtersActive = !!q || Object.values(facets).some((v) => v.length);
  const clearFilters = () => {
    setQuery("");
    setFacets({});
    setPage(0);
  };

  const toggleSort = (id: string, multi: boolean) => {
    setPage(0);
    setSort((s) => {
      const cur = s.find((x) => x.id === id);
      const next: SortRule | null = !cur ? { id, dir: "asc" } : cur.dir === "asc" ? { id, dir: "desc" } : null;
      if (multi) {
        const rest = s.filter((x) => x.id !== id);
        return next ? (cur ? s.map((x) => (x.id === id ? next : x)) : [...rest, next]) : rest;
      }
      return next ? [next] : [];
    });
  };

  const runAction = async (a: DataTableBulkAction<T>) => {
    if (a.confirm && armed !== a.label) {
      setArmed(a.label);
      return;
    }
    setArmed(null);
    const target = rows.filter((r) => selectedSet.has(getRowId(r)));
    setBusy(a.label);
    try {
      const res = await a.run(target);
      const n = target.length;
      const fallback = `${a.label}: ${n} ${n === 1 ? noun[0] : noun[1]}`;
      if (typeof res === "string") showNotice({ text: res, tone: "ok" });
      else if (res && typeof res === "object") showNotice({ text: res.message, tone: "ok", undo: res.undo });
      else showNotice({ text: fallback, tone: "ok" });
      setSel([]);
    } catch (e) {
      showNotice({ text: e instanceof Error ? e.message : "Something went wrong.", tone: "error" });
    } finally {
      setBusy(null);
    }
  };

  const exportCSV = () => {
    const src = liveSelected.length ? sorted.filter((r) => selectedSet.has(getRowId(r))) : sorted;
    download(csvFilename, toCSV(src, visibleCols));
    showNotice({ text: `Exported ${src.length} ${src.length === 1 ? noun[0] : noun[1]} to ${csvFilename}`, tone: "ok" });
  };

  const facetCounts = (col: DataTableColumn<T>) => {
    const counts = new Map<string, number>();
    for (const r of rows) {
      const v = toText(col.value(r));
      if (!counts.has(v)) counts.set(v, 0);
    }
    for (const r of rows) if (matches.test(r, col.id)) counts.set(toText(col.value(r)), (counts.get(toText(col.value(r))) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => compare(a[0], b[0]));
  };

  const fmt = (c: DataTableColumn<T>, r: T) => (c.cell ? c.cell(r) : toText(c.value(r)) || <span className="opacity-35">—</span>);
  const pad = density === "compact" ? "py-2" : "py-3.5";
  const hasSummary = visibleCols.some((c) => c.summary);
  const status = loading ? "loading" : error ? "error" : rows.length === 0 ? "empty" : sorted.length === 0 ? "none" : "ok";
  const countLabel = `${sorted.length.toLocaleString()} ${sorted.length === 1 ? noun[0] : noun[1]}`;

  const style = {
    "--dt-ink": "#1d1430",
    "--dt-paper": "#fbf8f1",
    "--dt-rule": "rgba(29,20,48,.11)",
    "--dt-accent": "#351367",
  } as CSSProperties;

  /* ---------- render ---------- */
  return (
    <section style={style} aria-labelledby={title ? `${uid}-title` : undefined} aria-label={title ? undefined : "Data table"} className={`dt @container relative isolate overflow-hidden rounded-[1.5rem] border border-[var(--dt-rule)] bg-[var(--dt-paper)] text-[var(--dt-ink)] ${className}`}>
      <style>{`
        @keyframes dt-pop { from { opacity: 0; transform: translateY(-4px) scale(.98) } }
        @keyframes dt-shimmer { from { background-position: 200% 0 } to { background-position: -200% 0 } }
        @keyframes dt-in { from { opacity: 0; transform: translateY(6px) } }
        .dt-pop { animation: dt-pop .16s ease-out; transform-origin: top }
        .dt-skel { background: linear-gradient(90deg, rgba(29,20,48,.06) 25%, rgba(29,20,48,.12) 37%, rgba(29,20,48,.06) 63%); background-size: 400% 100%; animation: dt-shimmer 1.4s ease infinite }
        .dt-in { animation: dt-in .22s ease-out }
        @media (prefers-reduced-motion: reduce) { .dt-pop, .dt-skel, .dt-in { animation: none } }
      `}</style>
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 opacity-[.14] mix-blend-multiply" style={{ backgroundImage: GRAIN }} />

      {/* ---------- header ---------- */}
      {(title || description) && (
        <div className="flex flex-col gap-1 px-5 pt-5 @3xl:px-7 @3xl:pt-6">
          {title && (
            <h2 id={`${uid}-title`} className="text-xl font-semibold tracking-[-0.02em] @3xl:text-2xl">
              {title}
            </h2>
          )}
          {description && <p className="max-w-[60ch] text-sm opacity-60">{description}</p>}
        </div>
      )}

      {/* ---------- toolbar ---------- */}
      <div className="flex flex-wrap items-center gap-2 px-5 pt-4 pb-3 @3xl:px-7">
        <label className="relative flex h-9 min-w-0 flex-1 basis-56 items-center">
          <span className="sr-only">Search</span>
          <Icon d={I.search} className="pointer-events-none absolute left-3 size-4 opacity-45" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(0);
            }}
            placeholder={searchPlaceholder ?? `Search ${noun[1]}…`}
            className="h-9 w-full rounded-lg border border-[var(--dt-rule)] bg-white pr-3 pl-9 text-sm outline-none transition placeholder:text-[var(--dt-ink)]/40 focus:border-[var(--dt-accent)] focus:ring-4 focus:ring-[var(--dt-accent)]/10"
          />
        </label>
        {facetCols.map((col) => (
          <Popover key={col.id} label={col.header} icon={I.filter} badge={facets[col.id]?.length}>
            <p className="px-2 pt-1 pb-1.5 text-[10px] font-semibold tracking-[0.18em] uppercase opacity-50" style={{ fontFamily: MONO }}>
              Filter by {col.header}
            </p>
            <div role="group" aria-label={`Filter by ${col.header}`} className="max-h-64 overflow-y-auto">
              {facetCounts(col).map(([val, n]) => {
                const on = facets[col.id]?.includes(val) ?? false;
                return (
                  <label key={val} className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm hover:bg-[var(--dt-accent)]/[.05]">
                    <Check
                      checked={on}
                      label={val || "(blank)"}
                      onChange={(v) => {
                        setPage(0);
                        setFacets((f) => ({ ...f, [col.id]: v ? [...(f[col.id] ?? []), val] : (f[col.id] ?? []).filter((x) => x !== val) }));
                      }}
                    />
                    <span className="flex-1 truncate">{val || "(blank)"}</span>
                    <span className="text-xs tabular-nums opacity-45">{n}</span>
                  </label>
                );
              })}
            </div>
            {!!facets[col.id]?.length && (
              <button type="button" onClick={() => setFacets((f) => ({ ...f, [col.id]: [] }))} className="mt-1 w-full rounded-lg px-2 py-1.5 text-left text-xs font-medium text-[var(--dt-accent)] hover:bg-[var(--dt-accent)]/[.05]">
                Clear filter
              </button>
            )}
          </Popover>
        ))}
        <div className="ml-auto flex items-center gap-2">
          <Popover label="View" icon={I.cols} align="right">
            <p className="px-2 pt-1 pb-1.5 text-[10px] font-semibold tracking-[0.18em] uppercase opacity-50" style={{ fontFamily: MONO }}>
              Columns
            </p>
            {columns.map((c) => (
              <label key={c.id} className={`flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm ${c.hideable === false ? "opacity-45" : "cursor-pointer hover:bg-[var(--dt-accent)]/[.05]"}`}>
                <Check checked={!hidden.includes(c.id)} label={`Show ${c.header}`} onChange={(v) => c.hideable !== false && setHidden((h) => (v ? h.filter((x) => x !== c.id) : [...h, c.id]))} />
                {c.header}
              </label>
            ))}
            <p className="mt-1.5 border-t border-[var(--dt-rule)] px-2 pt-2.5 pb-1.5 text-[10px] font-semibold tracking-[0.18em] uppercase opacity-50" style={{ fontFamily: MONO }}>
              Density
            </p>
            <div role="radiogroup" aria-label="Row density" className="grid grid-cols-2 gap-1 p-1">
              {(["comfortable", "compact"] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  role="radio"
                  aria-checked={density === d}
                  onClick={() => setDensity(d)}
                  className={`h-8 rounded-md text-xs font-medium capitalize transition ${density === d ? "bg-[var(--dt-accent)] text-white" : "bg-[var(--dt-ink)]/[.04] hover:bg-[var(--dt-ink)]/[.08]"}`}
                >
                  {d}
                </button>
              ))}
            </div>
          </Popover>
          <button
            type="button"
            onClick={exportCSV}
            disabled={status !== "ok"}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--dt-rule)] bg-white px-3 text-[13px] font-medium text-[var(--dt-ink)]/80 transition hover:text-[var(--dt-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--dt-accent)] disabled:opacity-40"
          >
            <Icon d={I.down} className="size-3.5" />
            {liveSelected.length ? `Export ${liveSelected.length}` : "Export"}
          </button>
        </div>
      </div>

      {/* active filter chips + count */}
      <div className="flex min-h-7 flex-wrap items-center gap-1.5 px-5 pb-3 text-xs @3xl:px-7">
        <span className="mr-1 tabular-nums opacity-55" style={{ fontFamily: MONO }}>
          {status === "loading" ? "Loading…" : countLabel}
          {sort.length > 0 && status === "ok" && <> · sorted by {sort.map((s) => `${columns.find((c) => c.id === s.id)?.header} ${s.dir === "asc" ? "↑" : "↓"}`).join(", ")}</>}
        </span>
        {Object.entries(facets).flatMap(([id, vals]) =>
          vals.map((v) => (
            <button
              key={id + v}
              type="button"
              onClick={() => setFacets((f) => ({ ...f, [id]: f[id].filter((x) => x !== v) }))}
              className="inline-flex h-6 items-center gap-1 rounded-full bg-[var(--dt-accent)]/[.08] pr-1.5 pl-2.5 font-medium text-[var(--dt-accent)] hover:bg-[var(--dt-accent)]/[.14]"
              aria-label={`Remove filter ${columns.find((c) => c.id === id)?.header}: ${v}`}
            >
              {v || "(blank)"} <Icon d={I.x} className="size-3" />
            </button>
          )),
        )}
        {filtersActive && (
          <button type="button" onClick={clearFilters} className="h-6 rounded-full px-2 font-medium underline decoration-[var(--dt-ink)]/25 underline-offset-2 opacity-70 hover:opacity-100">
            Clear all
          </button>
        )}
      </div>

      {/* ---------- bulk bar ---------- */}
      {selectable && liveSelected.length > 0 && status === "ok" && (
        <div className="dt-in mx-3 mb-3 flex flex-wrap items-center gap-2 rounded-xl bg-[var(--dt-ink)] px-3 py-2 text-sm text-white @3xl:mx-5">
          <span className="px-1 font-medium tabular-nums">{liveSelected.length.toLocaleString()} selected</span>
          {pageAll && !allMatching && sorted.length > pageRows.length && (
            <button type="button" onClick={() => setSel(filteredIds)} className="rounded-md px-2 py-1 text-xs font-medium text-[#d9c8ff] underline underline-offset-2 hover:text-white">
              Select all {sorted.length.toLocaleString()}
            </button>
          )}
          <button type="button" onClick={() => setSel([])} className="rounded-md px-2 py-1 text-xs text-white/60 hover:text-white">
            Clear
          </button>
          <div className="ml-auto flex flex-wrap gap-1.5">
            {bulkActions.map((a) => (
              <button
                key={a.label}
                type="button"
                disabled={!!busy}
                onClick={() => runAction(a)}
                onBlur={() => armed === a.label && setArmed(null)}
                className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                  a.tone === "danger" ? (armed === a.label ? "bg-rose-500 text-white" : "bg-white/10 text-rose-200 hover:bg-rose-500/25") : "bg-white/10 hover:bg-white/20"
                }`}
              >
                {busy === a.label ? <span className="size-3 animate-spin rounded-full border-2 border-white/30 border-t-white" aria-hidden="true" /> : a.icon}
                {armed === a.label ? `Confirm ${a.label.toLowerCase()} ${liveSelected.length}?` : a.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ---------- body ---------- */}
      <div className="mx-3 mb-3 overflow-hidden rounded-2xl border border-[var(--dt-rule)] bg-white @3xl:mx-5">
        {status === "error" ? (
          <div role="alert" className="flex flex-col items-center gap-3 px-6 py-14 text-center">
            <span className="grid size-10 place-items-center rounded-full bg-rose-50 text-rose-600">
              <Icon d={I.alert} className="size-5" />
            </span>
            <p className="font-semibold">Couldn&apos;t load {noun[1]}</p>
            <p className="max-w-[44ch] text-sm opacity-60">{error}</p>
            {onRetry && (
              <button type="button" onClick={onRetry} className="mt-1 h-9 rounded-lg bg-[var(--dt-accent)] px-4 text-sm font-semibold text-white hover:brightness-125">
                Try again
              </button>
            )}
          </div>
        ) : status === "empty" ? (
          <div className="flex flex-col items-center gap-2 px-6 py-14 text-center">
            <p className="font-semibold">{emptyState?.title ?? `No ${noun[1]} yet`}</p>
            {emptyState?.description && <p className="max-w-[44ch] text-sm opacity-60">{emptyState.description}</p>}
            {emptyState?.action && <div className="mt-2">{emptyState.action}</div>}
          </div>
        ) : status === "none" ? (
          <div className="flex flex-col items-center gap-2 px-6 py-14 text-center">
            <p className="font-semibold">No {noun[1]} match{q ? <> “{deferredQuery.trim()}”</> : " these filters"}</p>
            <p className="text-sm opacity-60">Try a different search or remove a filter.</p>
            <button type="button" onClick={clearFilters} className="mt-2 h-9 rounded-lg border border-[var(--dt-rule)] px-4 text-sm font-medium hover:bg-[var(--dt-ink)]/[.03]">
              Clear filters
            </button>
          </div>
        ) : (
          <>
            {/* ---------- wide: real table ---------- */}
            <div className="hidden overflow-x-auto @2xl:block">
              <table className="w-full border-collapse text-sm" aria-busy={loading || undefined} aria-rowcount={loading ? undefined : sorted.length + 1}>
                {title && <caption className="sr-only">{title}</caption>}
                <thead>
                  <tr className="border-b border-[var(--dt-rule)] bg-[var(--dt-paper)]/70">
                    {selectable && (
                      <th scope="col" className="sticky left-0 z-10 w-12 bg-[#fdfbf7] pl-4">
                        <Check checked={pageAll} indeterminate={!pageAll && pageSome} onChange={togglePage} label="Select all on this page" />
                      </th>
                    )}
                    {visibleCols.map((c) => {
                      const s = sort.find((x) => x.id === c.id);
                      const idx = sort.findIndex((x) => x.id === c.id);
                      const sortable = c.sortable ?? true;
                      return (
                        <th
                          key={c.id}
                          scope="col"
                          aria-sort={s ? (s.dir === "asc" ? "ascending" : "descending") : sortable ? "none" : undefined}
                          style={{ width: c.width }}
                          className={`px-3 py-2.5 text-[10.5px] font-semibold tracking-[0.16em] whitespace-nowrap uppercase ${c.align === "right" ? "text-right" : c.align === "center" ? "text-center" : "text-left"}`}
                        >
                          {sortable ? (
                            <button
                              type="button"
                              onClick={(e) => toggleSort(c.id, e.shiftKey)}
                              title="Click to sort · Shift-click to add a second sort"
                              className={`group inline-flex items-center gap-1 rounded uppercase transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--dt-accent)] ${s ? "text-[var(--dt-accent)]" : "opacity-55 hover:opacity-100"} ${c.align === "right" ? "flex-row-reverse" : ""}`}
                              style={{ fontFamily: MONO }}
                            >
                              {c.header}
                              <span aria-hidden="true" className={`inline-flex w-3 justify-center transition ${s ? "" : "opacity-0 group-hover:opacity-40"}`}>
                                {s?.dir === "desc" ? "↓" : "↑"}
                              </span>
                              {s && sort.length > 1 && <span className="text-[9px] opacity-70">{idx + 1}</span>}
                            </button>
                          ) : (
                            <span className="opacity-55" style={{ fontFamily: MONO }}>
                              {c.header}
                            </span>
                          )}
                        </th>
                      );
                    })}
                    {renderDetail && (
                      <th scope="col" className="w-10">
                        <span className="sr-only">Details</span>
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {loading
                    ? Array.from({ length: Math.min(pageSize, 8) }, (_, i) => (
                        <tr key={i} className="border-b border-[var(--dt-rule)] last:border-0">
                          {selectable && (
                            <td className="pl-4">
                              <span className="dt-skel block size-4 rounded" />
                            </td>
                          )}
                          {visibleCols.map((c, j) => (
                            <td key={c.id} className={`px-3 ${pad}`}>
                              <span className={`dt-skel block h-3 rounded ${c.align === "right" ? "ml-auto" : ""}`} style={{ width: `${45 + ((i * 7 + j * 13) % 45)}%` }} />
                            </td>
                          ))}
                          {renderDetail && <td />}
                        </tr>
                      ))
                    : pageRows.map((r) => {
                        const id = getRowId(r);
                        const on = selectedSet.has(id);
                        const open = expanded.includes(id);
                        return (
                          <RowGroup key={id}>
                            <tr className={`group border-b border-[var(--dt-rule)] transition-colors ${on ? "bg-[var(--dt-accent)]/[.045]" : "hover:bg-[var(--dt-paper)]"}`}>
                              {selectable && (
                                <td className={`sticky left-0 z-[1] pl-4 transition-colors ${on ? "bg-[#f5f2fa] shadow-[inset_2px_0_0_var(--dt-accent)]" : "bg-white group-hover:bg-[var(--dt-paper)]"}`}>
                                  <Check checked={on} onChange={(v) => toggleRow(id, v)} label={`Select ${toText(visibleCols.find((c) => c.primary)?.value(r) ?? id)}`} />
                                </td>
                              )}
                              {visibleCols.map((c) => (
                                <td key={c.id} className={`px-3 ${pad} ${c.align === "right" ? "text-right tabular-nums" : c.align === "center" ? "text-center" : ""}`}>
                                  {fmt(c, r)}
                                </td>
                              ))}
                              {renderDetail && (
                                <td className="pr-3 text-right">
                                  <button
                                    type="button"
                                    aria-expanded={open}
                                    aria-controls={`${uid}-d-${id}`}
                                    aria-label={`${open ? "Hide" : "Show"} details`}
                                    onClick={() => setExpanded((x) => (open ? x.filter((y) => y !== id) : [...x, id]))}
                                    className="grid size-7 place-items-center rounded-md opacity-50 transition hover:bg-[var(--dt-ink)]/[.06] hover:opacity-100 focus-visible:outline-2 focus-visible:outline-[var(--dt-accent)]"
                                  >
                                    <Icon d={I.chev} className={`size-4 transition-transform ${open ? "rotate-90" : ""}`} />
                                  </button>
                                </td>
                              )}
                            </tr>
                            {renderDetail && open && (
                              <tr id={`${uid}-d-${id}`} className="border-b border-[var(--dt-rule)] bg-[var(--dt-paper)]/60">
                                <td colSpan={visibleCols.length + (selectable ? 1 : 0) + 1} className="dt-in px-5 py-4">
                                  {renderDetail(r)}
                                </td>
                              </tr>
                            )}
                          </RowGroup>
                        );
                      })}
                </tbody>
                {hasSummary && !loading && (
                  <tfoot>
                    <tr className="border-t border-[var(--dt-rule)] bg-[var(--dt-paper)]/70 text-[13px] font-semibold">
                      {selectable && <td />}
                      {visibleCols.map((c, i) => (
                        <td key={c.id} className={`px-3 py-3 ${c.align === "right" ? "text-right tabular-nums" : ""}`}>
                          {c.summary ? c.summary(sorted) : i === 0 ? <span className="text-[10.5px] font-semibold tracking-[0.16em] whitespace-nowrap uppercase opacity-55" style={{ fontFamily: MONO }}>Total · {countLabel}</span> : null}
                        </td>
                      ))}
                      {renderDetail && <td />}
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>

            {/* ---------- narrow: cards ---------- */}
            <div className="@2xl:hidden">
              <div className="flex items-center gap-2 border-b border-[var(--dt-rule)] bg-[var(--dt-paper)]/70 px-3 py-2">
                {selectable && <Check checked={pageAll} indeterminate={!pageAll && pageSome} onChange={togglePage} label="Select all on this page" />}
                <label className="ml-auto flex items-center gap-1.5 text-xs">
                  <span className="opacity-55">Sort</span>
                  <select
                    value={sort[0] ? `${sort[0].id}:${sort[0].dir}` : ""}
                    onChange={(e) => {
                      const [id, dir] = e.target.value.split(":");
                      setSort(id ? [{ id, dir: dir as "asc" | "desc" }] : []);
                      setPage(0);
                    }}
                    className="h-8 rounded-md border border-[var(--dt-rule)] bg-white px-2 text-xs"
                  >
                    <option value="">Default</option>
                    {columns
                      .filter((c) => c.sortable ?? true)
                      .flatMap((c) => [
                        <option key={c.id + "a"} value={`${c.id}:asc`}>
                          {c.header} ↑
                        </option>,
                        <option key={c.id + "d"} value={`${c.id}:desc`}>
                          {c.header} ↓
                        </option>,
                      ])}
                  </select>
                </label>
              </div>
              <ul aria-busy={loading || undefined} className="divide-y divide-[var(--dt-rule)]">
                {loading
                  ? Array.from({ length: 4 }, (_, i) => (
                      <li key={i} className="space-y-2.5 p-4">
                        <span className="dt-skel block h-3.5 w-1/2 rounded" />
                        <span className="dt-skel block h-3 w-4/5 rounded" />
                        <span className="dt-skel block h-3 w-2/3 rounded" />
                      </li>
                    ))
                  : pageRows.map((r) => {
                      const id = getRowId(r);
                      const on = selectedSet.has(id);
                      const open = expanded.includes(id);
                      const primary = visibleCols.find((c) => c.primary) ?? visibleCols[0];
                      return (
                        <li key={id} className={`relative p-4 transition-colors ${on ? "bg-[var(--dt-accent)]/[.045] shadow-[inset_2px_0_0_var(--dt-accent)]" : ""}`}>
                          <div className="flex items-start gap-3">
                            {selectable && (
                              <span className="pt-0.5">
                                <Check checked={on} onChange={(v) => toggleRow(id, v)} label={`Select ${toText(primary?.value(r) ?? id)}`} />
                              </span>
                            )}
                            <div className="min-w-0 flex-1">
                              <div className="font-semibold">{primary && fmt(primary, r)}</div>
                              <dl className="mt-2.5 grid grid-cols-2 gap-x-4 gap-y-2.5 text-[13px]">
                                {visibleCols
                                  .filter((c) => c !== primary)
                                  .map((c) => (
                                    <div key={c.id} className={`min-w-0 ${c.wide ? "col-span-2" : ""}`}>
                                      <dt className="text-[10px] font-semibold tracking-[0.14em] uppercase opacity-45" style={{ fontFamily: MONO }}>
                                        {c.header}
                                      </dt>
                                      <dd className={`mt-0.5 truncate ${c.align === "right" ? "tabular-nums" : ""}`}>{fmt(c, r)}</dd>
                                    </div>
                                  ))}
                              </dl>
                              {renderDetail && (
                                <>
                                  <button type="button" aria-expanded={open} onClick={() => setExpanded((x) => (open ? x.filter((y) => y !== id) : [...x, id]))} className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-[var(--dt-accent)]">
                                    <Icon d={I.chev} className={`size-3.5 transition-transform ${open ? "rotate-90" : ""}`} />
                                    {open ? "Hide details" : "Details"}
                                  </button>
                                  {open && <div className="dt-in mt-3 rounded-xl bg-[var(--dt-paper)] p-3">{renderDetail(r)}</div>}
                                </>
                              )}
                            </div>
                          </div>
                        </li>
                      );
                    })}
              </ul>
              {hasSummary && !loading && (
                <dl className="grid grid-cols-2 gap-3 border-t border-[var(--dt-rule)] bg-[var(--dt-paper)]/70 px-4 py-3 text-[13px]">
                  {visibleCols
                    .filter((c) => c.summary)
                    .map((c) => (
                      <div key={c.id}>
                        <dt className="text-[10px] font-semibold tracking-[0.14em] uppercase opacity-45" style={{ fontFamily: MONO }}>
                          {c.header} · total
                        </dt>
                        <dd className="mt-0.5 font-semibold tabular-nums">{c.summary!(sorted)}</dd>
                      </div>
                    ))}
                </dl>
              )}
            </div>
          </>
        )}
      </div>

      {/* ---------- pagination ---------- */}
      {status === "ok" && (
        <nav aria-label="Pagination" className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 pb-5 text-xs @3xl:px-7">
          <span className="tabular-nums opacity-60">
            {safePage * pageSize + 1}–{Math.min(sorted.length, (safePage + 1) * pageSize)} of {sorted.length.toLocaleString()}
          </span>
          <label className="flex items-center gap-1.5">
            <span className="opacity-60">Rows</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(0);
              }}
              className="h-8 rounded-md border border-[var(--dt-rule)] bg-white px-2"
            >
              {pageSizes.map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
          <div className="ml-auto flex items-center gap-1">
            <button type="button" aria-label="Previous page" disabled={safePage === 0} onClick={() => setPage(safePage - 1)} className="grid size-8 place-items-center rounded-md border border-[var(--dt-rule)] bg-white disabled:opacity-35">
              <Icon d={I.chev} className="size-3.5 rotate-180" />
            </button>
            <span className="px-2 tabular-nums @xl:hidden">
              {safePage + 1} / {pageCount}
            </span>
            {pageList(safePage, pageCount).map((p, i) =>
              p === "…" ? (
                <span key={`e${i}`} className="hidden w-6 text-center opacity-40 @xl:inline">
                  …
                </span>
              ) : (
                <button
                  key={p}
                  type="button"
                  aria-label={`Page ${p + 1}`}
                  aria-current={p === safePage ? "page" : undefined}
                  onClick={() => setPage(p)}
                  className={`hidden h-8 min-w-8 rounded-md px-2 tabular-nums transition @xl:inline-block ${p === safePage ? "bg-[var(--dt-accent)] font-semibold text-white" : "hover:bg-[var(--dt-ink)]/[.05]"}`}
                >
                  {p + 1}
                </button>
              ),
            )}
            <button type="button" aria-label="Next page" disabled={safePage >= pageCount - 1} onClick={() => setPage(safePage + 1)} className="grid size-8 place-items-center rounded-md border border-[var(--dt-rule)] bg-white disabled:opacity-35">
              <Icon d={I.chev} className="size-3.5" />
            </button>
          </div>
        </nav>
      )}

      {/* ---------- notices ---------- */}
      {notice && (
        <div role={notice.tone === "error" ? "alert" : "status"} className={`dt-in mx-3 mb-3 flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm @3xl:mx-5 ${notice.tone === "error" ? "bg-rose-50 text-rose-800" : "bg-emerald-50 text-emerald-900"}`}>
          <span className="flex-1">
            {notice.tone === "error" ? "✕" : "✓"} {notice.text}
          </span>
          {notice.undo && (
            <button
              type="button"
              onClick={() => {
                notice.undo?.();
                clearTimeout(noticeTimer.current);
                setNotice({ text: "Undone.", tone: "ok" });
                noticeTimer.current = setTimeout(() => setNotice(null), 2500);
              }}
              className="rounded-md px-2 py-1 text-xs font-semibold underline underline-offset-2"
            >
              Undo
            </button>
          )}
          <button type="button" aria-label="Dismiss" onClick={() => setNotice(null)} className="opacity-50 hover:opacity-100">
            <Icon d={I.x} className="size-3.5" />
          </button>
        </div>
      )}
      <p className="sr-only" aria-live="polite">
        {status === "loading" ? `Loading ${noun[1]}` : status === "ok" ? `${countLabel}${liveSelected.length ? `, ${liveSelected.length} selected` : ""}` : ""}
      </p>
    </section>
  );
}

function RowGroup({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

export default DataTable;
