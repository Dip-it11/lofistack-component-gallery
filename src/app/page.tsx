import Link from "next/link";
import { CatRevealHero } from "@/components/cat-reveal-hero";
import { WeekBrowser } from "@/components/site/WeekBrowser";
import { AGENT_LOGS } from "@/lib/agent-logs";
import { byWeek, COMPONENTS } from "@/lib/registry";

const pad = (n: number) => String(n).padStart(2, "0");

export default function Home() {
  const weeks = byWeek();
  return (
    <>
      <CatRevealHero
        companyName="Lofistack"
        eyebrow="Lofistack Component Gallery · 90 Day Build Challenge"
        tagline="Reusable, accessible React components — two new ones every week, each with its prompt and the agent log behind it."
        trigger="mount"
        headingLevel="h1"
        minHeight="min(46svh, 420px)"
      />

      {/* at a glance */}
      <div className="mx-auto -mt-6 mb-10 max-w-6xl px-4 sm:px-6">
        <dl className="relative grid grid-cols-3 divide-x divide-border overflow-hidden rounded-2xl border border-border bg-white shadow-sm">
          {[
            [COMPONENTS.length, "components"],
            [weeks.length, "weeks"],
            [AGENT_LOGS.length, "agent logs"],
          ].map(([n, label]) => (
            <div key={label} className="flex flex-col px-4 py-4 text-center sm:py-5">
              <dt className="text-xs text-muted sm:text-sm">{label}</dt>
              <dd className="order-first font-display text-3xl leading-none text-brand sm:text-4xl">{n}</dd>
            </div>
          ))}
        </dl>
      </div>

      <WeekBrowser weeks={weeks} logs={AGENT_LOGS} />

      {/* compact index of everything */}
      <section aria-labelledby="index-heading" className="mx-auto max-w-6xl px-4 pt-14 pb-16 sm:px-6">
        <div className="mb-4 flex items-end justify-between gap-4">
          <h2 id="index-heading" className="font-display text-4xl leading-none tracking-[0.04em] text-brand">
            All components
          </h2>
          <Link href="/components/" className="rounded text-sm font-medium text-brand hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
            Browse with previews
          </Link>
        </div>
        <ol className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
          {weeks.flatMap(({ week, items }) =>
            items.map((c) => (
              <li key={c.slug} className="border-b border-border">
                <Link href={`/components/${c.slug}/`} prefetch={false} className="group flex items-center gap-3 py-2.5 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
                  <span className="w-14 shrink-0 font-mono text-[11px] text-muted">
                    W{pad(week)}·{pad(c.number)}
                  </span>
                  <span className="min-w-0 flex-1 truncate font-medium text-foreground group-hover:text-brand">{c.name}</span>
                  <span className="shrink-0 rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-medium text-brand">{c.category}</span>
                </Link>
              </li>
            )),
          )}
        </ol>
      </section>
    </>
  );
}
