"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Thumbnail } from "@/components/site/ComponentCard";
import { parseLog, type AgentLog } from "@/lib/agent-logs";
import type { ComponentEntry } from "@/lib/registry";

type Week = { week: number; items: ComponentEntry[] };

const pad = (n: number) => String(n).padStart(2, "0");
const fmtDate = (d: string) => new Date(d + "T12:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

/** Week tabs: the two components of the week side by side with that week's agent log. */
export function WeekBrowser({ weeks, logs }: { weeks: Week[]; logs: AgentLog[] }) {
  const latest = weeks[weeks.length - 1].week;
  const [week, setWeek] = useState(latest);
  const [copied, setCopied] = useState(false);
  const tabs = useRef<HTMLDivElement>(null);

  /* #week-7 deep links */
  useEffect(() => {
    const read = () => {
      const m = location.hash.match(/^#week-(\d+)$/);
      if (m && weeks.some((w) => w.week === +m[1])) setWeek(+m[1]);
    };
    const t = setTimeout(read, 0);
    window.addEventListener("hashchange", read);
    return () => {
      clearTimeout(t);
      window.removeEventListener("hashchange", read);
    };
  }, [weeks]);

  useEffect(() => {
    tabs.current?.querySelector<HTMLElement>(`[data-week="${week}"]`)?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [week]);

  const go = (w: number) => {
    setWeek(w);
    setCopied(false);
    history.replaceState(null, "", `#week-${w}`);
  };

  const current = weeks.find((w) => w.week === week)!;
  const log = logs.find((l) => l.week === week);
  const parsed = log ? parseLog(log.text) : null;
  const idx = weeks.findIndex((w) => w.week === week);

  return (
    <section aria-labelledby="weeks-heading" className="mx-auto max-w-6xl px-4 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id="weeks-heading" className="font-display text-4xl leading-none tracking-[0.04em] text-brand">
          Week by week
        </h2>
        <p className="text-sm text-muted">Two components and one agent log every week.</p>
      </div>

      {/* week tabs */}
      <div ref={tabs} role="tablist" aria-label="Choose a week" className="-mx-4 mt-5 flex gap-1.5 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
        {weeks.map((w) => (
          <button
            key={w.week}
            type="button"
            role="tab"
            id={`tab-week-${w.week}`}
            data-week={w.week}
            aria-selected={week === w.week}
            aria-controls="week-panel"
            tabIndex={week === w.week ? 0 : -1}
            onClick={() => go(w.week)}
            onKeyDown={(e) => {
              const i = weeks.findIndex((x) => x.week === w.week);
              const j = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? weeks.length - 1 : -2;
              if (j === -2 || !weeks[j]) return;
              e.preventDefault();
              go(weeks[j].week);
              requestAnimationFrame(() => tabs.current?.querySelector<HTMLElement>(`[data-week="${weeks[j].week}"]`)?.focus());
            }}
            className={`relative flex h-10 shrink-0 items-center gap-1.5 rounded-xl px-3.5 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
              week === w.week ? "bg-brand text-white shadow-sm" : "border border-border bg-white text-muted hover:border-brand/30 hover:text-foreground"
            }`}
          >
            <span className="font-mono text-[11px] opacity-70">W</span>
            {pad(w.week)}
            {w.week === latest && <span className={`rounded-full px-1.5 py-px text-[10px] font-semibold ${week === w.week ? "bg-white/20" : "bg-brand-soft text-brand"}`}>New</span>}
          </button>
        ))}
      </div>

      {/* panel */}
      <div id="week-panel" role="tabpanel" aria-labelledby={`tab-week-${week}`} className="mt-4 grid gap-4 lg:grid-cols-[1fr_1fr_1.15fr]">
        {current.items.map((c) => (
          <Link
            key={c.slug}
            href={`/components/${c.slug}/`}
            className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-[#cbbfe3] hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
          >
            <div className="relative aspect-[16/9] overflow-hidden bg-[#f6f2fd]">
              <Thumbnail slug={c.slug} />
            </div>
            <div className="flex flex-1 flex-col gap-1.5 p-4">
              <p className="font-mono text-[11px] font-semibold tracking-wide text-brand/70 uppercase">
                Component {pad(c.number)} · {c.category}
              </p>
              <h3 className="text-base font-semibold text-foreground group-hover:text-brand">{c.name}</h3>
              <p className="line-clamp-3 text-sm leading-relaxed text-muted">{c.summary}</p>
              <span className="mt-auto pt-1 text-sm font-medium text-brand">
                Open <span aria-hidden className="inline-block transition group-hover:translate-x-1">→</span>
              </span>
            </div>
          </Link>
        ))}

        <article aria-labelledby="log-title" className="flex flex-col rounded-2xl border border-border bg-[#fbf8f1] p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="font-mono text-[11px] font-semibold tracking-[0.18em] text-brand/70 uppercase">Agent log · Week {pad(week)}</p>
            {log && (
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(log.text);
                    setCopied(true);
                  } catch {
                    setCopied(false);
                  }
                }}
                className="rounded-lg border border-border bg-white px-2.5 py-1 text-xs font-medium text-muted transition hover:text-foreground"
              >
                {copied ? "Copied ✓" : "Copy"}
              </button>
            )}
          </div>
          {parsed ? (
            <>
              <h3 id="log-title" className="mt-2 text-[15px] leading-snug font-semibold text-foreground">
                {parsed.task}
              </h3>
              {parsed.result && (
                <div className="mt-3 rounded-xl border-l-2 border-brand bg-white px-3.5 py-2.5 text-sm leading-relaxed text-foreground/85">
                  <span className="font-semibold text-brand">Result: </span>
                  {parsed.result}
                </div>
              )}
              {parsed.workflow && (
                <details className="group/d mt-3 text-sm">
                  <summary className="flex cursor-pointer list-none items-center gap-1.5 font-medium text-brand marker:hidden">
                    <svg viewBox="0 0 24 24" className="size-4 transition group-open/d:rotate-90" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <path d="M9 6l6 6-6 6" />
                    </svg>
                    How it was done
                  </summary>
                  <p className="mt-2 text-[13px] leading-relaxed whitespace-pre-line text-muted">{parsed.workflow}</p>
                </details>
              )}
              <p className="mt-auto pt-3 text-xs text-muted">Agent: {parsed.agent || "Claude (Cowork)"}</p>
            </>
          ) : (
            <p id="log-title" className="mt-3 text-sm text-muted">
              No log for this week yet.
            </p>
          )}
        </article>
      </div>

      <div className="mt-3 flex items-center justify-between text-sm">
        <button type="button" disabled={idx <= 0} onClick={() => go(weeks[idx - 1].week)} className="rounded-lg px-2 py-1 font-medium text-muted hover:text-brand disabled:invisible">
          ← Week {idx > 0 ? pad(weeks[idx - 1].week) : ""}
        </button>
        <p className="text-xs text-muted">Added {fmtDate(current.items[0].addedOn)}</p>
        <button type="button" disabled={idx >= weeks.length - 1} onClick={() => go(weeks[idx + 1].week)} className="rounded-lg px-2 py-1 font-medium text-muted hover:text-brand disabled:invisible">
          Week {idx < weeks.length - 1 ? pad(weeks[idx + 1].week) : ""} →
        </button>
      </div>
    </section>
  );
}
