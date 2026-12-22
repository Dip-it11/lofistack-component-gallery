"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type FormEvent, type PointerEvent as ReactPointerEvent } from "react";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

export type FooterLink = { label: string; href: string; badge?: string; external?: boolean };
export type FooterColumn = { title: string; links: FooterLink[] };

export type WordmarkFooterProps = {
  columns: FooterColumn[];
  /** The giant wordmark (and the brand name for screen readers). */
  brand?: string;
  /** One line under the newsletter heading or beside the brand. */
  tagline?: string;
  /** Newsletter signup. Pass false to hide it. Throw from onSubscribe to show the error message. */
  newsletter?:
    | {
        title?: string;
        description?: string;
        placeholder?: string;
        onSubscribe?: (email: string) => Promise<void> | void;
      }
    | false;
  /** Show your studio's live local time and whether you're open. */
  location?: { city: string; timezone: string; hours?: [number, number]; days?: number[] };
  socials?: { label: string; href: string }[];
  legal?: { label: string; href: string }[];
  copyright?: string;
  /** "ink" (dark) or "paper" (light). */
  variant?: "ink" | "paper";
  backToTop?: boolean;
  className?: string;
};

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const MONO = 'ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace';
const DISPLAY = 'var(--font-display), "Bebas Neue", Impact, "Arial Narrow", sans-serif';
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const GRAIN =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .5 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")";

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

function localStatus(loc: NonNullable<WordmarkFooterProps["location"]>, now: number) {
  try {
    const parts = new Intl.DateTimeFormat("en-GB", { timeZone: loc.timezone, hour: "2-digit", minute: "2-digit", weekday: "short", hour12: false }).formatToParts(now);
    const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
    const hour = Number(get("hour"));
    const minute = get("minute");
    const dayIdx = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
    const [open, close] = loc.hours ?? [9, 18];
    const days = loc.days ?? [1, 2, 3, 4, 5];
    const isOpen = days.includes(dayIdx) && hour >= open && hour < close;
    const time = new Intl.DateTimeFormat(undefined, { timeZone: loc.timezone, hour: "numeric", minute: "2-digit" }).format(now);
    return { time, isOpen, hhmm: `${String(hour).padStart(2, "0")}:${minute}` };
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

/** A site footer with a giant brand wordmark revealed by a cursor spotlight, collapsible link columns, a newsletter signup and a live local-time badge. */
export function WordmarkFooter({
  columns,
  brand = "LOFISTACK",
  tagline,
  newsletter = {},
  location,
  socials = [],
  legal = [],
  copyright,
  variant = "ink",
  backToTop = true,
  className = "",
}: WordmarkFooterProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const reduced = usePrefersReducedMotion();
  const ink = variant === "ink";
  const markRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const [fit, setFit] = useState<number | null>(null);

  // Fit the wordmark edge to edge for any brand / font: measure at a 100px reference size, then scale.
  useEffect(() => {
    const box = markRef.current;
    const text = textRef.current;
    if (!box || !text) return;
    const measure = () => {
      const cs = getComputedStyle(box);
      const avail = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const prev = text.style.fontSize;
      text.style.fontSize = "100px";
      const w = text.offsetWidth; // layout px, unaffected by any parent transform/scale
      text.style.fontSize = prev;
      if (w > 0 && avail > 0) setFit(Math.floor((avail / w) * 100 * 100) / 100);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(box);
    // Re-fit once the display font has actually loaded (fonts.ready can resolve before it starts).
    const fonts = typeof document !== "undefined" ? document.fonts : undefined;
    fonts?.ready.then(measure).catch(() => {});
    fonts?.addEventListener("loadingdone", measure);
    return () => {
      ro.disconnect();
      fonts?.removeEventListener("loadingdone", measure);
    };
  }, [brand]);
  const hovering = useRef(false);

  const [openCol, setOpenCol] = useState<number | null>(null);
  const [email, setEmail] = useState("");
  const [state, setState] = useState<{ kind: "idle" | "invalid" | "sending" | "done" | "error"; message?: string }>({ kind: "idle" });
  const [now, setNow] = useState<number | null>(null);
  const [year, setYear] = useState<number | null>(null);

  /* Live clock (client only, so server and client HTML match). */
  useEffect(() => {
    const tick = () => {
      setNow(Date.now());
      setYear(new Date().getFullYear());
    };
    const first = setTimeout(tick, 0);
    const iv = setInterval(tick, 20000);
    return () => {
      clearTimeout(first);
      clearInterval(iv);
    };
  }, []);

  /* Spotlight: follows the pointer; drifts on its own when nobody is hovering. */
  const setSpot = (x: number, y: number) => {
    const el = markRef.current;
    if (!el) return;
    el.style.setProperty("--mx", `${x}px`);
    el.style.setProperty("--my", `${y}px`);
  };
  useEffect(() => {
    const el = markRef.current;
    if (!el || reduced) return;
    let raf = 0;
    const t0 = performance.now();
    const step = (t: number) => {
      if (!hovering.current) {
        const r = el.getBoundingClientRect();
        const s = (t - t0) / 1000;
        setSpot(r.width * (0.5 + 0.42 * Math.sin(s * 0.45)), r.height * (0.5 + 0.25 * Math.sin(s * 0.9 + 1)));
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [reduced]);

  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (reduced) return;
    hovering.current = true;
    const r = e.currentTarget.getBoundingClientRect();
    setSpot(e.clientX - r.left, e.clientY - r.top);
  };

  /* Newsletter */
  const subscribe = async (e: FormEvent) => {
    e.preventDefault();
    if (!newsletter) return;
    const value = email.trim();
    if (!EMAIL.test(value)) {
      setState({ kind: "invalid", message: "Enter a valid email address, like name@company.com." });
      return;
    }
    setState({ kind: "sending" });
    try {
      await newsletter.onSubscribe?.(value);
      setState({ kind: "done" });
      setEmail("");
    } catch (err) {
      setState({ kind: "error", message: err instanceof Error && err.message ? err.message : "We couldn't subscribe you. Please try again." });
    }
  };

  const toTop = () => window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
  const status = location && now !== null ? localStatus(location, now) : null;
  const chars = Math.max(4, brand.length);
  const style = {
    "--wf-bg": ink ? "#120720" : "#fbf8f1",
    "--wf-ink": ink ? "#f5efe2" : "#1d1430",
    "--wf-rule": ink ? "rgba(245,239,226,.12)" : "rgba(29,20,48,.12)",
    "--wf-accent": ink ? "#ffb347" : "#351367",
    "--mx": "50%",
    "--my": "50%",
  } as CSSProperties;

  return (
    <footer style={style} aria-label={`${brand} footer`} className={`wf @container relative isolate overflow-hidden rounded-[1.75rem] bg-[var(--wf-bg)] text-[var(--wf-ink)] ${className}`}>
      <span aria-hidden="true" className={`pointer-events-none absolute inset-0 -z-10 ${ink ? "opacity-[.06]" : "opacity-[.05] mix-blend-multiply invert"}`} style={{ backgroundImage: GRAIN }} />
      {ink && <span aria-hidden="true" className="pointer-events-none absolute -bottom-1/3 left-1/2 -z-10 h-[30rem] w-[min(60rem,100%)] -translate-x-1/2 rounded-full bg-[#351367] opacity-50 blur-3xl" />}

      {/* ---------- top: newsletter + tagline ---------- */}
      {(newsletter || tagline) && (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-6 border-b border-[var(--wf-rule)] px-6 py-9 @3xl:grid-cols-[1fr_minmax(0,26rem)] @3xl:items-end @3xl:px-10">
          <div>
            <h2 className="max-w-[18ch] text-3xl leading-[1.05] font-semibold tracking-[-0.03em] text-balance @xl:text-4xl">{newsletter && newsletter.title ? newsletter.title : "Notes from the studio, once a month."}</h2>
            {(tagline || (newsletter && newsletter.description)) && <p className="mt-3 max-w-[48ch] text-[15px] leading-relaxed opacity-65">{(newsletter && newsletter.description) || tagline}</p>}
          </div>
          {newsletter && (
            <form onSubmit={subscribe} noValidate className="w-full">
              <label htmlFor={`${uid}-email`} className="sr-only">
                Email address
              </label>
              <div className={`flex items-center gap-1.5 rounded-2xl border p-1.5 transition focus-within:ring-4 ${state.kind === "invalid" || state.kind === "error" ? "border-rose-400 focus-within:ring-rose-400/20" : "border-[var(--wf-rule)] focus-within:border-[var(--wf-accent)] focus-within:ring-[var(--wf-accent)]/15"} ${ink ? "bg-white/[.04]" : "bg-white"}`}>
                <input
                  id={`${uid}-email`}
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (state.kind !== "idle" && state.kind !== "sending") setState({ kind: "idle" });
                  }}
                  placeholder={newsletter.placeholder ?? "you@company.com"}
                  autoComplete="email"
                  disabled={state.kind === "sending"}
                  aria-invalid={state.kind === "invalid" || undefined}
                  aria-describedby={`${uid}-msg`}
                  className="h-10 min-w-0 flex-1 bg-transparent px-2.5 text-[15px] text-[var(--wf-ink)] outline-none placeholder:text-[var(--wf-ink)]/40"
                />
                <button
                  type="submit"
                  disabled={state.kind === "sending"}
                  aria-busy={state.kind === "sending" || undefined}
                  className={`inline-flex h-10 shrink-0 items-center gap-2 rounded-xl px-4 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--wf-accent)] active:scale-[.97] disabled:cursor-progress ${
                    ink ? "bg-[var(--wf-ink)] text-[#120720] hover:bg-white" : "bg-[#351367] text-white hover:brightness-125"
                  }`}
                >
                  {state.kind === "sending" && <span aria-hidden="true" className="size-3.5 animate-spin rounded-full border-2 border-current/30 border-t-current motion-reduce:animate-none" />}
                  {state.kind === "sending" ? "Subscribing…" : state.kind === "done" ? "Subscribed ✓" : "Subscribe"}
                </button>
              </div>
              <p id={`${uid}-msg`} role="status" aria-live="polite" className={`mt-2 min-h-5 px-1 text-xs ${state.kind === "invalid" || state.kind === "error" ? "font-medium text-rose-400" : state.kind === "done" ? "text-emerald-400" : "opacity-50"}`}>
                {state.kind === "invalid" || state.kind === "error"
                  ? state.message
                  : state.kind === "done"
                    ? "You're in — check your inbox to confirm."
                    : "No spam. Unsubscribe with one click."}
              </p>
            </form>
          )}
        </div>
      )}

      {/* ---------- link columns ---------- */}
      <nav aria-label="Footer" className="grid grid-cols-[minmax(0,1fr)] gap-x-8 px-6 py-6 @md:grid-cols-2 @md:gap-y-8 @md:py-9 @3xl:px-10 @4xl:grid-cols-[repeat(auto-fit,minmax(9rem,1fr))]">
        {columns.map((col, i) => {
          const open = openCol === i;
          const listId = `${uid}-col-${i}`;
          return (
            <div key={col.title} className="border-b border-[var(--wf-rule)] @md:border-0">
              <h3 className="hidden text-[11px] font-semibold tracking-[0.22em] uppercase opacity-55 @md:block" style={{ fontFamily: MONO }}>
                {col.title}
              </h3>
              <h3 className="@md:hidden">
                <button
                  type="button"
                  aria-expanded={open}
                  aria-controls={listId}
                  onClick={() => setOpenCol(open ? null : i)}
                  className="flex w-full items-center justify-between py-4 text-left text-[11px] font-semibold tracking-[0.22em] uppercase focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--wf-accent)]"
                  style={{ fontFamily: MONO }}
                >
                  {col.title}
                  <span aria-hidden="true" className={`text-base transition-transform duration-200 ${open ? "rotate-45" : ""}`}>
                    +
                  </span>
                </button>
              </h3>
              <ul id={listId} className={`${open ? "grid" : "hidden"} gap-2.5 pb-5 @md:mt-4 @md:grid @md:pb-0`}>
                {col.links.map((l) => (
                  <li key={l.label}>
                    <a
                      href={l.href}
                      {...(l.external ? { target: "_blank", rel: "noreferrer" } : {})}
                      className="group inline-flex items-center gap-2 text-[15px] opacity-80 transition hover:opacity-100 focus-visible:rounded focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--wf-accent)]"
                    >
                      <span className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_1px] bg-left-bottom bg-no-repeat pb-px transition-[background-size] duration-300 group-hover:bg-[length:100%_1px]">{l.label}</span>
                      {l.external && <span aria-hidden="true" className="text-xs opacity-60">↗</span>}
                      {l.external && <span className="sr-only">(opens in a new tab)</span>}
                      {l.badge && <span className="rounded-full bg-[var(--wf-accent)]/15 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-[var(--wf-accent)]">{l.badge}</span>}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </nav>

      {/* ---------- wordmark ---------- */}
      <div
        ref={markRef}
        aria-hidden="true"
        onPointerMove={onMove}
        onPointerLeave={() => (hovering.current = false)}
        className="relative select-none px-4 pt-2 @3xl:px-8"
        style={{ fontFamily: DISPLAY }}
      >
        <div className="relative leading-[.78] whitespace-nowrap" style={{ fontSize: fit ? `${fit}px` : `calc((100cqi - 2rem) / ${chars * 0.43})` }}>
          <span ref={textRef} className="inline-block tracking-[-0.01em]" style={{ color: ink ? "rgba(245,239,226,.05)" : "rgba(29,20,48,.05)", WebkitTextStroke: ink ? "1px rgba(245,239,226,.14)" : "1px rgba(29,20,48,.14)" }}>
            {brand}
          </span>
          <span
            className="absolute inset-0 block bg-clip-text tracking-[-0.01em] text-transparent"
            style={{
              backgroundImage: ink ? "linear-gradient(100deg, #ffb347 0%, #f08a7e 35%, #c9a7ff 70%, #f5efe2 100%)" : "linear-gradient(100deg, #351367 0%, #7c3aed 45%, #f08a7e 100%)",
              WebkitBackgroundClip: "text",
              maskImage: reduced ? "none" : "radial-gradient(circle 16rem at var(--mx) var(--my), #000 0%, rgba(0,0,0,.55) 45%, transparent 75%)",
              WebkitMaskImage: reduced ? "none" : "radial-gradient(circle 16rem at var(--mx) var(--my), #000 0%, rgba(0,0,0,.55) 45%, transparent 75%)",
              opacity: reduced ? 0.6 : 1,
            }}
          >
            {brand}
          </span>
        </div>
      </div>

      {/* ---------- bottom bar ---------- */}
      <div className="flex flex-col gap-4 border-t border-[var(--wf-rule)] px-6 py-5 text-xs @3xl:flex-row @3xl:items-center @3xl:px-10">
        <p className="opacity-55">
          © {year ?? ""} {copyright ?? brand}
          <span className="sr-only"> — {brand}</span>
        </p>
        {legal.length > 0 && (
          <ul className="flex flex-wrap gap-x-4 gap-y-1">
            {legal.map((l) => (
              <li key={l.label}>
                <a href={l.href} className="opacity-55 transition hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-[var(--wf-accent)]">
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        )}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3 @3xl:ml-auto">
          {location && (
            <p className="flex items-center gap-2" style={{ fontFamily: MONO }}>
              <span className="relative flex size-2">
                {status?.isOpen && !reduced && <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60" />}
                <span className={`relative inline-flex size-2 rounded-full ${status ? (status.isOpen ? "bg-emerald-400" : "bg-[var(--wf-ink)]/30") : "bg-[var(--wf-ink)]/20"}`} />
              </span>
              <span className="opacity-75">
                {location.city} · <span className="tabular-nums">{status ? status.time : "--:--"}</span> · {status ? (status.isOpen ? "Studio open" : "Studio closed") : "…"}
              </span>
            </p>
          )}
          {socials.length > 0 && (
            <ul className="flex gap-3">
              {socials.map((s) => (
                <li key={s.label}>
                  <a href={s.href} target="_blank" rel="noreferrer" className="opacity-60 transition hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-[var(--wf-accent)]">
                    {s.label} <span aria-hidden="true">↗</span>
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </li>
              ))}
            </ul>
          )}
          {backToTop && (
            <button
              type="button"
              onClick={toTop}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--wf-rule)] px-3.5 font-semibold transition hover:border-[var(--wf-ink)]/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--wf-accent)]"
            >
              Back to top <span aria-hidden="true">↑</span>
            </button>
          )}
        </div>
      </div>
    </footer>
  );
}

export default WordmarkFooter;
