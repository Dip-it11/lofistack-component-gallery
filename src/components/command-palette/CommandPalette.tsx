"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { fuzzy } from "./fuzzy";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

export type CommandItem = {
  id: string;
  title: string;
  subtitle?: string;
  /** Group heading, e.g. "Pages", "Actions", "People". */
  group?: string;
  /** Extra words that should find this item. */
  keywords?: string[];
  icon?: ReactNode;
  /** Keyboard hint shown on the right, e.g. ["G", "D"]. */
  shortcut?: string[];
  /** Navigate here when chosen. */
  href?: string;
  /** Run when chosen. Return a promise to show "Running…" — a rejection shows an error. */
  onSelect?: () => void | Promise<void>;
  /** Message shown after onSelect succeeds. */
  doneMessage?: string;
  /** Keep the palette open after running. */
  keepOpen?: boolean;
  /** Choosing it opens a nested page with these items. */
  children?: CommandItem[];
  /** Right-hand preview panel content. */
  preview?: { description?: string; meta?: [string, string][]; image?: string };
  disabled?: boolean;
};

export type CommandPaletteProps = {
  items: CommandItem[];
  /** Controlled open state. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Also open with "/" when the person isn't typing in a field. */
  slashToOpen?: boolean;
  /** Show a "Search or jump to… ⌘K" button that opens the palette. */
  showTrigger?: boolean;
  placeholder?: string;
  /** Remember recently chosen items in localStorage under this key. */
  recentKey?: string;
  maxRecents?: number;
  /** Extra results from a server (e.g. docs search). Called (debounced) for queries of 2+ characters. */
  onSearch?: (query: string) => Promise<CommandItem[]>;
  /** Called for every chosen leaf item. */
  onSelect?: (item: CommandItem) => void;
  /** How to follow href items. Defaults to window.location.assign. */
  onNavigate?: (href: string, item: CommandItem) => void;
  className?: string;
};

type Row = { item: CommandItem; chain: CommandItem[]; score: number; idx: number[]; group: string };

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const MONO = 'ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace';

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return reduced;
}

function flatten(items: CommandItem[], chain: CommandItem[] = []): { item: CommandItem; chain: CommandItem[] }[] {
  return items.flatMap((item) => [{ item, chain }, ...(item.children ? flatten(item.children, [...chain, item]) : [])]);
}

function Highlight({ text, idx }: { text: string; idx: number[] }) {
  if (!idx.length) return <>{text}</>;
  const set = new Set(idx);
  const out: ReactNode[] = [];
  let buf = "";
  let on = false;
  [...text].forEach((ch, i) => {
    const hit = set.has(i);
    if (hit !== on && buf) {
      out.push(on ? <mark key={i} className="rounded-[3px] bg-[var(--cp-accent)]/12 text-[var(--cp-accent)]">{buf}</mark> : buf);
      buf = "";
    }
    on = hit;
    buf += ch;
  });
  if (buf) out.push(on ? <mark key="end" className="rounded-[3px] bg-[var(--cp-accent)]/12 text-[var(--cp-accent)]">{buf}</mark> : buf);
  return <>{out}</>;
}

const Kbd = ({ children }: { children: ReactNode }) => (
  <kbd className="inline-grid h-5 min-w-5 place-items-center rounded-[5px] border border-[var(--cp-rule)] bg-white px-1 text-[10px] font-semibold text-[var(--cp-ink)]/70 shadow-[0_1px_0_var(--cp-rule)]" style={{ fontFamily: MONO }}>
    {children}
  </kbd>
);

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

/** A ⌘K command palette: fuzzy search, groups, recents, nested pages, server results, a live preview panel and keyboard-first navigation. */
export function CommandPalette({
  items,
  open: openProp,
  onOpenChange,
  slashToOpen = false,
  showTrigger = true,
  placeholder = "Search pages, actions, people…",
  recentKey,
  maxRecents = 4,
  onSearch,
  onSelect,
  onNavigate,
  className = "",
}: CommandPaletteProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const reduced = usePrefersReducedMotion();
  const [openState, setOpenState] = useState(false);
  const open = openProp ?? openState;
  const [closing, setClosing] = useState(false);
  const [query, setQuery] = useState("");
  const [path, setPath] = useState<CommandItem[]>([]);
  const [active, setActive] = useState(0);
  const [recents, setRecents] = useState<string[]>([]);
  const [remote, setRemote] = useState<{ q: string; status: "loading" | "done" | "error"; items: CommandItem[] } | null>(null);
  const [running, setRunning] = useState<string | null>(null);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [mac, setMac] = useState(true);
  const [retry, setRetry] = useState(0);

  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const statusTimer = useRef(0);
  const pointerMoved = useRef(false);

  const setOpen = (v: boolean) => {
    if (openProp === undefined) setOpenState(v);
    onOpenChange?.(v);
  };

  /* ---------- Platform + recents (client only) ---------- */
  useEffect(() => {
    const t = setTimeout(() => {
      setMac(/mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent));
      if (!recentKey) return;
      try {
        const saved = JSON.parse(localStorage.getItem(recentKey) ?? "[]");
        if (Array.isArray(saved)) setRecents(saved.filter((x) => typeof x === "string"));
      } catch {
        /* storage unavailable */
      }
    }, 0);
    return () => clearTimeout(t);
  }, [recentKey]);

  /* ---------- Global hotkey ---------- */
  const openRef = useRef(open);
  useEffect(() => {
    openRef.current = open;
  });
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && (e.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName));
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (openRef.current) requestClose();
        else setOpen(true);
      } else if (slashToOpen && e.key === "/" && !typing && !openRef.current) {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slashToOpen]);

  /* ---------- Open / close the native dialog ---------- */
  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      requestAnimationFrame(() => inputRef.current?.focus());
    } else if (!open && d.open) {
      d.close();
      triggerRef.current?.focus(); // after close(), which would otherwise restore focus to <body>
    }
  }, [open]);

  function requestClose() {
    if (reduced) return finishClose();
    setClosing(true);
    window.setTimeout(finishClose, 140);
  }
  function finishClose() {
    setClosing(false);
    setOpen(false);
    setQuery("");
    setPath([]);
    setActive(0);
    setRemote(null);
    setRunning(null);
  }

  /* ---------- Server results (debounced) ---------- */
  const q = query.trim();
  useEffect(() => {
    if (!onSearch || q.length < 2 || path.length) return;
    let alive = true;
    const t = setTimeout(() => {
      setRemote({ q, status: "loading", items: [] });
      onSearch(q).then(
        (res) => alive && setRemote({ q, status: "done", items: res }),
        () => alive && setRemote({ q, status: "error", items: [] }),
      );
    }, 220);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [q, onSearch, path.length, retry]);

  /* ---------- Build the visible rows ---------- */
  const level = path.length ? (path[path.length - 1].children ?? []) : items;
  let rows: Row[] = [];
  if (!q) {
    const recentRows: Row[] = path.length
      ? []
      : recents
          .map((id) => flatten(items).find((x) => x.item.id === id))
          .filter((x): x is { item: CommandItem; chain: CommandItem[] } => !!x)
          .map((x) => ({ ...x, score: 0, idx: [], group: "Recent" }));
    const recentIds = new Set(recentRows.map((r) => r.item.id));
    rows = [...recentRows, ...level.filter((it) => !recentIds.has(it.id)).map((item) => ({ item, chain: path, score: 0, idx: [], group: item.group ?? (path.length ? path[path.length - 1].title : "Suggestions") }))];
  } else {
    // Deep search: everything under the current level, with its breadcrumb.
    const pool = flatten(level, path);
    for (const { item, chain } of pool) {
      const t = fuzzy(q, item.title);
      const k = item.keywords?.length ? fuzzy(q, item.keywords.join(" ")) : null;
      const s = item.subtitle ? fuzzy(q, item.subtitle) : null;
      const score = Math.max(t ? t.score : -1, k ? k.score * 0.8 : -1, s ? s.score * 0.5 : -1);
      if (score < 0) continue;
      const depth = chain.length - path.length;
      rows.push({ item, chain, score: score - depth * 2, idx: t ? t.idx : [], group: item.group ?? (chain.length ? chain[chain.length - 1].title : "Results") });
    }
    rows.sort((a, b) => b.score - a.score);
    // Keep groups together, ordered by their best result.
    const best = new Map<string, number>();
    rows.forEach((r) => best.set(r.group, Math.max(best.get(r.group) ?? -Infinity, r.score)));
    rows.sort((a, b) => (best.get(b.group)! - best.get(a.group)!) || b.score - a.score);
    rows = rows.slice(0, 40);
    if (remote && remote.q === q && remote.status === "done") rows.push(...remote.items.map((item) => ({ item, chain: [], score: 0, idx: fuzzy(q, item.title)?.idx ?? [], group: item.group ?? "From the docs" })));
  }
  const sections: { group: string; rows: { row: Row; i: number }[] }[] = [];
  rows.forEach((row, i) => {
    const last = sections[sections.length - 1];
    if (last && last.group === row.group) last.rows.push({ row, i });
    else sections.push({ group: row.group, rows: [{ row, i }] });
  });
  const activeIndex = Math.min(active, Math.max(0, rows.length - 1));
  const current = rows[activeIndex];
  const remoteLoading = !!onSearch && q.length >= 2 && !path.length && (!remote || remote.q !== q || remote.status === "loading");
  const remoteError = remote && remote.q === q && remote.status === "error";

  /* Keep the active row in view. */
  useEffect(() => {
    listRef.current?.querySelector(`[data-cp-index="${activeIndex}"]`)?.scrollIntoView({ block: "nearest" });
  }, [activeIndex, open]);

  /* ---------- Choose ---------- */
  const remember = (id: string) => {
    const next = [id, ...recents.filter((x) => x !== id)].slice(0, maxRecents);
    setRecents(next);
    if (recentKey)
      try {
        localStorage.setItem(recentKey, JSON.stringify(next));
      } catch {
        /* ignore */
      }
  };

  const flash = (ok: boolean, text: string) => {
    setStatus({ ok, text });
    window.clearTimeout(statusTimer.current);
    statusTimer.current = window.setTimeout(() => setStatus(null), 3000);
  };

  const choose = async (row: Row | undefined) => {
    if (!row || row.item.disabled || running) return;
    const it = row.item;
    if (it.children?.length) {
      setPath([...row.chain, it]);
      setQuery("");
      setActive(0);
      inputRef.current?.focus();
      return;
    }
    remember(it.id);
    if (it.onSelect) {
      setRunning(it.id);
      try {
        await it.onSelect();
      } catch (e) {
        setRunning(null);
        flash(false, e instanceof Error && e.message ? e.message : `Couldn't run “${it.title}”.`);
        return;
      }
      setRunning(null);
      flash(true, it.doneMessage ?? `Done — ${it.title}`);
    }
    onSelect?.(it);
    if (it.href) (onNavigate ?? ((h: string) => window.location.assign(h)))(it.href, it);
    if (!it.keepOpen) requestClose();
  };

  const goBack = () => {
    if (!path.length) return;
    setPath(path.slice(0, -1));
    setQuery("");
    setActive(0);
  };

  /* ---------- Keyboard ---------- */
  const onInputKey = (e: KeyboardEvent<HTMLInputElement>) => {
    pointerMoved.current = false;
    const n = rows.length;
    const k = e.key;
    if (k === "ArrowDown" || (k === "n" && e.ctrlKey)) {
      e.preventDefault();
      setActive(n ? (activeIndex + 1) % n : 0);
    } else if (k === "ArrowUp" || (k === "p" && e.ctrlKey)) {
      e.preventDefault();
      setActive(n ? (activeIndex - 1 + n) % n : 0);
    } else if (k === "PageDown") {
      e.preventDefault();
      setActive(Math.min(n - 1, activeIndex + 5));
    } else if (k === "PageUp") {
      e.preventDefault();
      setActive(Math.max(0, activeIndex - 5));
    } else if (k === "Home" && !query) {
      e.preventDefault();
      setActive(0);
    } else if (k === "End" && !query) {
      e.preventDefault();
      setActive(n - 1);
    } else if (k === "Enter") {
      e.preventDefault();
      void choose(current);
    } else if (k === "Backspace" && !query && path.length) {
      e.preventDefault();
      goBack();
    } else if (k === "Escape") {
      e.preventDefault();
      if (query) setQuery("");
      else if (path.length) goBack();
      else requestClose();
    }
  };

  /* ---------- Render ---------- */
  const style = {
    "--cp-ink": "#1d1430",
    "--cp-paper": "#fbf8f1",
    "--cp-accent": "#351367",
    "--cp-rule": "rgba(29,20,48,.12)",
  } as CSSProperties;
  const listId = `${uid}-list`;
  const optId = (i: number) => `${uid}-opt-${i}`;
  const previewItem = current?.item;
  const crumbs = (row: Row) => row.chain.map((c) => c.title).join(" › ");

  return (
    <div style={style} className={`cp @container text-[var(--cp-ink)] ${className}`}>
      {showTrigger && (
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setOpen(true)}
          aria-haspopup="dialog"
          className="group flex h-11 w-full max-w-md items-center gap-2.5 rounded-xl border border-[var(--cp-rule)] bg-white px-3.5 text-left text-sm text-[var(--cp-ink)]/70 shadow-[0_1px_0_rgba(29,20,48,.04)] transition hover:border-[var(--cp-ink)]/25 hover:text-[var(--cp-ink)]/75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cp-accent)]"
        >
          <svg viewBox="0 0 24 24" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <span className="flex-1 truncate">Search or jump to…</span>
          <span className="flex gap-1" aria-hidden="true">
            <Kbd>{mac ? "⌘" : "Ctrl"}</Kbd>
            <Kbd>K</Kbd>
          </span>
        </button>
      )}
      <p role="status" aria-live="polite" className={`mt-2 min-h-5 text-xs font-medium ${status?.ok === false ? "text-rose-700" : "text-emerald-700"}`}>
        {status ? `${status.ok ? "✓" : "✕"} ${status.text}` : ""}
      </p>

      <dialog
        ref={dialogRef}
        aria-label="Command palette"
        onCancel={(e) => {
          e.preventDefault();
          requestClose();
        }}
        onClick={(e) => e.target === dialogRef.current && requestClose()}
        className={`cp-dialog m-0 mx-auto mt-[min(12vh,7rem)] max-h-[min(36rem,calc(100dvh-2rem))] w-[min(52rem,calc(100vw-1.5rem))] overflow-visible bg-transparent p-0 text-[var(--cp-ink)] backdrop:bg-[#140a24]/45 backdrop:backdrop-blur-[2px] ${closing ? "cp-out" : reduced ? "" : "cp-in"}`}
        style={style}
      >
        <div className="@container flex max-h-[min(36rem,calc(100dvh-2rem))] flex-col overflow-hidden rounded-2xl border border-[var(--cp-rule)] bg-white shadow-[0_40px_80px_-30px_rgba(20,10,36,.55)]">
          {/* search row */}
          <div className="flex items-center gap-2 border-b border-[var(--cp-rule)] px-3.5 py-2.5">
            <svg viewBox="0 0 24 24" className="size-[18px] shrink-0 text-[var(--cp-ink)]/45" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            {path.map((p, i) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setPath(path.slice(0, i + 1));
                  setQuery("");
                  setActive(0);
                  inputRef.current?.focus();
                }}
                className="shrink-0 rounded-md bg-[var(--cp-accent)]/[.08] px-2 py-1 text-xs font-semibold text-[var(--cp-accent)] transition hover:bg-[var(--cp-accent)]/15 focus-visible:outline-2 focus-visible:outline-[var(--cp-accent)]"
              >
                {p.title} ›
              </button>
            ))}
            <input
              ref={inputRef}
              role="combobox"
              aria-expanded="true"
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={rows.length ? optId(activeIndex) : undefined}
              aria-label="Search commands"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActive(0);
              }}
              onKeyDown={onInputKey}
              placeholder={path.length ? `Search ${path[path.length - 1].title}…` : placeholder}
              autoComplete="off"
              spellCheck={false}
              className="h-9 min-w-0 flex-1 bg-transparent text-[15px] text-[var(--cp-ink)] outline-none placeholder:text-[var(--cp-ink)]/40"
            />
            {remoteLoading && <span aria-hidden="true" className="size-4 shrink-0 animate-spin rounded-full border-2 border-[var(--cp-ink)]/15 border-t-[var(--cp-accent)] motion-reduce:animate-none" />}
            <button type="button" onClick={requestClose} className="shrink-0 rounded-md focus-visible:outline-2 focus-visible:outline-[var(--cp-accent)]" aria-label="Close command palette">
              <Kbd>esc</Kbd>
            </button>
          </div>

          <div className="flex min-h-0 flex-1">
            {/* results */}
            <div
              ref={listRef}
              id={listId}
              role="listbox"
              aria-label="Results"
              className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 py-2 @2xl:max-w-[60%] @2xl:border-r @2xl:border-[var(--cp-rule)]"
              onPointerMove={() => (pointerMoved.current = true)}
            >
              {sections.map((sec) => (
                <div key={sec.group} role="group" aria-labelledby={`${uid}-g-${sec.group}`}>
                  <p id={`${uid}-g-${sec.group}`} className="sticky top-0 z-10 bg-white/95 px-2.5 pt-2 pb-1.5 text-[10px] font-semibold tracking-[0.2em] text-[var(--cp-ink)]/45 uppercase backdrop-blur" style={{ fontFamily: MONO }}>
                    {sec.group}
                  </p>
                  {sec.rows.map(({ row, i }) => {
                    const on = i === activeIndex;
                    const it = row.item;
                    return (
                      <div
                        key={`${it.id}-${i}`}
                        id={optId(i)}
                        role="option"
                        aria-selected={on}
                        aria-disabled={it.disabled || undefined}
                        data-cp-index={i}
                        onPointerMove={() => pointerMoved.current && setActive(i)}
                        onClick={() => void choose(row)}
                        className={`relative flex cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2 transition-colors ${on ? "bg-[var(--cp-accent)]/[.07]" : ""} ${it.disabled ? "cursor-not-allowed opacity-70" : ""}`}
                      >
                        {on && <span aria-hidden="true" className="absolute top-2 bottom-2 left-0 w-[3px] rounded-full bg-[var(--cp-accent)]" />}
                        <span className={`grid size-8 shrink-0 place-items-center rounded-lg border text-[var(--cp-ink)]/70 ${on ? "border-[var(--cp-accent)]/25 bg-white text-[var(--cp-accent)]" : "border-[var(--cp-rule)] bg-[var(--cp-paper)]"}`}>
                          {it.icon ?? (
                            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                              <path d="M9 6l6 6-6 6" />
                            </svg>
                          )}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium">
                            <Highlight text={it.title} idx={row.idx} />
                          </span>
                          {(row.chain.length > 0 && q) || it.subtitle ? (
                            <span className="block truncate text-xs text-[var(--cp-ink)]/70">
                              {row.chain.length > 0 && q ? `${crumbs(row)}${it.subtitle ? " · " : ""}` : ""}
                              {it.subtitle}
                            </span>
                          ) : null}
                        </span>
                        {running === it.id ? (
                          <span className="flex items-center gap-1.5 text-xs text-[var(--cp-ink)]/60">
                            <span aria-hidden="true" className="size-3.5 animate-spin rounded-full border-2 border-[var(--cp-ink)]/15 border-t-[var(--cp-accent)] motion-reduce:animate-none" />
                            Running…
                          </span>
                        ) : it.children?.length ? (
                          <span className="text-xs text-[var(--cp-ink)]/70" aria-label={`${it.children.length} items`}>
                            {it.children.length} ›
                          </span>
                        ) : it.shortcut ? (
                          <span className="hidden gap-1 @md:flex" aria-hidden="true">
                            {it.shortcut.map((s) => (
                              <Kbd key={s}>{s}</Kbd>
                            ))}
                          </span>
                        ) : on ? (
                          <span aria-hidden="true" className="text-xs text-[var(--cp-ink)]/70">
                            ↵
                          </span>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              ))}

              {q && remoteLoading && (
                <div className="px-2.5 py-2" aria-hidden="true">
                  <p className="pb-1.5 text-[10px] font-semibold tracking-[0.2em] text-[var(--cp-ink)]/45 uppercase" style={{ fontFamily: MONO }}>
                    From the docs
                  </p>
                  {[0, 1].map((i) => (
                    <div key={i} className="flex items-center gap-3 py-2">
                      <span className="size-8 animate-pulse rounded-lg bg-[var(--cp-ink)]/[.06] motion-reduce:animate-none" />
                      <span className="h-3 w-40 animate-pulse rounded bg-[var(--cp-ink)]/[.06] motion-reduce:animate-none" />
                    </div>
                  ))}
                </div>
              )}
              {q && remoteError && (
                <p className="px-2.5 py-2 text-xs text-rose-700">
                  Couldn&apos;t load docs results.{" "}
                  <button type="button" onClick={() => setRetry((r) => r + 1)} className="font-semibold underline underline-offset-2">
                    Retry
                  </button>
                </p>
              )}
              {rows.length === 0 && !remoteLoading && (
                <div className="px-4 py-10 text-center">
                  <p className="text-sm font-medium">No results for “{q}”</p>
                  <p className="mt-1 text-xs text-[var(--cp-ink)]/70">Try a page name, a person or an action like “invite”.</p>
                </div>
              )}
            </div>

            {/* preview */}
            <aside className="hidden min-h-0 w-[40%] overflow-y-auto bg-[var(--cp-paper)] p-5 @2xl:block" aria-live="polite">
              {previewItem ? (
                <div key={previewItem.id} className={reduced ? "" : "cp-fade"}>
                  {previewItem.preview?.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={previewItem.preview.image} alt="" className="mb-4 aspect-[16/10] w-full rounded-xl border border-[var(--cp-rule)] object-cover" />
                  ) : (
                    <span className="mb-4 grid size-12 place-items-center rounded-xl border border-[var(--cp-rule)] bg-white text-[var(--cp-accent)] [&_svg]:size-6">{previewItem.icon}</span>
                  )}
                  {current.chain.length > 0 && (
                    <p className="text-[10px] font-semibold tracking-[0.18em] text-[var(--cp-ink)]/45 uppercase" style={{ fontFamily: MONO }}>
                      {crumbs(current)}
                    </p>
                  )}
                  <h3 className="mt-1 text-lg leading-tight font-semibold tracking-[-0.02em]">{previewItem.title}</h3>
                  {(previewItem.preview?.description ?? previewItem.subtitle) && <p className="mt-1.5 text-sm leading-relaxed text-[var(--cp-ink)]/65">{previewItem.preview?.description ?? previewItem.subtitle}</p>}
                  {previewItem.preview?.meta && (
                    <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 border-t border-[var(--cp-rule)] pt-3 text-xs">
                      {previewItem.preview.meta.map(([k, v]) => (
                        <div key={k} className="contents">
                          <dt className="text-[var(--cp-ink)]/70">{k}</dt>
                          <dd className="font-medium">{v}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                  {previewItem.children?.length ? (
                    <div className="mt-4 border-t border-[var(--cp-rule)] pt-3">
                      <p className="text-xs text-[var(--cp-ink)]/70">Opens {previewItem.children.length} items</p>
                      <ul className="mt-1.5 flex flex-wrap gap-1.5">
                        {previewItem.children.slice(0, 8).map((c) => (
                          <li key={c.id} className="rounded-md border border-[var(--cp-rule)] bg-white px-2 py-0.5 text-xs">
                            {c.title}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                  {previewItem.shortcut && (
                    <p className="mt-4 flex items-center gap-1.5 text-xs text-[var(--cp-ink)]/70">
                      Shortcut {previewItem.shortcut.map((s) => <Kbd key={s}>{s}</Kbd>)}
                    </p>
                  )}
                  {previewItem.href && (
                    <p className="mt-4 truncate text-xs text-[var(--cp-ink)]/45" style={{ fontFamily: MONO }}>
                      {previewItem.href}
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-sm text-[var(--cp-ink)]/70">Nothing selected.</p>
              )}
            </aside>
          </div>

          {/* footer hints (or the last action's result) */}
          {status && open && (
            <p role="alert" className={`border-t px-3.5 py-2 text-xs font-medium ${status.ok ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-rose-200 bg-rose-50 text-rose-800"}`}>
              {status.ok ? "✓" : "✕"} {status.text}
            </p>
          )}
          <div className="flex items-center gap-4 border-t border-[var(--cp-rule)] bg-[var(--cp-paper)] px-3.5 py-2 text-[11px] text-[var(--cp-ink)]/70">
            <span className="flex items-center gap-1">
              <Kbd>↑</Kbd>
              <Kbd>↓</Kbd> move
            </span>
            <span className="flex items-center gap-1">
              <Kbd>↵</Kbd> {current?.item.children?.length ? "open" : "select"}
            </span>
            <span className="hidden items-center gap-1 @md:flex">
              <Kbd>esc</Kbd> {path.length ? "back" : "close"}
            </span>
            <span className="ml-auto" style={{ fontFamily: MONO }}>
              {rows.length} result{rows.length === 1 ? "" : "s"}
            </span>
          </div>
        </div>
      </dialog>

      <style>{`
        .cp-dialog::backdrop { background: rgba(20,10,36,.45); }
        @keyframes cp-in { from { opacity: 0; transform: translateY(-6px) scale(.985) } to { opacity: 1; transform: none } }
        @keyframes cp-out { to { opacity: 0; transform: translateY(-4px) scale(.99) } }
        .cp-dialog.cp-in { animation: cp-in .18s cubic-bezier(.2,.9,.3,1) both; }
        .cp-dialog.cp-out { animation: cp-out .14s ease-in both; }
        @keyframes cp-fade { from { opacity: 0; transform: translateY(3px) } to { opacity: 1; transform: none } }
        .cp-fade { animation: cp-fade .18s ease-out both; }
      `}</style>
    </div>
  );
}

export default CommandPalette;
