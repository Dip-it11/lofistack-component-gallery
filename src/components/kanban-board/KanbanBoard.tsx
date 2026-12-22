"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";

/* ================================================================== */
/* Types                                                              */
/* ================================================================== */

export type KanbanColumn = { id: string; title: string; /** Work-in-progress limit. */ limit?: number; /** Dot colour. */ color?: string };

export type KanbanCard = {
  id: string;
  columnId: string;
  title: string;
  description?: string;
  labels?: { text: string; color?: string }[];
  assignee?: { name: string; initials?: string; color?: string };
  /** "YYYY-MM-DD" */
  due?: string;
  priority?: "low" | "medium" | "high" | "urgent";
  comments?: number;
};

export type KanbanMove = { cardId: string; from: string; to: string; index: number };

export type KanbanBoardProps = {
  columns: KanbanColumn[];
  /** Order in this array is the order inside each column. */
  cards: KanbanCard[];
  onChange: (cards: KanbanCard[], move?: KanbanMove) => void;
  /** Return true, or a reason string to block the move ("Add an assignee before Review"). */
  canMove?: (card: KanbanCard, toColumn: KanbanColumn) => true | string;
  /** Create a card from the inline "Add card" box. */
  onAddCard?: (columnId: string, title: string) => KanbanCard | Promise<KanbanCard>;
  onOpenCard?: (card: KanbanCard) => void;
  /** Override "today" for due-date colours. */
  today?: string;
  className?: string;
};

/* ================================================================== */
/* Helpers                                                            */
/* ================================================================== */

const MONO = 'ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace';
const pad = (n: number) => String(n).padStart(2, "0");
const todayISO = (): string => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const dayDiff = (a: string, b: string) => Math.round((new Date(b + "T12:00:00").getTime() - new Date(a + "T12:00:00").getTime()) / 86_400_000);
const PRIORITY: Record<NonNullable<KanbanCard["priority"]>, { label: string; bars: number; color: string }> = {
  low: { label: "Low priority", bars: 1, color: "#64748b" },
  medium: { label: "Medium priority", bars: 2, color: "#b45309" },
  high: { label: "High priority", bars: 3, color: "#c2410c" },
  urgent: { label: "Urgent", bars: 3, color: "#e11d48" },
};

const Svg = ({ d, className = "size-4" }: { d: string; className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

type Drag = { id: string; from: string; overCol: string; overIndex: number; x: number; y: number; dx: number; dy: number; w: number; /** board height when the drag began, kept so nothing jumps */ bh: number };

/* ================================================================== */
/* Component                                                          */
/* ================================================================== */

export function KanbanBoard({ columns, cards, onChange, canMove, onAddCard, onOpenCard, today: todayProp, className = "" }: KanbanBoardProps) {
  const uid = useId();
  const [today, setToday] = useState<string | null>(todayProp ?? null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [kb, setKb] = useState<{ id: string; snapshot: KanbanCard[] } | null>(null);
  const [query, setQuery] = useState("");
  const [who, setWho] = useState<string[]>([]);
  const [adding, setAdding] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [menu, setMenu] = useState<string | null>(null);
  const [toast, setToast] = useState<{ text: string; tone: "ok" | "error" } | null>(null);
  const [announce, setAnnounce] = useState("");
  const board = useRef<HTMLDivElement>(null);
  const pending = useRef<{ id: string; x: number; y: number; el: HTMLElement; pointer: string } | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const latest = useRef({ cards, drag });
  useEffect(() => {
    latest.current = { cards, drag };
  });

  useEffect(() => {
    if (todayProp) return;
    const t = setTimeout(() => setToday(todayISO()), 0);
    return () => clearTimeout(t);
  }, [todayProp]);
  useEffect(() => () => clearTimeout(toastTimer.current), []);

  const say = (text: string, tone: "ok" | "error" = "ok") => {
    clearTimeout(toastTimer.current);
    setToast({ text, tone });
    setAnnounce(text);
    toastTimer.current = setTimeout(() => setToast(null), 3500);
  };

  const colOf = (id: string) => columns.find((c) => c.id === id)!;
  const people = [...new Map(cards.filter((c) => c.assignee).map((c) => [c.assignee!.name, c.assignee!])).values()];
  const q = query.trim().toLowerCase();
  const matches = (c: KanbanCard) =>
    (!q || [c.title, c.description, ...(c.labels ?? []).map((l) => l.text)].some((t) => t?.toLowerCase().includes(q))) && (!who.length || (c.assignee && who.includes(c.assignee.name)));
  const filtering = !!q || who.length > 0;

  /** Move a card to a column at a position among that column's cards (not counting the card itself). */
  const move = (list: KanbanCard[], id: string, to: string, index: number) => {
    const card = list.find((c) => c.id === id)!;
    const rest = list.filter((c) => c.id !== id);
    const inCol = rest.filter((c) => c.columnId === to);
    const moved = { ...card, columnId: to };
    if (index >= inCol.length) {
      const lastIdx = inCol.length ? rest.indexOf(inCol[inCol.length - 1]) + 1 : rest.length;
      rest.splice(lastIdx, 0, moved);
    } else rest.splice(rest.indexOf(inCol[index]), 0, moved);
    return rest;
  };

  const tryMove = (id: string, to: string, index: number, base = cards): boolean => {
    const card = base.find((c) => c.id === id)!;
    const target = colOf(to);
    if (card.columnId !== to) {
      const ok = canMove?.(card, target) ?? true;
      if (ok !== true) {
        say(ok, "error");
        return false;
      }
    }
    const next = move(base, id, to, index);
    onChange(next, { cardId: id, from: card.columnId, to, index });
    const count = next.filter((c) => c.columnId === to).length;
    if (card.columnId !== to && target.limit && count > target.limit) say(`${target.title} is over its limit (${count}/${target.limit})`, "error");
    return true;
  };

  /* ---------- pointer drag ---------- */
  const overFrom = (x: number, y: number, dragId: string): { col: string; index: number } | null => {
    const el = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-kb-col]");
    if (!el) return null;
    const col = el.dataset.kbCol!;
    const items = [...el.querySelectorAll<HTMLElement>("[data-kb-card]")].filter((n) => n.dataset.kbCard !== dragId);
    let index = items.length;
    for (let i = 0; i < items.length; i++) {
      const r = items[i].getBoundingClientRect();
      if (y < r.top + r.height / 2) {
        index = i;
        break;
      }
    }
    // index among visible cards → index among all cards of that column
    const visibleIds = items.map((n) => n.dataset.kbCard);
    const all = latest.current.cards.filter((c) => c.columnId === col && c.id !== dragId);
    const anchor = visibleIds[index];
    return { col, index: anchor ? all.findIndex((c) => c.id === anchor) : all.length };
  };

  const tryMoveRef = useRef(tryMove);
  useEffect(() => {
    tryMoveRef.current = tryMove;
  });
  useEffect(() => {
    const moveH = (e: PointerEvent) => {
      const p = pending.current;
      const d = latest.current.drag;
      if (p && !d) {
        if (Math.hypot(e.clientX - p.x, e.clientY - p.y) < 6) return;
        const r = p.el.getBoundingClientRect();
        const from = latest.current.cards.find((c) => c.id === p.id)!.columnId;
        const o = overFrom(e.clientX, e.clientY, p.id);
        setDrag({ id: p.id, from, overCol: o?.col ?? from, overIndex: o?.index ?? 0, x: e.clientX, y: e.clientY, dx: p.x - r.left, dy: p.y - r.top, w: r.width, bh: board.current?.offsetHeight ?? 0 });
        setMenu(null);
        return;
      }
      if (!d) return;
      e.preventDefault();
      const o = overFrom(e.clientX, e.clientY, d.id);
      setDrag({ ...d, x: e.clientX, y: e.clientY, ...(o ? { overCol: o.col, overIndex: o.index } : {}) });
      // auto-scroll the board near its edges
      const b = board.current;
      if (b) {
        const r = b.getBoundingClientRect();
        if (e.clientX > r.right - 60) b.scrollLeft += 14;
        else if (e.clientX < r.left + 60) b.scrollLeft -= 14;
      }
    };
    const upH = () => {
      const d = latest.current.drag;
      pending.current = null;
      if (!d) return;
      setDrag(null);
      const cur = latest.current.cards.find((c) => c.id === d.id)!;
      const sameSpot = cur.columnId === d.overCol && latest.current.cards.filter((c) => c.columnId === d.overCol).indexOf(cur) === d.overIndex;
      if (!sameSpot) tryMoveRef.current(d.id, d.overCol, d.overIndex);
    };
    window.addEventListener("pointermove", moveH, { passive: false });
    window.addEventListener("pointerup", upH);
    window.addEventListener("pointercancel", upH);
    return () => {
      window.removeEventListener("pointermove", moveH);
      window.removeEventListener("pointerup", upH);
      window.removeEventListener("pointercancel", upH);
    };
  }, []);

  const startPointer = (e: ReactPointerEvent<HTMLElement>, id: string, handle: boolean) => {
    if (e.button !== 0 || kb) return;
    if (e.pointerType !== "mouse" && !handle) return; // touch drags from the grip only, so the board can still scroll
    if (!handle && (e.target as HTMLElement).closest("button:not([data-kb-open]),a,input,textarea")) return;
    const el = (e.currentTarget.closest("[data-kb-card]") as HTMLElement) ?? e.currentTarget;
    pending.current = { id, x: e.clientX, y: e.clientY, el, pointer: e.pointerType };
  };

  /* ---------- keyboard move ---------- */
  const onCardKey = (e: ReactKeyboardEvent, card: KanbanCard) => {
    if (!kb) {
      if (e.key === " " && (e.target as HTMLElement).dataset.kbGrip !== undefined) {
        e.preventDefault();
        setKb({ id: card.id, snapshot: cards });
        setAnnounce(`Picked up ${card.title} in ${colOf(card.columnId).title}. Use arrow keys to move, Space to drop, Escape to cancel.`);
      }
      return;
    }
    if (kb.id !== card.id) return;
    const colIdx = columns.findIndex((c) => c.id === card.columnId);
    const inCol = cards.filter((c) => c.columnId === card.columnId);
    const pos = inCol.findIndex((c) => c.id === card.id);
    const refocus = () => requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-kb-grip="${card.id}"]`)?.focus());
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      const to = columns[colIdx + (e.key === "ArrowRight" ? 1 : -1)];
      if (!to) return;
      if (tryMove(card.id, to.id, Math.min(pos, cards.filter((c) => c.columnId === to.id).length))) {
        setAnnounce(`Moved to ${to.title}`);
        refocus();
      }
    } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      const ni = pos + (e.key === "ArrowDown" ? 1 : -1);
      if (ni < 0 || ni >= inCol.length) return;
      tryMove(card.id, card.columnId, ni);
      setAnnounce(`Position ${ni + 1} of ${inCol.length} in ${colOf(card.columnId).title}`);
      refocus();
    } else if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      setKb(null);
      setAnnounce(`Dropped ${card.title} in ${colOf(card.columnId).title}`);
    } else if (e.key === "Escape") {
      e.preventDefault();
      onChange(kb.snapshot);
      setKb(null);
      setAnnounce("Move cancelled");
      refocus();
    }
  };

  const addCard = async (columnId: string) => {
    const title = draft.trim();
    if (!title || !onAddCard) return;
    const card = await onAddCard(columnId, title);
    onChange([...cards, card], { cardId: card.id, from: columnId, to: columnId, index: cards.filter((c) => c.columnId === columnId).length });
    setDraft("");
    setAnnounce(`Added ${title} to ${colOf(columnId).title}`);
  };

  const style = { "--kb-ink": "#1d1430", "--kb-paper": "#fbf8f1", "--kb-rule": "rgba(29,20,48,.11)", "--kb-accent": "#351367" } as CSSProperties;
  const dragged = drag ? cards.find((c) => c.id === drag.id) : null;

  const renderCard = (c: KanbanCard, ghost = false) => {
    const overdue = today && c.due ? dayDiff(today, c.due) : null;
    const lifted = kb?.id === c.id;
    return (
      <div
        className={`group relative rounded-xl border bg-white p-3 text-[13px] transition-shadow ${ghost ? "rotate-[2deg] border-[var(--kb-accent)]/40 shadow-[0_24px_50px_-20px_rgba(29,20,48,.55)]" : lifted ? "border-[var(--kb-accent)] shadow-[0_0_0_3px_rgba(53,19,103,.15)]" : "border-[var(--kb-rule)] shadow-[0_1px_0_rgba(29,20,48,.04)] hover:shadow-[0_8px_20px_-12px_rgba(29,20,48,.35)]"}`}
      >
        {!!c.labels?.length && (
          <div className="mb-2 flex flex-wrap gap-1">
            {c.labels.map((l) => (
              <span key={l.text} className="rounded-md px-1.5 py-0.5 text-[10.5px] font-semibold" style={{ background: `${l.color ?? "#351367"}18`, color: `color-mix(in oklab, ${l.color ?? "#351367"} 62%, #000)` }}>
                {l.text}
              </span>
            ))}
          </div>
        )}
        <div className="flex items-start gap-1.5">
          <button
            type="button"
            data-kb-open=""
            onClick={() => onOpenCard?.(c)}
            className="min-w-0 flex-1 rounded text-left leading-snug font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--kb-accent)]"
          >
            {c.title}
          </button>
          {!ghost && (
            <div className="relative -mt-1 -mr-1 flex shrink-0">
              <button
                type="button"
                aria-label={`Move ${c.title}`}
                aria-haspopup="menu"
                aria-expanded={menu === c.id}
                onClick={() => setMenu(menu === c.id ? null : c.id)}
                className="grid size-7 place-items-center rounded-md opacity-0 transition group-hover:opacity-60 hover:bg-[var(--kb-ink)]/[.06] focus-visible:opacity-100 aria-expanded:opacity-100 max-[900px]:opacity-50"
              >
                <Svg d="M5 12h.01M12 12h.01M19 12h.01" className="size-4" />
              </button>
              <button
                type="button"
                data-kb-grip={c.id}
                aria-label={`Drag ${c.title}. Press Space to pick up with the keyboard.`}
                aria-pressed={lifted}
                onKeyDown={(e) => onCardKey(e, c)}
                onPointerDown={(e) => startPointer(e, c.id, true)}
                className="grid size-7 cursor-grab touch-none place-items-center rounded-md opacity-35 transition hover:bg-[var(--kb-ink)]/[.06] hover:opacity-80 focus-visible:opacity-100 active:cursor-grabbing"
              >
                <Svg d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01" className="size-4" />
              </button>
              {menu === c.id && (
                <div role="menu" aria-label="Move to" className="kb-in absolute top-8 right-0 z-30 w-44 rounded-xl border border-[var(--kb-rule)] bg-white p-1 shadow-[0_18px_40px_-18px_rgba(29,20,48,.4)]">
                  <p className="px-2 pt-1 pb-1 text-[10px] font-semibold tracking-[0.16em] uppercase opacity-70" style={{ fontFamily: MONO }}>
                    Move to
                  </p>
                  {columns
                    .filter((col) => col.id !== c.columnId)
                    .map((col) => (
                      <button
                        key={col.id}
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMenu(null);
                          if (tryMove(c.id, col.id, 0)) say(`Moved “${c.title}” to ${col.title}`);
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[13px] hover:bg-[var(--kb-accent)]/[.06]"
                      >
                        <span className="size-2 rounded-full" style={{ background: col.color ?? "#351367" }} />
                        {col.title}
                      </button>
                    ))}
                </div>
              )}
            </div>
          )}
        </div>
        {c.description && <p className="mt-1 line-clamp-2 text-[12.5px] opacity-70">{c.description}</p>}
        {(c.due || c.priority || c.comments || c.assignee) && (
          <div className="mt-2.5 flex items-center gap-2.5 text-[11.5px]">
            {c.priority && (
              <span title={PRIORITY[c.priority].label} className="flex items-end gap-[2px]" style={{ color: PRIORITY[c.priority].color }}>
                <span className="sr-only">{PRIORITY[c.priority].label}</span>
                {[0, 1, 2].map((i) => (
                  <span key={i} aria-hidden="true" className="w-[3px] rounded-sm" style={{ height: 5 + i * 3, background: "currentColor", opacity: i < PRIORITY[c.priority!].bars ? 1 : 0.2 }} />
                ))}
              </span>
            )}
            {c.due && today && (
              <span
                className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 tabular-nums ${overdue !== null && overdue < 0 && c.columnId !== columns[columns.length - 1].id ? "bg-rose-50 font-medium text-rose-700" : overdue !== null && overdue <= 2 ? "bg-amber-50 text-amber-800" : "opacity-60"}`}
              >
                <Svg d="M7 3v3M17 3v3M4 8h16M5 5h14v15H5z" className="size-3" />
                {new Date(c.due + "T12:00:00").toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                {overdue !== null && overdue < 0 && c.columnId !== columns[columns.length - 1].id && <span className="sr-only">, overdue</span>}
              </span>
            )}
            {!!c.comments && (
              <span className="inline-flex items-center gap-1 opacity-70">
                <Svg d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" className="size-3" />
                {c.comments}
              </span>
            )}
            {c.assignee && (
              <span title={c.assignee.name} className="ml-auto grid size-6 place-items-center rounded-full text-[9.5px] font-semibold text-white ring-2 ring-white" style={{ background: c.assignee.color ?? "#351367" }}>
                {c.assignee.initials ?? c.assignee.name.slice(0, 2).toUpperCase()}
                <span className="sr-only">Assigned to {c.assignee.name}</span>
              </span>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <section style={style} aria-label="Board" className={`kb @container relative rounded-[1.5rem] border border-[var(--kb-rule)] bg-[var(--kb-paper)] text-[var(--kb-ink)] ${drag ? "select-none" : ""} ${className}`}>
      <style>{`
        @keyframes kb-in { from { opacity: 0; transform: translateY(4px) } }
        .kb-in { animation: kb-in .18s ease-out }
        @media (prefers-reduced-motion: reduce) { .kb-in { animation: none } }
      `}</style>
      {/* toolbar */}
      <div className="flex flex-wrap items-center gap-2 px-4 pt-4 pb-3 @3xl:px-5">
        <label className="relative flex h-9 min-w-0 flex-1 basis-48 items-center">
          <span className="sr-only">Filter cards</span>
          <Svg d="M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3" className="pointer-events-none absolute left-3 size-4 opacity-70" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter cards…"
            className="h-9 w-full rounded-lg border border-[var(--kb-rule)] bg-white pr-3 pl-9 text-sm outline-none focus:border-[var(--kb-accent)] focus:ring-4 focus:ring-[var(--kb-accent)]/10"
          />
        </label>
        <div role="group" aria-label="Filter by assignee" className="flex items-center -space-x-1.5">
          {people.map((p) => {
            const on = who.includes(p.name);
            return (
              <button
                key={p.name}
                type="button"
                aria-pressed={on}
                title={p.name}
                onClick={() => setWho((w) => (on ? w.filter((x) => x !== p.name) : [...w, p.name]))}
                className={`relative grid size-8 place-items-center rounded-full text-[10px] font-semibold text-white ring-2 transition hover:z-10 hover:-translate-y-0.5 ${on ? "z-10 ring-[var(--kb-accent)]" : "ring-[var(--kb-paper)]"} ${who.length && !on ? "opacity-70" : ""}`}
                style={{ background: p.color ?? "#351367" }}
              >
                {p.initials ?? p.name.slice(0, 2).toUpperCase()}
                <span className="sr-only">{p.name}</span>
              </button>
            );
          })}
        </div>
        {filtering && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setWho([]);
            }}
            className="h-8 rounded-lg px-2 text-xs font-medium underline decoration-[var(--kb-ink)]/25 underline-offset-2 opacity-70 hover:opacity-100"
          >
            Clear
          </button>
        )}
      </div>

      {/* columns */}
      <div ref={board} style={drag ? { minHeight: drag.bh } : undefined} className="flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-4 @3xl:snap-none @3xl:px-5" aria-describedby={`${uid}-help`}>
        {columns.map((col) => {
          const all = cards.filter((c) => c.columnId === col.id);
          const shown = all.filter((c) => matches(c) && c.id !== drag?.id);
          const count = all.length + (drag && drag.overCol === col.id && drag.from !== col.id ? 1 : 0) - (drag && drag.from === col.id && drag.overCol !== col.id ? 1 : 0);
          const over = !!col.limit && count > col.limit;
          const placeAt = drag && drag.overCol === col.id ? shown.findIndex((c) => all.filter((x) => x.id !== drag.id).indexOf(c) >= drag.overIndex) : -2;
          const ph = placeAt === -1 ? shown.length : placeAt;
          return (
            <div key={col.id} data-kb-col={col.id} className={`flex w-[17.5rem] shrink-0 snap-start flex-col rounded-2xl transition-colors ${drag?.overCol === col.id ? "bg-[var(--kb-accent)]/[.05]" : "bg-[var(--kb-ink)]/[.025]"}`}>
              <div className="flex items-center gap-2 px-3 pt-3 pb-2">
                <span className="size-2 rounded-full" style={{ background: col.color ?? "#351367" }} aria-hidden="true" />
                <h3 className="text-[13px] font-semibold">{col.title}</h3>
                <span className={`ml-auto rounded-full px-1.5 py-0.5 text-[11px] tabular-nums ${over ? "bg-rose-100 font-semibold text-rose-700" : "opacity-70"}`} style={{ fontFamily: MONO }} title={col.limit ? "Cards / limit" : "Cards"}>
                  {count}
                  {col.limit ? `/${col.limit}` : ""}
                  {over && <span className="sr-only"> — over the limit</span>}
                </span>
              </div>
              <ul className="flex min-h-16 flex-1 flex-col gap-2 px-2 pb-2">
                {shown.map((c, i) => (
                  <li key={c.id} className="list-none">
                    {ph === i && <div aria-hidden="true" className="mb-2 h-16 rounded-xl border-2 border-dashed border-[var(--kb-accent)]/35 bg-[var(--kb-accent)]/[.04]" />}
                    <div data-kb-card={c.id} onPointerDown={(e) => startPointer(e, c.id, false)} className={`cursor-grab active:cursor-grabbing ${kb && kb.id !== c.id ? "opacity-60" : ""}`}>
                      {renderCard(c)}
                    </div>
                  </li>
                ))}
                {ph === shown.length && <li aria-hidden="true" className="h-16 list-none rounded-xl border-2 border-dashed border-[var(--kb-accent)]/35 bg-[var(--kb-accent)]/[.04]" />}
                {!shown.length && !drag && <li className="list-none rounded-xl border border-dashed border-[var(--kb-rule)] px-3 py-5 text-center text-xs opacity-70">{filtering ? "No matching cards" : "Drop cards here"}</li>}
              </ul>
              {onAddCard &&
                (adding === col.id ? (
                  <div className="kb-in px-2 pb-2">
                    <textarea
                      autoFocus
                      value={draft}
                      rows={2}
                      placeholder="Card title…"
                      aria-label={`New card in ${col.title}`}
                      onChange={(e) => setDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          void addCard(col.id);
                        } else if (e.key === "Escape") {
                          setAdding(null);
                          setDraft("");
                        }
                      }}
                      className="w-full resize-none rounded-xl border border-[var(--kb-accent)] bg-white px-3 py-2 text-[13px] outline-none ring-4 ring-[var(--kb-accent)]/10"
                    />
                    <div className="mt-1.5 flex gap-1.5">
                      <button type="button" onClick={() => void addCard(col.id)} disabled={!draft.trim()} className="h-8 rounded-lg bg-[var(--kb-accent)] px-3 text-xs font-semibold text-white disabled:opacity-40">
                        Add card
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAdding(null);
                          setDraft("");
                        }}
                        className="h-8 rounded-lg px-2 text-xs opacity-60 hover:opacity-100"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setAdding(col.id);
                      setDraft("");
                    }}
                    className="mx-2 mb-2 flex h-9 items-center gap-1.5 rounded-xl px-2 text-[13px] font-medium opacity-70 transition hover:bg-[var(--kb-ink)]/[.04] hover:opacity-100"
                  >
                    <Svg d="M12 5v14M5 12h14" className="size-4" />
                    Add card
                  </button>
                ))}
            </div>
          );
        })}
      </div>

      {/* dragged card follows the pointer */}
      {drag && dragged && (
        <div aria-hidden="true" className="pointer-events-none fixed z-50" style={{ left: drag.x - drag.dx, top: drag.y - drag.dy, width: drag.w }}>
          {renderCard(dragged, true)}
        </div>
      )}

      {toast && (
        <div role={toast.tone === "error" ? "alert" : "status"} className={`kb-in absolute bottom-4 left-1/2 z-40 -translate-x-1/2 rounded-xl px-4 py-2.5 text-[13px] font-medium shadow-lg ${toast.tone === "error" ? "bg-rose-600 text-white" : "bg-[var(--kb-ink)] text-white"}`}>
          {toast.text}
        </div>
      )}
      <p id={`${uid}-help`} className="sr-only">
        To move a card with the keyboard, focus its drag handle, press Space, use the arrow keys, then press Space again.
      </p>
      <p className="sr-only" aria-live="assertive">
        {announce}
      </p>
    </section>
  );
}

export default KanbanBoard;
