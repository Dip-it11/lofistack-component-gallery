"use client";

import { useEffect, useState } from "react";
import { DateRangePicker, addDays, daysBetween, toISO, type DateRange } from "@/components/date-range-picker";

/* deterministic "revenue" per day so the numbers are stable */
const revenueOn = (day: string) => {
  let h = 0;
  for (const ch of day) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const dow = new Date(day + "T12:00:00").getDay();
  return Math.round(900 + (h % 700) + (dow === 0 || dow === 6 ? -350 : 120));
};
const sum = (r: DateRange) => Array.from({ length: daysBetween(r.start, r.end) + 1 }, (_, i) => revenueOn(addDays(r.start, i))).reduce((a, b) => a + b, 0);
const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

/** "Today" is read on the client so the static page never shows a stale date. */
export function DateRangePickerDemo() {
  const [today, setToday] = useState<string | null>(null);
  useEffect(() => {
    const t = setTimeout(() => setToday(toISO(new Date())), 0);
    return () => clearTimeout(t);
  }, []);
  if (!today) return <div className="h-72 animate-pulse rounded-[1.5rem] bg-black/[.04]" />;
  return <Reports today={today} />;
}

function Reports({ today }: { today: string }) {
  const [range, setRange] = useState<DateRange | null>({ start: addDays(today, -29), end: today });
  const [cmp, setCmp] = useState<DateRange | null>(null);
  const [preset, setPreset] = useState<string | undefined>("30d");
  const [stay, setStay] = useState<DateRange | null>(null);

  const booked = new Set([3, 4, 5, 11, 12, 19].map((n) => addDays(today, n)));
  const total = range ? sum(range) : 0;
  const prev = cmp ? sum(cmp) : 0;
  const change = prev ? ((total - prev) / prev) * 100 : null;
  const days = range ? Math.min(daysBetween(range.start, range.end) + 1, 120) : 0;
  const bars = range ? Array.from({ length: days }, (_, i) => revenueOn(addDays(range.end, -(days - 1 - i)))) : [];
  const peak = Math.max(1, ...bars);
  const nights = stay ? daysBetween(stay.start, stay.end) : 0;

  return (
    <div className="grid gap-6 @3xl:grid-cols-[1.4fr_1fr]">
      {/* analytics */}
      <section className="rounded-[1.5rem] border border-black/10 bg-[#fbf8f1] p-5" aria-label="Revenue report">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <DateRangePicker
            label="Report period"
            value={range}
            today={today}
            max={today}
            compare
            onChange={(r, meta) => {
              setRange(r);
              setCmp(meta.compare ?? null);
              setPreset(meta.preset);
            }}
          />
          <div className="text-right">
            <p className="text-[10px] font-semibold tracking-[0.18em] text-black/65 uppercase">Revenue</p>
            <p className="text-3xl font-light tracking-[-0.03em] tabular-nums">{range ? money.format(total) : "—"}</p>
            {change !== null && (
              <p className={`text-xs font-medium ${change >= 0 ? "text-emerald-700" : "text-rose-700"}`}>
                {change >= 0 ? "▲" : "▼"} {Math.abs(change).toFixed(1)}% vs previous {money.format(prev)}
              </p>
            )}
          </div>
        </div>
        <div className="mt-5 flex h-28 items-end gap-[2px]" aria-hidden="true">
          {bars.map((v, i) => (
            <span key={i} className="min-w-0 flex-1 rounded-t-sm bg-[#351367]/70" style={{ height: `${(v / peak) * 100}%` }} />
          ))}
          {!bars.length && <span className="m-auto text-xs text-black/40">Pick a range</span>}
        </div>
        <p className="mt-2 text-[11px] text-black/65">{preset ? `Preset: ${preset}` : range ? "Custom range" : ""} · switch on Compare to see the previous period</p>
      </section>

      {/* booking */}
      <section className="rounded-[1.5rem] border border-black/10 bg-white p-5" aria-label="Book a stay">
        <p className="text-sm font-semibold">Book the studio</p>
        <p className="mt-1 mb-4 text-xs text-black/65">No presets, starts today, max 14 nights, booked dates crossed out.</p>
        <DateRangePicker
          label="Check-in → check-out"
          placeholder="Add dates"
          value={stay}
          today={today}
          min={today}
          maxDays={15}
          presets={false}
          isDisabled={(d) => booked.has(d)}
          allowDisabledInRange={false}
          onChange={(r) => setStay(r)}
        />
        {stay && (
          <p className="mt-4 rounded-xl bg-[#fbf8f1] px-3 py-2.5 text-sm">
            {nights} night{nights === 1 ? "" : "s"} · <span className="font-semibold tabular-nums">{money.format(nights * 140)}</span>
            <span className="text-black/65"> ($140 / night)</span>
          </p>
        )}
      </section>
    </div>
  );
}
