"use client";

import { useId, useState, type CSSProperties, type ReactNode } from "react";

/* ================================================================== */
/* Types                                                              */
/* ================================================================== */

export type Testimonial = {
  id: string;
  quote: string;
  author: string;
  role?: string;
  company?: string;
  /** Image URL or initials. */
  avatar?: string;
  /** 1–5 */
  rating?: number;
  /** Where it came from, e.g. "Google", "Trustpilot", "Email". */
  source?: string;
  /** Link to the original review. */
  sourceUrl?: string;
  /** "YYYY-MM-DD" */
  date?: string;
  tags?: string[];
  verified?: boolean;
  /** A phrase inside the quote to emphasise. */
  highlight?: string;
};

export type TestimonialWallProps = {
  testimonials: Testimonial[];
  eyebrow?: string;
  title?: string;
  description?: string;
  /** Cards shown before "Show more" (default 9). */
  pageSize?: number;
  /** Show the rating summary + filters (default true). */
  summary?: boolean;
  variant?: "paper" | "ink";
  locale?: string;
  className?: string;
};

/* ================================================================== */
/* Helpers                                                            */
/* ================================================================== */

const MONO = 'ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace';
const SERIF = 'ui-serif, "Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif';
const CLAMP = 260;

function Stars({ value, size = "size-3.5" }: { value: number; size?: string }) {
  const id = useId();
  return (
    <span className="inline-flex gap-0.5" role="img" aria-label={`Rated ${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <svg key={i} viewBox="0 0 20 20" className={size} aria-hidden="true">
          <defs>
            <linearGradient id={`${id}-h${i}`}>
              <stop offset="50%" stopColor="currentColor" />
              <stop offset="50%" stopColor="currentColor" stopOpacity=".2" />
            </linearGradient>
          </defs>
          <path
            d="M10 1.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L10 14.9l-5.2 2.8 1-5.9L1.5 7.7l5.9-.8z"
            fill={value >= i ? "currentColor" : value >= i - 0.5 ? `url(#${id}-h${i})` : "currentColor"}
            fillOpacity={value >= i - 0.5 ? 1 : 0.2}
          />
        </svg>
      ))}
    </span>
  );
}

function Quote({ text, highlight, q }: { text: string; highlight?: string; q: string }) {
  const marks: [number, number, "hl" | "q"][] = [];
  if (highlight) {
    const i = text.toLowerCase().indexOf(highlight.toLowerCase());
    if (i >= 0) marks.push([i, i + highlight.length, "hl"]);
  }
  if (q) {
    let from = 0;
    const lower = text.toLowerCase();
    for (let i = lower.indexOf(q, from); i >= 0; i = lower.indexOf(q, from)) {
      marks.push([i, i + q.length, "q"]);
      from = i + q.length;
    }
  }
  if (!marks.length) return <>{text}</>;
  marks.sort((a, b) => a[0] - b[0]);
  const out: ReactNode[] = [];
  let at = 0;
  marks.forEach(([s, e, k], n) => {
    if (s < at) return;
    out.push(text.slice(at, s));
    out.push(
      k === "hl" ? (
        <strong key={n} className="font-semibold text-[var(--tw-strong)]">
          {text.slice(s, e)}
        </strong>
      ) : (
        <mark key={n} className="rounded-sm bg-amber-200/70 text-inherit">
          {text.slice(s, e)}
        </mark>
      ),
    );
    at = e;
  });
  out.push(text.slice(at));
  return <>{out}</>;
}

/* ================================================================== */
/* Component                                                          */
/* ================================================================== */

export function TestimonialWall({
  testimonials,
  eyebrow = "Testimonials",
  title = "What our customers say",
  description,
  pageSize = 9,
  summary = true,
  variant = "paper",
  locale = "en-US",
  className = "",
}: TestimonialWallProps) {
  const uid = useId();
  const [tag, setTag] = useState<string | null>(null);
  const [stars, setStars] = useState<number | null>(null);
  const [sort, setSort] = useState<"recent" | "top">("recent");
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(pageSize);
  const [open, setOpen] = useState<string[]>([]);
  const ink = variant === "ink";

  const rated = testimonials.filter((t) => t.rating);
  const avg = rated.length ? rated.reduce((s, t) => s + t.rating!, 0) / rated.length : 0;
  const dist = [5, 4, 3, 2, 1].map((n) => ({ n, count: rated.filter((t) => Math.round(t.rating!) === n).length }));
  const tags = [...new Map(testimonials.flatMap((t) => t.tags ?? []).map((t) => [t.toLowerCase(), t])).values()];
  const q = query.trim().toLowerCase();

  const list = testimonials
    .filter((t) => (!tag || t.tags?.some((x) => x.toLowerCase() === tag.toLowerCase())) && (!stars || Math.round(t.rating ?? 0) === stars))
    .filter((t) => !q || [t.quote, t.author, t.company, t.role].some((x) => x?.toLowerCase().includes(q)))
    .sort((a, b) => (sort === "top" ? (b.rating ?? 0) - (a.rating ?? 0) || (b.date ?? "").localeCompare(a.date ?? "") : (b.date ?? "").localeCompare(a.date ?? "")));
  const visible = list.slice(0, shown);
  const filtered = !!tag || !!stars || !!q;

  const fmtDate = (d: string) => new Date(d + "T12:00:00").toLocaleDateString(locale, { month: "short", year: "numeric" });
  const reset = () => {
    setTag(null);
    setStars(null);
    setQuery("");
    setShown(pageSize);
  };

  const style = {
    "--tw-ink": ink ? "#f5efe2" : "#1d1430",
    "--tw-bg": ink ? "#140a24" : "#fbf8f1",
    "--tw-card": ink ? "rgba(255,255,255,.04)" : "#ffffff",
    "--tw-rule": ink ? "rgba(245,239,226,.12)" : "rgba(29,20,48,.1)",
    "--tw-accent": ink ? "#c9a7ff" : "#351367",
    "--tw-strong": ink ? "#ffffff" : "#1d1430",
    "--tw-star": "#f59e0b",
  } as CSSProperties;

  return (
    <section style={style} aria-labelledby={`${uid}-t`} className={`tw @container rounded-[1.75rem] bg-[var(--tw-bg)] px-5 py-8 text-[var(--tw-ink)] @3xl:px-9 @3xl:py-11 ${className}`}>
      <style>{`
        @keyframes tw-in { from { opacity: 0; transform: translateY(10px) } }
        .tw-in { animation: tw-in .35s ease-out both }
        @media (prefers-reduced-motion: reduce) { .tw-in { animation: none } }
      `}</style>

      {/* header + summary */}
      <div className="grid gap-6 @4xl:grid-cols-[1fr_20rem] @4xl:items-end">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.2em] uppercase opacity-70" style={{ fontFamily: MONO }}>
            {eyebrow}
          </p>
          <h2 id={`${uid}-t`} className="mt-2 max-w-[20ch] text-3xl leading-[1.05] font-semibold tracking-[-0.03em] text-balance @3xl:text-[2.6rem]">
            {title}
          </h2>
          {description && <p className="mt-3 max-w-[52ch] text-[15px] leading-relaxed opacity-65">{description}</p>}
        </div>
        {summary && rated.length > 0 && (
          <div className="rounded-2xl border border-[var(--tw-rule)] bg-[var(--tw-card)] p-4">
            <div className="flex items-center gap-3">
              <p className="text-4xl font-light tracking-[-0.04em] tabular-nums">{avg.toFixed(1)}</p>
              <div>
                <span className="text-[var(--tw-star)]">
                  <Stars value={Math.round(avg * 2) / 2} size="size-4" />
                </span>
                <p className="text-xs opacity-70">
                  from {rated.length} review{rated.length === 1 ? "" : "s"}
                </p>
              </div>
            </div>
            <ul className="mt-3 space-y-1">
              {dist.map(({ n, count }) => (
                <li key={n}>
                  <button
                    type="button"
                    aria-pressed={stars === n}
                    disabled={!count}
                    onClick={() => {
                      setStars(stars === n ? null : n);
                      setShown(pageSize);
                    }}
                    className={`flex w-full items-center gap-2 rounded-md px-1 py-0.5 text-xs transition disabled:opacity-35 ${stars === n ? "bg-[var(--tw-accent)]/15" : "hover:bg-[var(--tw-ink)]/[.05]"}`}
                  >
                    <span className="w-5 tabular-nums">{n}★</span>
                    <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--tw-ink)]/10">
                      <span className="block h-full rounded-full bg-[var(--tw-star)]" style={{ width: `${rated.length ? (count / rated.length) * 100 : 0}%` }} />
                    </span>
                    <span className="w-6 text-right tabular-nums opacity-70">{count}</span>
                    <span className="sr-only">{stars === n ? "(filtering)" : `Show ${n}-star reviews`}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* filters */}
      {summary && (
        <div className="mt-7 flex flex-wrap items-center gap-2">
          <div role="group" aria-label="Filter by topic" className="flex flex-wrap gap-1.5">
            <button
              type="button"
              aria-pressed={!tag}
              onClick={() => {
                setTag(null);
                setShown(pageSize);
              }}
              className={`h-8 rounded-full px-3 text-[13px] font-medium transition ${!tag ? "bg-[var(--tw-ink)] text-[var(--tw-bg)]" : "border border-[var(--tw-rule)] hover:border-[var(--tw-ink)]/40"}`}
            >
              All
            </button>
            {tags.map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={tag === t}
                onClick={() => {
                  setTag(tag === t ? null : t);
                  setShown(pageSize);
                }}
                className={`h-8 rounded-full px-3 text-[13px] font-medium transition ${tag === t ? "bg-[var(--tw-ink)] text-[var(--tw-bg)]" : "border border-[var(--tw-rule)] hover:border-[var(--tw-ink)]/40"}`}
              >
                {t}
              </button>
            ))}
          </div>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <label className="relative flex h-8 items-center">
              <span className="sr-only">Search reviews</span>
              <svg viewBox="0 0 24 24" className="pointer-events-none absolute left-2.5 size-3.5 opacity-70" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3" />
              </svg>
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setShown(pageSize);
                }}
                placeholder="Search reviews"
                className="h-8 w-44 rounded-full border border-[var(--tw-rule)] bg-transparent pr-3 pl-8 text-[13px] outline-none placeholder:text-[var(--tw-ink)]/40 focus:border-[var(--tw-accent)]"
              />
            </label>
            <label className="flex items-center gap-1.5 text-xs">
              <span className="opacity-70">Sort</span>
              <select value={sort} onChange={(e) => setSort(e.target.value as "recent" | "top")} className="h-8 rounded-full border border-[var(--tw-rule)] bg-transparent px-2.5 text-[13px] [&>option]:text-black">
                <option value="recent">Most recent</option>
                <option value="top">Highest rated</option>
              </select>
            </label>
          </div>
        </div>
      )}
      <p className="mt-3 text-xs opacity-70" aria-live="polite">
        {filtered ? `${list.length} matching review${list.length === 1 ? "" : "s"}` : ""}
        {filtered && (
          <button type="button" onClick={reset} className="ml-2 underline underline-offset-2">
            Clear filters
          </button>
        )}
      </p>

      {/* wall */}
      {visible.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-dashed border-[var(--tw-rule)] px-6 py-12 text-center text-sm opacity-60">No reviews match — try another filter.</p>
      ) : (
        <ul className="mt-4 columns-1 gap-4 @2xl:columns-2 @5xl:columns-3">
          {visible.map((t, i) => {
            const long = t.quote.length > CLAMP;
            const expanded = open.includes(t.id);
            const isImg = !!t.avatar && /^(https?:|\/|data:)/.test(t.avatar);
            return (
              <li key={t.id} className="tw-in mb-4 break-inside-avoid" style={{ animationDelay: `${Math.min(i % pageSize, 8) * 45}ms` }}>
                <figure className="relative rounded-2xl border border-[var(--tw-rule)] bg-[var(--tw-card)] p-5 shadow-[0_1px_0_rgba(29,20,48,.03)]">
                  <span aria-hidden="true" className="absolute top-3 right-4 text-5xl leading-none text-[var(--tw-accent)] opacity-15" style={{ fontFamily: SERIF }}>
                    &rdquo;
                  </span>
                  {t.rating && (
                    <span className="text-[var(--tw-star)]">
                      <Stars value={t.rating} />
                    </span>
                  )}
                  <blockquote className={`mt-2.5 text-[15px] leading-relaxed ${i === 0 && !filtered ? "@2xl:text-[17px]" : ""}`} style={{ fontFamily: SERIF }} cite={t.sourceUrl}>
                    <p className={long && !expanded ? "line-clamp-6" : ""}>
                      <Quote text={t.quote} highlight={t.highlight} q={q} />
                    </p>
                  </blockquote>
                  {long && (
                    <button
                      type="button"
                      aria-expanded={expanded}
                      onClick={() => setOpen((o) => (expanded ? o.filter((x) => x !== t.id) : [...o, t.id]))}
                      className="mt-1.5 text-xs font-semibold text-[var(--tw-accent)] hover:underline"
                    >
                      {expanded ? "Show less" : "Read more"}
                    </button>
                  )}
                  <figcaption className="mt-4 flex items-center gap-3 border-t border-[var(--tw-rule)] pt-3.5">
                    {isImg ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={t.avatar} alt="" className="size-9 rounded-full object-cover" />
                    ) : (
                      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[var(--tw-accent)]/12 text-[11px] font-semibold text-[var(--tw-accent)]">
                        {t.avatar ??
                          t.author
                            .split(" ")
                            .map((w) => w[0])
                            .slice(0, 2)
                            .join("")}
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-1 truncate text-sm font-semibold">
                        {t.author}
                        {t.verified && (
                          <svg viewBox="0 0 24 24" className="size-3.5 shrink-0 text-[var(--tw-accent)]" fill="currentColor" role="img" aria-label="Verified customer">
                            <path d="M12 2l2.4 2.1 3.2-.3.9 3.1 2.8 1.6-1.1 3 1.1 3-2.8 1.6-.9 3.1-3.2-.3L12 22l-2.4-2.1-3.2.3-.9-3.1-2.8-1.6 1.1-3-1.1-3 2.8-1.6.9-3.1 3.2.3z" />
                            <path d="M8 12.2l2.6 2.6L16 9.4" fill="none" stroke="var(--tw-bg)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        )}
                      </p>
                      {(t.role || t.company) && <p className="truncate text-xs opacity-70">{[t.role, t.company].filter(Boolean).join(" · ")}</p>}
                    </div>
                    {(t.source || t.date) && (
                      <p className="shrink-0 text-right text-[10.5px] leading-tight opacity-70" style={{ fontFamily: MONO }}>
                        {t.source &&
                          (t.sourceUrl ? (
                            <a href={t.sourceUrl} target="_blank" rel="noreferrer" className="underline-offset-2 hover:underline">
                              {t.source} ↗
                            </a>
                          ) : (
                            t.source
                          ))}
                        {t.source && t.date && <br />}
                        {t.date && <time dateTime={t.date}>{fmtDate(t.date)}</time>}
                      </p>
                    )}
                  </figcaption>
                </figure>
              </li>
            );
          })}
        </ul>
      )}

      {list.length > shown && (
        <div className="mt-2 flex justify-center">
          <button
            type="button"
            onClick={() => setShown((s) => s + pageSize)}
            className="h-10 rounded-full border border-[var(--tw-rule)] px-5 text-sm font-medium transition hover:border-[var(--tw-ink)]/40"
          >
            Show more <span className="opacity-70 tabular-nums">({list.length - shown})</span>
          </button>
        </div>
      )}
    </section>
  );
}

export default TestimonialWall;
