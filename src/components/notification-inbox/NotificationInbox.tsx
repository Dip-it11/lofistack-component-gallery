"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";

/* ================================================================== */
/* Types                                                              */
/* ================================================================== */

export type NotificationAction = { id: string; label: string; tone?: "primary" | "default" | "danger" };

export type InboxNotification = {
  id: string;
  /** Who did it — shown in bold at the start. */
  actor?: string;
  /** The rest of the sentence: "commented on Invoice INV-2041". */
  title: string;
  /** Optional quoted text or details. */
  body?: string;
  /** ISO string or Date. */
  createdAt: string | Date;
  read: boolean;
  /** Used by the tabs (e.g. "mention", "billing", "system"). */
  category?: string;
  /** Initials or an image URL. */
  avatar?: string;
  icon?: ReactNode;
  href?: string;
  /** Inline buttons such as Approve / Decline. */
  actions?: NotificationAction[];
  /** Set after an action ran, e.g. "Approved". Hides the action buttons. */
  resolved?: string;
};

export type NotificationTab = { id: string; label: string; filter: (n: InboxNotification) => boolean };

export type NotificationInboxProps = {
  items: InboxNotification[];
  /** Mark these as read (or unread with read=false). */
  onMarkRead?: (ids: string[], read: boolean) => void;
  onArchive?: (ids: string[]) => void;
  /** Runs an inline action. Return a short result ("Approved") or throw to show an error. */
  onAction?: (item: InboxNotification, actionId: string) => Promise<string | void> | string | void;
  /** Clicking an item (also marks it read). */
  onOpen?: (item: InboxNotification) => void;
  /** Infinite list. */
  hasMore?: boolean;
  onLoadMore?: () => Promise<void> | void;
  tabs?: NotificationTab[];
  title?: string;
  /** Render the panel inline instead of behind a bell button. */
  inline?: boolean;
  /** Link for the gear icon. */
  settingsHref?: string;
  /** Mark everything read when the panel opens (default false). */
  markReadOnOpen?: boolean;
  align?: "left" | "right";
  className?: string;
};

/* ================================================================== */
/* Helpers                                                            */
/* ================================================================== */

const MONO = 'ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace';
const now = (): number => Date.now();
const toMs = (d: string | Date) => (d instanceof Date ? d.getTime() : new Date(d).getTime());

export function timeAgo(ms: number, at: number) {
  const s = Math.max(0, Math.round((at - ms) / 1000));
  if (s < 45) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h`;
  const d = Math.round(h / 24);
  if (d < 7) return `${d}d`;
  return new Date(ms).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function dayGroup(ms: number, at: number) {
  const a = new Date(at);
  const start = new Date(a.getFullYear(), a.getMonth(), a.getDate()).getTime();
  if (ms >= start) return "Today";
  if (ms >= start - 86_400_000) return "Yesterday";
  if (ms >= start - 6 * 86_400_000) return "This week";
  return "Earlier";
}

const DEFAULT_TABS: NotificationTab[] = [
  { id: "all", label: "All", filter: () => true },
  { id: "unread", label: "Unread", filter: (n) => !n.read },
  { id: "mentions", label: "Mentions", filter: (n) => n.category === "mention" },
];

const Svg = ({ d, className = "size-4" }: { d: string; className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);
const P = {
  bell: "M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10.3 20a2 2 0 0 0 3.4 0",
  check: "M5 12l5 5L20 7",
  checks: "M2 12l5 5L18 6M12 17l1 1L22 9",
  archive: "M3 4h18v4H3zM5 8v11a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8M10 12h4",
  gear: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.8 1.2V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3.1 14H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 10 3.1V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0 1.2 2.9H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z",
  dot: "M12 12h.01",
  x: "M18 6 6 18M6 6l12 12",
  inbox: "M22 12h-6l-2 3h-4l-2-3H2M5.5 5h13L22 12v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-6z",
};

/* ================================================================== */
/* Component                                                          */
/* ================================================================== */

export function NotificationInbox({
  items,
  onMarkRead,
  onArchive,
  onAction,
  onOpen,
  hasMore = false,
  onLoadMore,
  tabs = DEFAULT_TABS,
  title = "Notifications",
  inline = false,
  settingsHref,
  markReadOnOpen = false,
  align = "right",
  className = "",
}: NotificationInboxProps) {
  const uid = useId();
  const [open, setOpen] = useState(inline);
  const [tab, setTab] = useState(tabs[0]?.id ?? "all");
  const [at, setAt] = useState<number | null>(null);
  const [busy, setBusy] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loadingMore, setLoadingMore] = useState(false);
  const [announce, setAnnounce] = useState("");
  const [ring, setRing] = useState(false);
  const [nudge, setNudge] = useState(0); // keeps the popover on screen on narrow phones
  const wrap = useRef<HTMLDivElement>(null);
  const bell = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const sentinel = useRef<HTMLLIElement>(null);
  const seen = useRef<Set<string> | null>(null);

  /* live clock for "5m ago" (client only, so no hydration mismatch) */
  useEffect(() => {
    const t0 = setTimeout(() => setAt(now()), 0);
    const iv = setInterval(() => setAt(now()), 30_000);
    return () => {
      clearTimeout(t0);
      clearInterval(iv);
    };
  }, []);

  /* announce + ring the bell when new notifications arrive */
  useEffect(() => {
    const ids = new Set(items.map((i) => i.id));
    if (seen.current) {
      const fresh = items.filter((i) => !seen.current!.has(i.id) && !i.read);
      if (fresh.length) {
        const t = setTimeout(() => {
          setAnnounce(fresh.length === 1 ? `New notification: ${fresh[0].actor ?? ""} ${fresh[0].title}` : `${fresh.length} new notifications`);
          setRing(true);
        }, 0);
        const t2 = setTimeout(() => setRing(false), 1200);
        seen.current = ids;
        return () => {
          clearTimeout(t);
          clearTimeout(t2);
        };
      }
    }
    seen.current = ids;
  }, [items]);

  /* close on outside click / Escape (popover mode) */
  useEffect(() => {
    if (inline || !open) return;
    const down = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        bell.current?.focus();
      }
    };
    document.addEventListener("pointerdown", down);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", down);
      document.removeEventListener("keydown", key);
    };
  }, [open, inline]);

  /* infinite scroll */
  useEffect(() => {
    const el = sentinel.current;
    if (!el || !hasMore || !onLoadMore || !open) return;
    const io = new IntersectionObserver(
      async ([e]) => {
        if (!e.isIntersecting || loadingRef.current) return;
        loadingRef.current = true;
        setLoadingMore(true);
        try {
          await onLoadMore();
        } finally {
          loadingRef.current = false;
          setLoadingMore(false);
        }
      },
      { root: list.current, rootMargin: "80px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [hasMore, onLoadMore, open, tab]);
  const loadingRef = useRef(false);

  const unread = items.filter((i) => !i.read).length;
  const active = tabs.find((t) => t.id === tab) ?? tabs[0];
  const shown = items.filter(active.filter).sort((a, b) => toMs(b.createdAt) - toMs(a.createdAt));
  const groups: [string, InboxNotification[]][] = [];
  for (const n of shown) {
    const g = at === null ? "Recent" : dayGroup(toMs(n.createdAt), at);
    const last = groups[groups.length - 1];
    if (last && last[0] === g) last[1].push(n);
    else groups.push([g, [n]]);
  }

  const toggle = () => {
    const next = !open;
    if (next && bell.current) {
      const r = bell.current.getBoundingClientRect();
      const w = Math.min(400, window.innerWidth - 24);
      const left = align === "right" ? r.right - w : r.left;
      setNudge(left < 12 ? 12 - left : left + w > window.innerWidth - 12 ? window.innerWidth - 12 - (left + w) : 0);
    }
    setOpen(next);
    if (next && markReadOnOpen && unread) onMarkRead?.(items.filter((i) => !i.read).map((i) => i.id), true);
  };

  const run = async (n: InboxNotification, a: NotificationAction) => {
    setBusy((b) => ({ ...b, [n.id]: a.id }));
    setErrors((e) => ({ ...e, [n.id]: "" }));
    try {
      await onAction?.(n, a.id);
      if (!n.read) onMarkRead?.([n.id], true);
    } catch (err) {
      setErrors((e) => ({ ...e, [n.id]: err instanceof Error ? err.message : "That didn't work — try again." }));
    } finally {
      setBusy((b) => {
        const next = { ...b };
        delete next[n.id];
        return next;
      });
    }
  };

  /* arrow keys move between items */
  const onListKey = (e: ReactKeyboardEvent) => {
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) return;
    const rows = [...(list.current?.querySelectorAll<HTMLElement>("[data-ni-row]") ?? [])];
    const i = rows.indexOf(document.activeElement as HTMLElement);
    const j = e.key === "Home" ? 0 : e.key === "End" ? rows.length - 1 : Math.max(0, Math.min(rows.length - 1, i + (e.key === "ArrowDown" ? 1 : -1)));
    if (rows[j]) {
      e.preventDefault();
      rows[j].focus();
    }
  };

  const style = { "--ni-ink": "#1d1430", "--ni-paper": "#fbf8f1", "--ni-rule": "rgba(29,20,48,.1)", "--ni-accent": "#351367" } as CSSProperties;

  const panel = (
    <div
      id={`${uid}-panel`}
      role={inline ? "region" : "dialog"}
      aria-label={title}
      style={!inline && nudge ? { transform: `translateX(${nudge}px)` } : undefined}
      className={`ni-panel @container flex max-h-[min(36rem,calc(100dvh-6rem))] flex-col overflow-hidden rounded-2xl border border-[var(--ni-rule)] bg-white text-[var(--ni-ink)] ${
        inline ? "h-full w-full" : `absolute top-full z-40 mt-2 w-[min(25rem,calc(100vw-1.5rem))] shadow-[0_28px_60px_-28px_rgba(29,20,48,.45)] ${align === "right" ? "right-0" : "left-0"}`
      }`}
    >
      {/* header */}
      <div className="flex items-center gap-2 border-b border-[var(--ni-rule)] bg-[var(--ni-paper)] px-4 pt-3.5">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h2 className="text-[15px] font-semibold tracking-[-0.01em]">{title}</h2>
            {unread > 0 && (
              <span className="rounded-full bg-[var(--ni-accent)] px-1.5 py-px text-[10px] font-semibold text-white tabular-nums" style={{ fontFamily: MONO }}>
                {unread} new
              </span>
            )}
          </div>
          <div role="tablist" aria-label="Filter notifications" className="-mb-px mt-2 flex gap-4">
            {tabs.map((t) => {
              const count = items.filter((n) => t.filter(n) && !n.read).length;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === t.id}
                  onClick={() => setTab(t.id)}
                  className={`flex items-center gap-1.5 border-b-2 pb-2.5 text-[13px] font-medium transition ${tab === t.id ? "border-[var(--ni-accent)] text-[var(--ni-ink)]" : "border-transparent text-[var(--ni-ink)]/70 hover:text-[var(--ni-ink)]"}`}
                >
                  {t.label}
                  {t.id !== "unread" && count > 0 && <span className="text-[11px] tabular-nums opacity-70">{count}</span>}
                </button>
              );
            })}
          </div>
        </div>
        <div className="flex items-center gap-0.5 self-start">
          <button
            type="button"
            disabled={!unread}
            onClick={() => {
              onMarkRead?.(items.filter((i) => !i.read).map((i) => i.id), true);
              setAnnounce("All notifications marked as read");
            }}
            aria-label="Mark all read"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-[var(--ni-accent)] transition hover:bg-[var(--ni-accent)]/[.06] disabled:text-[var(--ni-ink)]/30 disabled:hover:bg-transparent"
          >
            <Svg d={P.checks} className="size-4" />
            <span className="hidden @[22rem]:inline">Mark all read</span>
          </button>
          {settingsHref && (
            <a href={settingsHref} aria-label="Notification settings" className="grid size-8 place-items-center rounded-lg opacity-70 hover:bg-[var(--ni-ink)]/[.05] hover:opacity-100">
              <Svg d={P.gear} />
            </a>
          )}
        </div>
      </div>

      {/* list */}
      <ul ref={list} role="list" onKeyDown={onListKey} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {shown.length === 0 && (
          <li className="flex flex-col items-center gap-2 px-6 py-14 text-center">
            <span className="grid size-11 place-items-center rounded-full bg-[var(--ni-paper)] text-[var(--ni-accent)]">
              <Svg d={P.inbox} className="size-5" />
            </span>
            <p className="text-sm font-semibold">{tab === "unread" ? "You're all caught up" : "Nothing here yet"}</p>
            <p className="max-w-[28ch] text-xs opacity-70">{tab === "unread" ? "New notifications will show up here." : "When something happens, you'll see it here."}</p>
          </li>
        )}
        {groups.map(([g, ns]) => (
          <li key={g}>
            <p className="sticky top-0 z-[1] bg-white/95 px-4 pt-3 pb-1.5 text-[10px] font-semibold tracking-[0.18em] uppercase opacity-70 backdrop-blur" style={{ fontFamily: MONO }}>
              {g}
            </p>
            <ul role="list">
              {ns.map((n) => {
                const isImg = !!n.avatar && /^(https?:|\/|data:)/.test(n.avatar);
                return (
                  <li key={n.id} className={`ni-row group relative ${n.read ? "" : "bg-[var(--ni-accent)]/[.035]"}`}>
                    {!n.read && <span aria-hidden="true" className="absolute top-0 bottom-0 left-0 w-[2px] bg-[var(--ni-accent)]" />}
                    <div className="flex gap-3 px-4 py-3">
                      <span className="relative mt-0.5 shrink-0">
                        {isImg ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={n.avatar} alt="" className="size-9 rounded-full object-cover" />
                        ) : (
                          <span className="grid size-9 place-items-center rounded-full bg-[var(--ni-paper)] text-[11px] font-semibold text-[var(--ni-accent)] ring-1 ring-[var(--ni-rule)]">{n.icon ?? n.avatar ?? "•"}</span>
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <button
                          type="button"
                          data-ni-row=""
                          onClick={() => {
                            if (!n.read) onMarkRead?.([n.id], true);
                            onOpen?.(n);
                          }}
                          className="block w-full rounded text-left text-[13.5px] leading-snug focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ni-accent)]"
                        >
                          <span className="sr-only">{n.read ? "" : "Unread: "}</span>
                          {n.actor && <span className="font-semibold">{n.actor} </span>}
                          <span className={n.read ? "opacity-75" : ""}>{n.title}</span>
                          {n.body && <span className="mt-1 line-clamp-2 block rounded-lg border-l-2 border-[var(--ni-rule)] pl-2.5 text-[13px] opacity-65">{n.body}</span>}
                        </button>
                        <p className="mt-1 flex items-center gap-1.5 text-[11.5px] opacity-70">
                          {at !== null && <time dateTime={new Date(toMs(n.createdAt)).toISOString()}>{timeAgo(toMs(n.createdAt), at)}</time>}
                          {n.category && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="capitalize">{n.category}</span>
                            </>
                          )}
                        </p>
                        {n.resolved ? (
                          <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11.5px] font-medium text-emerald-700">
                            <Svg d={P.check} className="size-3" />
                            {n.resolved}
                          </p>
                        ) : (
                          !!n.actions?.length && (
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              {n.actions.map((a) => (
                                <button
                                  key={a.id}
                                  type="button"
                                  disabled={!!busy[n.id]}
                                  onClick={() => run(n, a)}
                                  className={`inline-flex h-7 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition disabled:opacity-50 ${
                                    a.tone === "primary"
                                      ? "bg-[var(--ni-accent)] text-white hover:brightness-125"
                                      : a.tone === "danger"
                                        ? "border border-rose-200 text-rose-700 hover:bg-rose-50"
                                        : "border border-[var(--ni-rule)] hover:bg-[var(--ni-ink)]/[.04]"
                                  }`}
                                >
                                  {busy[n.id] === a.id && <span className="size-3 animate-spin rounded-full border-2 border-current/30 border-t-current" aria-hidden="true" />}
                                  {a.label}
                                </button>
                              ))}
                            </div>
                          )
                        )}
                        {errors[n.id] && (
                          <p role="alert" className="mt-1.5 text-xs text-rose-600">
                            {errors[n.id]}
                          </p>
                        )}
                      </div>
                      <div className="flex shrink-0 flex-col items-center gap-1 opacity-100 transition @[22rem]:opacity-0 @[22rem]:group-focus-within:opacity-100 @[22rem]:group-hover:opacity-100">
                        <button
                          type="button"
                          aria-label={n.read ? "Mark as unread" : "Mark as read"}
                          title={n.read ? "Mark as unread" : "Mark as read"}
                          onClick={() => onMarkRead?.([n.id], !n.read)}
                          className="grid size-7 place-items-center rounded-md hover:bg-[var(--ni-ink)]/[.06]"
                        >
                          {n.read ? <span className="size-2 rounded-full border-[1.5px] border-[var(--ni-accent)]" /> : <span className="size-2 rounded-full bg-[var(--ni-accent)]" />}
                        </button>
                        {onArchive && (
                          <button type="button" aria-label="Archive" title="Archive" onClick={() => onArchive([n.id])} className="grid size-7 place-items-center rounded-md opacity-60 hover:bg-[var(--ni-ink)]/[.06] hover:opacity-100">
                            <Svg d={P.archive} className="size-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </li>
        ))}
        {hasMore && (
          <li ref={sentinel} className="flex justify-center px-4 py-4">
            {loadingMore ? (
              <span className="inline-flex items-center gap-2 text-xs opacity-70">
                <span className="size-3.5 animate-spin rounded-full border-2 border-[var(--ni-ink)]/20 border-t-[var(--ni-accent)]" aria-hidden="true" />
                Loading older…
              </span>
            ) : (
              <button
                type="button"
                onClick={async () => {
                  setLoadingMore(true);
                  try {
                    await onLoadMore?.();
                  } finally {
                    setLoadingMore(false);
                  }
                }}
                className="text-xs font-medium text-[var(--ni-accent)] hover:underline"
              >
                Load older
              </button>
            )}
          </li>
        )}
      </ul>
    </div>
  );

  return (
    <div ref={wrap} style={style} className={`ni relative ${inline ? "h-full" : "inline-block"} ${className}`}>
      <style>{`
        @keyframes ni-ring { 0%,100% { transform: rotate(0) } 15% { transform: rotate(14deg) } 30% { transform: rotate(-12deg) } 45% { transform: rotate(9deg) } 60% { transform: rotate(-6deg) } 75% { transform: rotate(3deg) } }
        @keyframes ni-pop { from { opacity: 0; transform: translateY(-6px) scale(.98) } }
        @keyframes ni-badge { 0% { transform: scale(.4) } 70% { transform: scale(1.15) } }
        .ni-ring { animation: ni-ring .9s ease-in-out; transform-origin: 50% 10% }
        .ni:not(:has(> .ni-panel[role=region])) > .ni-panel { animation: ni-pop .18s ease-out; transform-origin: top right }
        .ni-badge { animation: ni-badge .3s ease-out }
        @media (prefers-reduced-motion: reduce) { .ni-ring, .ni-panel, .ni-badge { animation: none !important } }
      `}</style>
      {!inline && (
        <button
          ref={bell}
          type="button"
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls={`${uid}-panel`}
          aria-label={unread ? `${title}, ${unread} unread` : title}
          onClick={toggle}
          className={`relative grid size-10 place-items-center rounded-xl border border-[var(--ni-rule)] bg-white text-[var(--ni-ink)] transition hover:bg-[var(--ni-paper)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ni-accent)] ${open ? "bg-[var(--ni-paper)]" : ""}`}
        >
          <span className={ring ? "ni-ring" : ""}>
            <Svg d={P.bell} className="size-5" />
          </span>
          {unread > 0 && (
            <span key={unread} className="ni-badge absolute -top-1.5 -right-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-[var(--ni-accent)] px-1 text-[10.5px] font-semibold text-white ring-2 ring-white tabular-nums">
              {unread > 99 ? "99+" : unread}
            </span>
          )}
        </button>
      )}
      {open && panel}
      <p className="sr-only" aria-live="polite">
        {announce}
      </p>
    </div>
  );
}

export default NotificationInbox;
