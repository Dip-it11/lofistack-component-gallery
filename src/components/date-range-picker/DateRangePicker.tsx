"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent } from "react";

/* ================================================================== */
/* Types — dates are plain "YYYY-MM-DD" strings (no timezone bugs)    */
/* ================================================================== */

export type DateRange = { start: string; end: string };

export type RangePreset = { id: string; label: string; range: (today: string) => DateRange };

export type DateRangePickerProps = {
  value: DateRange | null;
  onChange: (range: DateRange | null, meta: { preset?: string; compare?: DateRange | null }) => void;
  /** Earliest / latest selectable day. */
  min?: string;
  max?: string;
  /** Longest allowed range in days (inclusive). */
  maxDays?: number;
  /** Return true to disable a day (e.g. holidays, booked nights). */
  isDisabled?: (day: string) => boolean;
  /** Allow a range to span disabled days (default true). Set false for bookings. */
  allowDisabledInRange?: boolean;
  presets?: RangePreset[] | false;
  /** Show a "Compare to previous period" switch (analytics). */
  compare?: boolean;
  /** 0 = Sunday, 1 = Monday. */
  weekStartsOn?: 0 | 1;
  locale?: string;
  label?: string;
  placeholder?: string;
  /** Override "today" (useful for tests and demos). */
  today?: string;
  align?: "left" | "right";
  className?: string;
};

/* ================================================================== */
/* Date helpers                                                       */
/* ================================================================== */

const pad = (n: number) => String(n).padStart(2, "0");
export const toISO = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const fromISO = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
export const addDays = (s: string, n: number) => {
  const d = fromISO(s);
  d.setDate(d.getDate() + n);
  return toISO(d);
};
const addMonths = (s: string, n: number) => {
  const d = fromISO(s);
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + n);
  d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
  return toISO(d);
};
const startOfMonth = (s: string) => s.slice(0, 8) + "01";
const endOfMonth = (s: string) => {
  const d = fromISO(s);
  return toISO(new Date(d.getFullYear(), d.getMonth() + 1, 0));
};
export const daysBetween = (a: string, b: string) => Math.round((fromISO(b).getTime() - fromISO(a).getTime()) / 86_400_000);
const todayISO = (): string => toISO(new Date());

/** Same length, immediately before. */
export const previousPeriod = (r: DateRange): DateRange => {
  const len = daysBetween(r.start, r.end) + 1;
  return { start: addDays(r.start, -len), end: addDays(r.start, -1) };
};

export const DEFAULT_PRESETS: RangePreset[] = [
  { id: "today", label: "Today", range: (t) => ({ start: t, end: t }) },
  { id: "yesterday", label: "Yesterday", range: (t) => ({ start: addDays(t, -1), end: addDays(t, -1) }) },
  { id: "7d", label: "Last 7 days", range: (t) => ({ start: addDays(t, -6), end: t }) },
  { id: "30d", label: "Last 30 days", range: (t) => ({ start: addDays(t, -29), end: t }) },
  { id: "mtd", label: "This month", range: (t) => ({ start: startOfMonth(t), end: t }) },
  { id: "lm", label: "Last month", range: (t) => ({ start: startOfMonth(addMonths(startOfMonth(t), -1)), end: endOfMonth(addMonths(startOfMonth(t), -1)) }) },
  { id: "90d", label: "Last 90 days", range: (t) => ({ start: addDays(t, -89), end: t }) },
  { id: "ytd", label: "Year to date", range: (t) => ({ start: t.slice(0, 4) + "-01-01", end: t }) },
];

/** Parse what people type: 2026-12-01, 12/01/2026, 1 Dec 2026, Dec 1 2026. */
export function parseDay(text: string, locale = "en-US"): string | null {
  const s = text.trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (m) return valid(+m[1], +m[2], +m[3]);
  m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})$/);
  if (m) {
    const y = +m[3] < 100 ? 2000 + +m[3] : +m[3];
    const dayFirst = !locale.startsWith("en-US");
    return dayFirst ? valid(y, +m[2], +m[1]) : valid(y, +m[1], +m[2]);
  }
  const months = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
  m = s.toLowerCase().match(/^(\d{1,2})\s+([a-z]{3})[a-z]*,?\s+(\d{4})$/) ?? null;
  if (m && months.includes(m[2])) return valid(+m[3], months.indexOf(m[2]) + 1, +m[1]);
  m = s.toLowerCase().match(/^([a-z]{3})[a-z]*\s+(\d{1,2}),?\s+(\d{4})$/);
  if (m && months.includes(m[1])) return valid(+m[3], months.indexOf(m[1]) + 1, +m[2]);
  return null;
}
function valid(y: number, mo: number, d: number) {
  const dt = new Date(y, mo - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === mo - 1 && dt.getDate() === d ? toISO(dt) : null;
}

/* ================================================================== */
/* Component                                                          */
/* ================================================================== */

const MONO = 'ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace';
const Svg = ({ d, className = "size-4" }: { d: string; className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

export function DateRangePicker({
  value,
  onChange,
  min,
  max,
  maxDays,
  isDisabled,
  allowDisabledInRange = true,
  presets = DEFAULT_PRESETS,
  compare = false,
  weekStartsOn = 1,
  locale = "en-US",
  label = "Date range",
  placeholder = "Pick a date range",
  today: todayProp,
  align = "left",
  className = "",
}: DateRangePickerProps) {
  const uid = useId();
  const [open, setOpen] = useState(false);
  const [today, setToday] = useState<string | null>(todayProp ?? null);
  const [draft, setDraft] = useState<{ start: string | null; end: string | null }>({ start: value?.start ?? null, end: value?.end ?? null });
  const [preset, setPreset] = useState<string | undefined>();
  const [hover, setHover] = useState<string | null>(null);
  const [focusDay, setFocusDay] = useState<string>(value?.end ?? todayProp ?? "2026-01-01");
  const [view, setView] = useState<string>(startOfMonth(value?.end ?? todayProp ?? "2026-01-01"));
  const [cmp, setCmp] = useState(false);
  const [typed, setTyped] = useState<{ start: string; end: string } | null>(null);
  const [error, setError] = useState("");
  const wrap = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const moveFocus = useRef(false);
  const [wide, setWide] = useState(true);

  /** First visible month so `d` is in view: the right-hand month when two are shown, never before min. */
  const viewFor = (d: string, isWide = wide) => {
    let v = startOfMonth(isWide ? addMonths(d, -1) : d);
    if (min && v < startOfMonth(min)) v = startOfMonth(min);
    return v;
  };

  useEffect(() => {
    if (todayProp) return;
    const t = setTimeout(() => setToday(todayISO()), 0);
    return () => clearTimeout(t);
  }, [todayProp]);

  const fmt = (s: string, withYear = true) => fromISO(s).toLocaleDateString(locale, { month: "short", day: "numeric", ...(withYear ? { year: "numeric" } : {}) });
  const fmtRange = (r: DateRange) => (r.start === r.end ? fmt(r.start) : r.start.slice(0, 4) === r.end.slice(0, 4) ? `${fmt(r.start, false)} – ${fmt(r.end)}` : `${fmt(r.start)} – ${fmt(r.end)}`);

  const crossesDisabled = (a: string, b: string) => {
    if (allowDisabledInRange || !isDisabled) return false;
    const [x, y] = a < b ? [a, b] : [b, a];
    for (let d = addDays(x, 1); d < y; d = addDays(d, 1)) if (isDisabled(d)) return true;
    return false;
  };
  const disabled = (d: string) =>
    (min && d < min) ||
    (max && d > max) ||
    isDisabled?.(d) ||
    (draft.start && !draft.end ? (maxDays ? Math.abs(daysBetween(draft.start, d)) + 1 > maxDays : false) || crossesDisabled(draft.start, d) : false);

  const openPicker = () => {
    const anchor = value?.end ?? today ?? todayISO();
    setDraft({ start: value?.start ?? null, end: value?.end ?? null });
    const isWide = Math.min(688, window.innerWidth - 24) >= 480; // matches the @[30rem] two-month breakpoint
    setWide(isWide);
    setView(viewFor(anchor, isWide));
    setFocusDay(anchor);
    setTyped(null);
    setError("");
    setOpen(true);
    moveFocus.current = true;
  };
  const close = (refocus = true) => {
    setOpen(false);
    setHover(null);
    if (refocus) trigger.current?.focus();
  };

  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) close(false);
    };
    const key = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("pointerdown", down);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", down);
      document.removeEventListener("keydown", key);
    };
  }, [open]);

  useEffect(() => {
    if (!open || !moveFocus.current) return;
    moveFocus.current = false;
    grid.current?.querySelector<HTMLButtonElement>(`[data-day="${focusDay}"]`)?.focus();
  }, [open, focusDay, view]);

  const pick = (d: string) => {
    if (disabled(d)) return;
    setPreset(undefined);
    setTyped(null);
    setError("");
    if (!draft.start || draft.end) setDraft({ start: d, end: null });
    else if (d < draft.start) setDraft({ start: d, end: draft.start });
    else setDraft({ start: draft.start, end: d });
  };

  const apply = (r: DateRange | null = draft.start && draft.end ? { start: draft.start, end: draft.end } : null, p = preset) => {
    if (!r) return;
    onChange(r, { preset: p, compare: compare && cmp ? previousPeriod(r) : null });
    close();
  };

  const choosePreset = (p: RangePreset) => {
    const t = today ?? todayISO();
    let r = p.range(t);
    if (min && r.start < min) r = { ...r, start: min };
    if (max && r.end > max) r = { ...r, end: max };
    setDraft(r);
    setPreset(p.id);
    setView(viewFor(r.end));
    setFocusDay(r.end);
    setTyped(null);
    setError("");
  };

  const commitTyped = (which: "start" | "end", text: string) => {
    if (!text.trim()) return;
    const d = parseDay(text, locale);
    if (!d) return setError(`“${text}” isn't a date — try ${locale.startsWith("en-US") ? "12/31/2026" : "31/12/2026"} or 2026-12-31`);
    if (disabled(d)) return setError(`${fmt(d)} isn't available`);
    setError("");
    const next = { ...draft, [which]: d };
    if (next.start && next.end && next.end < next.start) [next.start, next.end] = [next.end, next.start];
    setDraft(next);
    setPreset(undefined);
    setView(which === "end" ? viewFor(d) : startOfMonth(d));
    setFocusDay(d);
  };

  const onGridKey = (e: ReactKeyboardEvent) => {
    const steps: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    let next: string | null = null;
    if (e.key in steps) next = addDays(focusDay, steps[e.key]);
    else if (e.key === "PageUp") next = addMonths(focusDay, e.shiftKey ? -12 : -1);
    else if (e.key === "PageDown") next = addMonths(focusDay, e.shiftKey ? 12 : 1);
    else if (e.key === "Home") next = addDays(focusDay, -((fromISO(focusDay).getDay() - weekStartsOn + 7) % 7));
    else if (e.key === "End") next = addDays(focusDay, 6 - ((fromISO(focusDay).getDay() - weekStartsOn + 7) % 7));
    if (!next) return;
    e.preventDefault();
    setFocusDay(next);
    setHover(draft.start && !draft.end ? next : null);
    const second = addMonths(view, 1);
    if (next < view) setView(startOfMonth(next));
    else if (next > endOfMonth(wide ? second : view)) setView(viewFor(next));
    moveFocus.current = true;
  };

  /* range shown while hovering the second click */
  const lo = draft.start && !draft.end && hover ? (hover < draft.start ? hover : draft.start) : draft.start;
  const hi = draft.start && !draft.end && hover ? (hover < draft.start ? draft.start : hover) : draft.end;
  const cmpRange = compare && cmp && draft.start && draft.end ? previousPeriod({ start: draft.start, end: draft.end }) : null;
  const len = lo && hi ? daysBetween(lo, hi) + 1 : 0;

  const weekdays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(2026, 1, 1 + ((i + weekStartsOn) % 7)); // 1 Feb 2026 is a Sunday
    return { short: d.toLocaleDateString(locale, { weekday: "narrow" }), long: d.toLocaleDateString(locale, { weekday: "long" }) };
  });

  const renderMonth = (first: string) => {
    const lead = (fromISO(first).getDay() - weekStartsOn + 7) % 7;
    const days = Array.from({ length: lead + daysBetween(first, endOfMonth(first)) + 1 }, (_, i) => (i < lead ? null : addDays(first, i - lead)));
    while (days.length % 7) days.push(null);
    const title = fromISO(first).toLocaleDateString(locale, { month: "long", year: "numeric" });
    return (
      <div className="min-w-0">
        <p className="mb-2 text-center text-[13px] font-semibold" aria-hidden="true">
          {title}
        </p>
        <table role="grid" aria-label={title} className="w-full border-collapse">
          <thead>
            <tr>
              {weekdays.map((w) => (
                <th key={w.long} scope="col" abbr={w.long} className="pb-1 text-[10px] font-semibold opacity-70" style={{ fontFamily: MONO }}>
                  {w.short}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: days.length / 7 }, (_, r) => (
              <tr key={r}>
                {days.slice(r * 7, r * 7 + 7).map((d, c) => {
                  if (!d) return <td key={c} />;
                  const off = !!disabled(d);
                  const inRange = !!(lo && hi && d >= lo && d <= hi);
                  const isEdge = d === lo || d === hi;
                  const inCmp = !!(cmpRange && d >= cmpRange.start && d <= cmpRange.end);
                  const isToday = d === today;
                  const col = (fromISO(d).getDay() - weekStartsOn + 7) % 7;
                  return (
                    <td key={c} role="gridcell" aria-selected={inRange} className="p-0">
                      <div
                        className={`relative ${inRange && !(d === lo && d === hi) ? "bg-[var(--dr-accent)]/[.08]" : ""} ${d === lo || col === 0 || d.endsWith("-01") ? "rounded-l-full" : ""} ${d === hi || col === 6 || d === endOfMonth(d) ? "rounded-r-full" : ""} ${inCmp && !inRange ? "bg-amber-100/70" : ""}`}
                      >
                        <button
                          type="button"
                          data-day={d}
                          tabIndex={d === focusDay ? 0 : -1}
                          disabled={off}
                          aria-current={isToday ? "date" : undefined}
                          aria-label={`${fromISO(d).toLocaleDateString(locale, { weekday: "long", month: "long", day: "numeric", year: "numeric" })}${d === lo ? ", start" : ""}${d === hi ? ", end" : ""}${off ? ", unavailable" : ""}`}
                          onClick={() => pick(d)}
                          onMouseEnter={() => draft.start && !draft.end && setHover(d)}
                          onFocus={() => setFocusDay(d)}
                          className={`relative mx-auto grid size-9 place-items-center rounded-full text-[13px] tabular-nums transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--dr-accent)] ${
                            isEdge ? "bg-[var(--dr-accent)] font-semibold text-white" : off ? "cursor-not-allowed text-[var(--dr-ink)]/25 line-through" : "hover:bg-[var(--dr-ink)]/[.06]"
                          }`}
                        >
                          {fromISO(d).getDate()}
                          {isToday && <span aria-hidden="true" className={`absolute bottom-1 size-1 rounded-full ${isEdge ? "bg-white" : "bg-[var(--dr-accent)]"}`} />}
                        </button>
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  const style = { "--dr-ink": "#1d1430", "--dr-paper": "#fbf8f1", "--dr-rule": "rgba(29,20,48,.12)", "--dr-accent": "#351367" } as CSSProperties;
  const canApply = !!(draft.start && draft.end);
  const second = addMonths(view, 1);
  const prevDisabled = !!min && endOfMonth(addMonths(view, -1)) < min;
  const nextDisabled = !!max && startOfMonth(addMonths(view, wide ? 2 : 1)) > max;

  return (
    <div ref={wrap} style={style} className={`dr relative inline-block text-[var(--dr-ink)] ${className}`}>
      <style>{`
        @keyframes dr-pop { from { opacity: 0; transform: translateY(-6px) scale(.985) } }
        .dr-pop { animation: dr-pop .18s ease-out }
        @media (prefers-reduced-motion: reduce) { .dr-pop { animation: none } }
      `}</style>
      <span id={`${uid}-l`} className="mb-1.5 block text-[10px] font-semibold tracking-[0.18em] uppercase opacity-70" style={{ fontFamily: MONO }}>
        {label}
      </span>
      <button
        ref={trigger}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-labelledby={`${uid}-l ${uid}-v`}
        onClick={() => (open ? close() : openPicker())}
        className={`inline-flex h-11 min-w-[15rem] items-center gap-2.5 rounded-xl border bg-white px-3.5 text-sm transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--dr-accent)] ${open ? "border-[var(--dr-accent)] ring-4 ring-[var(--dr-accent)]/10" : "border-[var(--dr-rule)] hover:border-[var(--dr-ink)]/30"}`}
      >
        <Svg d="M7 3v3M17 3v3M4 8h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z" className="size-4 opacity-70" />
        <span id={`${uid}-v`} className={`flex-1 text-left tabular-nums ${value ? "font-medium" : "opacity-70"}`}>
          {value ? fmtRange(value) : placeholder}
        </span>
        <Svg d="M6 9l6 6 6-6" className={`size-4 opacity-70 transition ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="false"
          aria-label="Choose a date range"
          className={`dr-pop @container absolute top-full z-40 mt-2 w-[min(43rem,calc(100vw-1.5rem))] overflow-hidden rounded-2xl border border-[var(--dr-rule)] bg-white shadow-[0_30px_70px_-30px_rgba(29,20,48,.5)] ${align === "right" ? "right-0" : "left-0"}`}
        >
          <div className="flex flex-col @[38rem]:flex-row">
            {presets && (
              <div className="flex gap-1 overflow-x-auto border-b border-[var(--dr-rule)] bg-[var(--dr-paper)] p-2 @[38rem]:w-40 @[38rem]:shrink-0 @[38rem]:flex-col @[38rem]:border-r @[38rem]:border-b-0">
                {presets.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={preset === p.id}
                    onClick={() => choosePreset(p)}
                    className={`h-8 shrink-0 rounded-lg px-2.5 text-left text-[13px] whitespace-nowrap transition ${preset === p.id ? "bg-[var(--dr-accent)] font-medium text-white" : "hover:bg-[var(--dr-ink)]/[.05]"}`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            )}
            <div className="min-w-0 flex-1 p-4">
              {/* typed inputs */}
              <div className="mb-3 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                {(["start", "end"] as const).map((k, i) => (
                  <label key={k} className={i ? "col-start-3" : ""}>
                    <span className="sr-only">{k === "start" ? "Start date" : "End date"}</span>
                    <input
                      value={typed ? typed[k] : draft[k] ? fmt(draft[k]!) : ""}
                      placeholder={k === "start" ? "Start" : "End"}
                      onFocus={() => setTyped({ start: draft.start ? fmt(draft.start) : "", end: draft.end ? fmt(draft.end) : "" })}
                      onChange={(e) => setTyped((t) => ({ ...(t ?? { start: "", end: "" }), [k]: e.target.value }))}
                      onBlur={(e) => {
                        commitTyped(k, e.target.value);
                        setTyped(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          commitTyped(k, (e.target as HTMLInputElement).value);
                          setTyped(null);
                        }
                      }}
                      aria-invalid={!!error || undefined}
                      aria-describedby={`${uid}-err`}
                      className="h-9 w-full rounded-lg border border-[var(--dr-rule)] px-3 text-[13px] tabular-nums outline-none focus:border-[var(--dr-accent)] focus:ring-4 focus:ring-[var(--dr-accent)]/10"
                    />
                  </label>
                ))}
                <span className="col-start-2 row-start-1 text-xs opacity-70" aria-hidden="true">
                  →
                </span>
              </div>
              <p id={`${uid}-err`} role={error ? "alert" : undefined} className={`-mt-1 mb-2 text-xs text-rose-600 ${error ? "" : "hidden"}`}>
                {error}
              </p>

              {/* months */}
              <div className="relative">
                <div className="absolute top-0 right-0 left-0 flex justify-between">
                  <button type="button" aria-label="Previous month" disabled={prevDisabled} onClick={() => setView(addMonths(view, -1))} className="grid size-7 place-items-center rounded-lg hover:bg-[var(--dr-ink)]/[.06] disabled:opacity-25">
                    <Svg d="M15 6l-6 6 6 6" />
                  </button>
                  <button type="button" aria-label="Next month" disabled={nextDisabled} onClick={() => setView(addMonths(view, 1))} className="grid size-7 place-items-center rounded-lg hover:bg-[var(--dr-ink)]/[.06] disabled:opacity-25">
                    <Svg d="M9 6l6 6-6 6" />
                  </button>
                </div>
                <div ref={grid} onKeyDown={onGridKey} onMouseLeave={() => setHover(null)} className="grid gap-6 @[30rem]:grid-cols-2">
                  {renderMonth(view)}
                  <div className="hidden @[30rem]:block">
                    {renderMonth(second)}
                  </div>
                </div>
              </div>

              {/* footer */}
              <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-[var(--dr-rule)] pt-3">
                <p className="text-xs opacity-60" aria-live="polite">
                  {lo && hi ? (
                    <>
                      <span className="font-semibold tabular-nums opacity-100">{len} day{len === 1 ? "" : "s"}</span>
                      {maxDays ? ` · max ${maxDays}` : ""}
                    </>
                  ) : draft.start ? (
                    "Pick an end date"
                  ) : (
                    "Pick a start date"
                  )}
                </p>
                {compare && (
                  <label className="flex cursor-pointer items-center gap-2 text-xs">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={cmp}
                      onClick={() => setCmp((c) => !c)}
                      className={`relative h-5 w-9 rounded-full transition ${cmp ? "bg-[var(--dr-accent)]" : "bg-[var(--dr-ink)]/20"}`}
                    >
                      <span className={`absolute top-0.5 left-0.5 size-4 rounded-full bg-white shadow transition-transform ${cmp ? "translate-x-4" : ""}`} />
                    </button>
                    <span>
                      Compare{cmpRange && <span className="ml-1 rounded bg-amber-100 px-1 py-0.5 text-[11px] tabular-nums">{fmtRange(cmpRange)}</span>}
                    </span>
                  </label>
                )}
                <div className="ml-auto flex gap-2">
                  {value && (
                    <button
                      type="button"
                      onClick={() => {
                        onChange(null, {});
                        close();
                      }}
                      className="h-9 rounded-lg px-3 text-[13px] font-medium opacity-60 hover:opacity-100"
                    >
                      Clear
                    </button>
                  )}
                  <button type="button" onClick={() => close()} className="h-9 rounded-lg border border-[var(--dr-rule)] px-3.5 text-[13px] font-medium hover:bg-[var(--dr-ink)]/[.03]">
                    Cancel
                  </button>
                  <button type="button" disabled={!canApply} onClick={() => apply()} className="h-9 rounded-lg bg-[var(--dr-accent)] px-4 text-[13px] font-semibold text-white transition hover:brightness-125 disabled:opacity-40">
                    Apply
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default DateRangePicker;
