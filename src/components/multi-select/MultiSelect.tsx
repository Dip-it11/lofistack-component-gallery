"use client";

import { useEffect, useId, useRef, useState, type ClipboardEvent, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";

/* ================================================================== */
/* Types                                                              */
/* ================================================================== */

export type MultiSelectOption = {
  value: string;
  label: string;
  group?: string;
  description?: string;
  /** Initials, emoji or an image URL shown before the label. */
  avatar?: string;
  disabled?: boolean;
};

export type MultiSelectProps = {
  label: string;
  /** Selected values. */
  value: string[];
  onChange: (value: string[], options: MultiSelectOption[]) => void;
  /** Local options (filtered as you type). */
  options?: MultiSelectOption[];
  /** Remote search instead of / as well as local options. Called (debounced) as you type. */
  onSearch?: (query: string) => Promise<MultiSelectOption[]>;
  /** Turn typed text into a new option. Return an option, or a string error ("Not a valid email"), or null to ignore. */
  onCreate?: (text: string) => MultiSelectOption | string | null;
  max?: number;
  min?: number;
  placeholder?: string;
  hint?: string;
  /** Show at most this many chips while the field isn't focused (+N more). */
  collapseAfter?: number;
  /** Adds hidden inputs (name[]) so it works inside a normal <form>. */
  name?: string;
  required?: boolean;
  disabled?: boolean;
  /** External error message (e.g. from your form library). */
  error?: string;
  className?: string;
};

/* ================================================================== */
/* Helpers                                                            */
/* ================================================================== */

const MONO = 'ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace';

/** Rank: label starts with query > a word starts with it > contains it. */
export function rankOptions(options: MultiSelectOption[], query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return options;
  return options
    .map((o) => {
      const l = o.label.toLowerCase();
      const d = (o.description ?? "").toLowerCase();
      const score = l.startsWith(q) ? 3 : l.split(/[\s\-_/@.]+/).some((w) => w.startsWith(q)) ? 2 : l.includes(q) ? 1 : d.includes(q) ? 0.5 : 0;
      return { o, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.o);
}

function Highlight({ text, q }: { text: string; q: string }) {
  const i = q ? text.toLowerCase().indexOf(q.trim().toLowerCase()) : -1;
  if (i < 0) return <>{text}</>;
  const n = q.trim().length;
  return (
    <>
      {text.slice(0, i)}
      <mark className="rounded-sm bg-[var(--ms-accent)]/15 text-inherit">{text.slice(i, i + n)}</mark>
      {text.slice(i + n)}
    </>
  );
}

const Avatar = ({ v, size = "size-5" }: { v?: string; size?: string }): ReactNode => {
  if (!v) return null;
  // eslint-disable-next-line @next/next/no-img-element
  if (/^(https?:|\/|data:)/.test(v)) return <img src={v} alt="" className={`${size} shrink-0 rounded-full object-cover`} />;
  return <span className={`${size} grid shrink-0 place-items-center rounded-full bg-[var(--ms-accent)]/10 text-[9px] font-semibold text-[var(--ms-accent)]`}>{v}</span>;
};

/* ================================================================== */
/* Component                                                          */
/* ================================================================== */

export function MultiSelect({
  label,
  value,
  onChange,
  options = [],
  onSearch,
  onCreate,
  max,
  min,
  placeholder = "Search or type…",
  hint,
  collapseAfter = 4,
  name,
  required = false,
  disabled = false,
  error,
  className = "",
}: MultiSelectProps) {
  const uid = useId();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [focused, setFocused] = useState(false);
  const [active, setActive] = useState(0);
  const [chipFocus, setChipFocus] = useState<number | null>(null);
  const [armed, setArmed] = useState(false); // Backspace once highlights the last chip, twice removes it
  const [remote, setRemote] = useState<{ q: string; state: "loading" | "done" | "error"; items: MultiSelectOption[] } | null>(null);
  const [known, setKnown] = useState<Record<string, MultiSelectOption>>({});
  const [msg, setMsg] = useState("");
  const [touched, setTouched] = useState(false);
  const [announce, setAnnounce] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);

  /* remember every option we've seen so chips keep their labels */
  const lookup = (v: string): MultiSelectOption => known[v] ?? options.find((o) => o.value === v) ?? remote?.items.find((o) => o.value === v) ?? { value: v, label: v };
  const remember = (os: MultiSelectOption[]) => setKnown((k) => ({ ...k, ...Object.fromEntries(os.map((o) => [o.value, o])) }));

  /* remote search (debounced) */
  const q = query.trim();
  useEffect(() => {
    if (!onSearch || !q) return;
    let alive = true;
    const t = setTimeout(() => {
      setRemote({ q, state: "loading", items: [] });
      onSearch(q).then(
        (items) => alive && setRemote({ q, state: "done", items }),
        () => alive && setRemote({ q, state: "error", items: [] }),
      );
    }, 250);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [q, onSearch]);

  /* keep the active option visible while using the arrow keys */
  useEffect(() => {
    if (open) document.getElementById(`${uid}-o${active}`)?.scrollIntoView({ block: "nearest" });
  }, [active, open, uid]);

  /* close on outside click */
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", down);
    return () => document.removeEventListener("pointerdown", down);
  }, [open]);

  const atMax = !!max && value.length >= max;
  const local = rankOptions(options, q);
  const remoteItems = remote && remote.q === q ? remote.items.filter((o) => !local.some((l) => l.value === o.value)) : [];
  const results = [...local, ...remoteItems];
  const exact = results.some((o) => o.label.toLowerCase() === q.toLowerCase()) || value.some((v) => lookup(v).label.toLowerCase() === q.toLowerCase());
  const createPreview = onCreate && q && !exact ? onCreate(q) : null;
  const rows: ({ kind: "option"; o: MultiSelectOption } | { kind: "create"; o: MultiSelectOption })[] = [
    ...(createPreview && typeof createPreview === "object" ? [{ kind: "create" as const, o: createPreview }] : []),
    ...results.map((o) => ({ kind: "option" as const, o })),
  ];
  const safeActive = Math.min(active, Math.max(0, rows.length - 1));

  const groups = new Map<string, number[]>();
  rows.forEach((r, i) => {
    const g = r.kind === "create" ? "" : (r.o.group ?? "");
    groups.set(g, [...(groups.get(g) ?? []), i]);
  });

  const commit = (next: string[], added: MultiSelectOption[] = []) => {
    remember(added);
    const all = next.map((v) => added.find((o) => o.value === v) ?? lookup(v));
    onChange(next, all);
  };

  const toggle = (o: MultiSelectOption) => {
    if (o.disabled) return;
    if (value.includes(o.value)) {
      commit(
        value.filter((v) => v !== o.value),
        [o],
      );
      setAnnounce(`${o.label} removed`);
      return;
    }
    if (atMax) {
      setMsg(`You can choose up to ${max}`);
      return;
    }
    commit([...value, o.value], [o]);
    setAnnounce(`${o.label} added, ${value.length + 1} selected`);
    setMsg("");
    setQuery("");
  };

  const create = (text: string): boolean => {
    if (!onCreate) return false;
    const r = onCreate(text.trim());
    if (typeof r === "string") {
      setMsg(r);
      return false;
    }
    if (!r) return false;
    if (value.includes(r.value)) return true;
    if (atMax) {
      setMsg(`You can choose up to ${max}`);
      return false;
    }
    commit([...value, r.value], [r]);
    setQuery("");
    setMsg("");
    setAnnounce(`${r.label} added`);
    return true;
  };

  const removeAt = (i: number) => {
    const o = lookup(value[i]);
    commit(value.filter((_, j) => j !== i));
    setAnnounce(`${o.label} removed`);
    setArmed(false);
  };

  /* paste "a, b; c" → many chips */
  const onPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const text = e.clipboardData.getData("text");
    if (!/[,;\n\t]/.test(text)) return;
    e.preventDefault();
    const bits = text
      .split(/[,;\n\t]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    let next = [...value];
    const added: MultiSelectOption[] = [];
    const skipped: string[] = [];
    for (const b of bits) {
      if (max && next.length >= max) {
        skipped.push(b);
        continue;
      }
      const match = [...options, ...remoteItems, ...Object.values(known)].find((o) => o.label.toLowerCase() === b.toLowerCase() || o.value.toLowerCase() === b.toLowerCase());
      const o = match ?? (onCreate ? onCreate(b) : null);
      if (o && typeof o === "object") {
        if (!next.includes(o.value)) {
          next = [...next, o.value];
          added.push(o);
        }
      } else skipped.push(b);
    }
    commit(next, added);
    setMsg(skipped.length ? `Added ${added.length}. Skipped ${skipped.length}: ${skipped.slice(0, 3).join(", ")}${skipped.length > 3 ? "…" : ""}` : "");
    setAnnounce(`Added ${added.length} from paste`);
  };

  const onKey = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!open) setOpen(true);
      else setActive((a) => Math.min(rows.length - 1, a + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === "Enter") {
      if (!open && !q) return;
      e.preventDefault();
      const r = rows[safeActive];
      if (r?.kind === "create") create(q);
      else if (r) toggle(r.o);
      else if (q) create(q);
    } else if (e.key === "Escape") {
      if (open) {
        e.preventDefault();
        setOpen(false);
      } else if (q) setQuery("");
    } else if (e.key === "Backspace" && !query && value.length) {
      e.preventDefault();
      if (armed) removeAt(value.length - 1);
      else {
        setArmed(true);
        setAnnounce(`Press Backspace again to remove ${lookup(value[value.length - 1]).label}`);
      }
    } else if (e.key === "ArrowLeft" && !query && value.length) {
      e.preventDefault();
      setChipFocus(value.length - 1);
      requestAnimationFrame(() => wrap.current?.querySelector<HTMLElement>(`[data-ms-chip="${value.length - 1}"]`)?.focus());
    } else if ((e.key === "," || e.key === "Tab") && q && onCreate && open) {
      if (create(q)) e.preventDefault();
    } else setArmed(false);
  };

  const onChipKey = (e: ReactKeyboardEvent, i: number) => {
    const go = (j: number) => {
      if (j >= value.length) {
        setChipFocus(null);
        input.current?.focus();
        return;
      }
      setChipFocus(Math.max(0, j));
      requestAnimationFrame(() => wrap.current?.querySelector<HTMLElement>(`[data-ms-chip="${Math.max(0, j)}"]`)?.focus());
    };
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      go(i + (e.key === "ArrowLeft" ? -1 : 1));
    } else if (e.key === "Backspace" || e.key === "Delete") {
      e.preventDefault();
      removeAt(i);
      go(e.key === "Backspace" ? i - 1 : i);
    }
  };

  const invalid = !!error || (touched && ((required && value.length === 0) || (!!min && value.length < min)));
  const errorText = error ?? (touched && required && value.length === 0 ? `Choose at least ${min ?? 1}` : touched && min && value.length < min ? `Choose at least ${min}` : "");
  const collapsed = !focused && value.length > collapseAfter;
  const chips = collapsed ? value.slice(0, collapseAfter) : value;
  const style = { "--ms-ink": "#1d1430", "--ms-paper": "#fbf8f1", "--ms-rule": "rgba(29,20,48,.14)", "--ms-accent": "#351367" } as CSSProperties;

  return (
    <div ref={wrap} style={style} className={`ms relative text-[var(--ms-ink)] ${className}`}>
      <style>{`
        @keyframes ms-pop { from { opacity: 0; transform: translateY(-4px) } }
        @keyframes ms-chip { from { opacity: 0; transform: scale(.85) } }
        .ms-pop { animation: ms-pop .15s ease-out }
        .ms-chip { animation: ms-chip .16s ease-out }
        @media (prefers-reduced-motion: reduce) { .ms-pop, .ms-chip { animation: none } }
      `}</style>
      <div className="mb-1.5 flex items-baseline justify-between gap-2">
        <label htmlFor={`${uid}-in`} id={`${uid}-label`} className="text-[13px] font-medium">
          {label}
          {required && <span className="text-rose-600"> *</span>}
        </label>
        {max && (
          <span className={`text-[11px] tabular-nums ${atMax ? "font-semibold text-[var(--ms-accent)]" : "opacity-70"}`} style={{ fontFamily: MONO }}>
            {value.length}/{max}
          </span>
        )}
      </div>
      <div
        onClick={(e) => {
          if ((e.target as HTMLElement).closest("button")) return;
          input.current?.focus();
          setOpen(true);
        }}
        className={`flex min-h-11 cursor-text flex-wrap items-center gap-1.5 rounded-xl border bg-white px-2 py-1.5 transition ${
          disabled ? "opacity-70" : invalid ? "border-rose-400 ring-4 ring-rose-400/10" : focused ? "border-[var(--ms-accent)] ring-4 ring-[var(--ms-accent)]/10" : "border-[var(--ms-rule)] hover:border-[var(--ms-ink)]/30"
        }`}
      >
        <ul aria-label={`Selected ${label}`} className="contents">
          {chips.map((v, i) => {
            const o = lookup(v);
            const hot = (armed && i === value.length - 1) || chipFocus === i;
            return (
              <li key={v} className="contents">
                <span
                  data-ms-chip={i}
                  tabIndex={chipFocus === i ? 0 : -1}
                  onKeyDown={(e) => onChipKey(e, i)}
                  onFocus={() => setChipFocus(i)}
                  onBlur={() => setChipFocus(null)}
                  className={`ms-chip inline-flex h-7 max-w-full items-center gap-1.5 rounded-lg pr-1 pl-1.5 text-[13px] outline-none transition ${hot ? "bg-[var(--ms-accent)] text-white" : "bg-[var(--ms-paper)] ring-1 ring-[var(--ms-rule)]"}`}
                >
                  <Avatar v={o.avatar} size="size-4.5" />
                  <span className="truncate">{o.label}</span>
                  <button
                    type="button"
                    tabIndex={-1}
                    disabled={disabled}
                    aria-label={`Remove ${o.label}`}
                    onClick={() => removeAt(i)}
                    className={`grid size-5 place-items-center rounded-md transition ${hot ? "hover:bg-white/20" : "opacity-70 hover:bg-[var(--ms-ink)]/[.08] hover:opacity-100"}`}
                  >
                    <svg viewBox="0 0 24 24" className="size-3" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
                      <path d="M18 6 6 18M6 6l12 12" />
                    </svg>
                  </button>
                </span>
              </li>
            );
          })}
        </ul>
        {collapsed && (
          <button type="button" onClick={() => input.current?.focus()} className="h-7 rounded-lg px-2 text-[12px] font-semibold text-[var(--ms-accent)] hover:bg-[var(--ms-accent)]/[.06]">
            +{value.length - collapseAfter} more
          </button>
        )}
        <input
          ref={input}
          id={`${uid}-in`}
          role="combobox"
          aria-expanded={open}
          aria-controls={`${uid}-list`}
          aria-autocomplete="list"
          aria-activedescendant={open && rows[safeActive] ? `${uid}-o${safeActive}` : undefined}
          aria-invalid={invalid || undefined}
          aria-describedby={`${uid}-help`}
          disabled={disabled}
          value={query}
          placeholder={value.length ? "" : placeholder}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
            setOpen(true);
            setArmed(false);
            setMsg("");
          }}
          onFocus={() => {
            setFocused(true);
            setOpen(true);
          }}
          onBlur={() => {
            setFocused(false);
            setTouched(true);
            setArmed(false);
          }}
          onKeyDown={onKey}
          onPaste={onPaste}
          className="h-7 min-w-[8ch] flex-1 bg-transparent px-1 text-sm outline-none placeholder:text-[var(--ms-ink)]/40"
        />
        {value.length > 0 && !disabled && (
          <button
            type="button"
            aria-label={`Clear all ${label}`}
            onClick={() => {
              commit([]);
              setAnnounce("All cleared");
              input.current?.focus();
            }}
            className="ml-auto grid size-7 place-items-center rounded-lg opacity-70 hover:bg-[var(--ms-ink)]/[.06] hover:opacity-100"
          >
            <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>

      {/* popup: a listbox that only holds groups and options, with status lines outside it */}
      {open && !disabled && (
        <div tabIndex={-1} className="ms-pop absolute right-0 left-0 z-30 mt-1.5 max-h-72 overflow-y-auto rounded-xl border border-[var(--ms-rule)] bg-white p-1 shadow-[0_22px_50px_-22px_rgba(29,20,48,.45)]">
          <div ref={list} id={`${uid}-list`} role="listbox" aria-multiselectable="true" aria-labelledby={`${uid}-label`}>
            {[...groups.entries()].map(([g, idxs]) => {
              const groupOpts = idxs.map((i) => rows[i]).filter((r) => r.kind === "option" && !r.o.disabled).map((r) => r.o);
              const allOn = groupOpts.length > 0 && groupOpts.every((o) => value.includes(o.value));
              const toggleGroup = () => {
                if (allOn) commit(value.filter((v) => !groupOpts.some((o) => o.value === v)));
                else {
                  const add = groupOpts.filter((o) => !value.includes(o.value)).slice(0, max ? max - value.length : undefined);
                  commit([...value, ...add.map((o) => o.value)], add);
                  if (max && add.length < groupOpts.filter((o) => !value.includes(o.value)).length) setMsg(`You can choose up to ${max}`);
                }
              };
              const body = idxs.map((i) => {
                const r = rows[i];
                const on = r.kind === "option" && value.includes(r.o.value);
                const blocked = r.kind === "option" && (r.o.disabled || (atMax && !on));
                return (
                  <div
                    key={r.kind + r.o.value}
                    id={`${uid}-o${i}`}
                    role="option"
                    aria-selected={on}
                    aria-disabled={blocked || undefined}
                    onMouseDown={(e) => e.preventDefault()}
                    onMouseMove={() => setActive(i)}
                    onClick={() => (r.kind === "create" ? create(q) : toggle(r.o))}
                    className={`flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-2 text-sm ${i === safeActive ? "bg-[var(--ms-accent)]/[.07]" : ""} ${blocked ? "cursor-not-allowed opacity-70" : ""}`}
                  >
                    {r.kind === "create" ? (
                      <>
                        <span className="grid size-5 place-items-center rounded-md bg-[var(--ms-accent)] text-white" aria-hidden="true">
                          <svg viewBox="0 0 24 24" className="size-3" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
                            <path d="M12 5v14M5 12h14" />
                          </svg>
                        </span>
                        <span>
                          Add <span className="font-semibold">“{r.o.label}”</span>
                        </span>
                      </>
                    ) : (
                      <>
                        <span className={`grid size-4.5 shrink-0 place-items-center rounded-[5px] border transition ${on ? "border-[var(--ms-accent)] bg-[var(--ms-accent)] text-white" : "border-[var(--ms-ink)]/25"}`} aria-hidden="true">
                          {on && (
                            <svg viewBox="0 0 24 24" className="size-3" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M5 12l5 5L20 7" />
                            </svg>
                          )}
                        </span>
                        <Avatar v={r.o.avatar} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate">
                            <Highlight text={r.o.label} q={q} />
                          </span>
                          {r.o.description && <span className="block truncate text-xs opacity-70">{r.o.description}</span>}
                        </span>
                      </>
                    )}
                  </div>
                );
              });
              if (!g) return <div key="_" role="group">{body}</div>;
              return (
                <div key={g} role="group" aria-label={g}>
                  <div role="presentation" className="flex items-center justify-between px-2 pt-2 pb-1">
                    <span aria-hidden="true" className="text-[10px] font-semibold tracking-[0.16em] uppercase opacity-70" style={{ fontFamily: MONO }}>
                      {g}
                    </span>
                    {!q && groupOpts.length > 1 && (
                      <div
                        role="option"
                        aria-selected={allOn}
                        aria-label={`${allOn ? "Clear" : "Select all"} ${g}`}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={toggleGroup}
                        className="cursor-pointer text-[11px] font-medium text-[var(--ms-accent)] hover:underline"
                      >
                        {allOn ? "Clear group" : "Select all"}
                      </div>
                    )}
                  </div>
                  {body}
                </div>
              );
            })}
          </div>
          {remote && remote.q === q && remote.state === "loading" && (
            <p className="flex items-center gap-2 px-2 py-2 text-xs opacity-70">
              <span className="size-3.5 animate-spin rounded-full border-2 border-[var(--ms-ink)]/20 border-t-[var(--ms-accent)]" aria-hidden="true" />
              Searching…
            </p>
          )}
          {remote && remote.q === q && remote.state === "error" && <p className="px-2 py-2 text-xs text-rose-600">Search failed — keep typing to try again.</p>}
          {!rows.length && !(remote && remote.q === q && remote.state === "loading") && (
            <p className="px-2 py-3 text-center text-sm opacity-70">{q ? (typeof createPreview === "string" ? createPreview : `No matches for “${q}”`) : "Start typing to search"}</p>
          )}
        </div>
      )}

      <p id={`${uid}-help`} className={`mt-1.5 text-xs ${invalid ? "text-rose-600" : msg ? "text-amber-700" : "opacity-70"}`} role={invalid || msg ? "alert" : undefined}>
        {invalid ? errorText : msg || hint || (onCreate ? "Enter or comma to add · paste a list to add many · Backspace twice removes the last" : "Backspace twice removes the last one")}
      </p>
      {name && value.map((v) => <input key={v} type="hidden" name={`${name}[]`} value={v} />)}
      <p className="sr-only" aria-live="polite">
        {announce}
      </p>
    </div>
  );
}

export default MultiSelect;
