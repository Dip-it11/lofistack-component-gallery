"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type FormEvent } from "react";

/* ================================================================== */
/* Types                                                              */
/* ================================================================== */

/** A bookable start time as an ISO instant ("2026-12-29T15:00:00Z"). */
export type BookingSlot = { start: string };

export type BookingService = {
  name: string;
  /** Minutes. */
  duration: number;
  host?: string;
  hostInitials?: string;
  price?: string;
  location?: string;
  description?: string;
};

export type BookingDetails = { name: string; email: string; phone?: string; notes?: string };

export type BookingSlotPickerProps = {
  service: BookingService;
  /** Free start times for one day ("YYYY-MM-DD" in the visitor's chosen timezone). */
  getSlots: (day: string, timeZone: string) => Promise<BookingSlot[]>;
  /** Optional: how many free slots each day of a month has ("YYYY-MM") — draws dots and greys out full days. */
  getMonthAvailability?: (month: string, timeZone: string) => Promise<Record<string, number>>;
  /** Make the booking. Throw an Error (e.g. "That time was just taken") to show it and refresh the slots. */
  onBook: (slot: BookingSlot, details: BookingDetails, timeZone: string) => Promise<{ reference?: string } | void>;
  /** Visitor timezone (defaults to the browser's). */
  timeZone?: string;
  /** Timezones offered in the selector. */
  timeZones?: string[];
  /** How far ahead people can book, in days (default 60). */
  maxDaysAhead?: number;
  askPhone?: boolean;
  weekStartsOn?: 0 | 1;
  locale?: string;
  className?: string;
};

/* ================================================================== */
/* Helpers                                                            */
/* ================================================================== */

const MONO = 'ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace';
const pad = (n: number) => String(n).padStart(2, "0");
const iso = (y: number, m: number, d: number) => {
  const dt = new Date(y, m - 1, d);
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;
};
const parts = (s: string) => s.split("-").map(Number) as [number, number, number];
const addDays = (s: string, n: number) => {
  const [y, m, d] = parts(s);
  return iso(y, m, d + n);
};
const addMonths = (s: string, n: number) => {
  const [y, m] = parts(s);
  return iso(y, m + n, 1);
};
const browserTz = (): string => Intl.DateTimeFormat().resolvedOptions().timeZone;
const clockNow = (): number => Date.now();

/** Intl formatters are slow to create, so keep one per timezone + options. */
const fmtCache = new Map<string, Intl.DateTimeFormat>();
const fmt = (locale: string, opts: Intl.DateTimeFormatOptions) => {
  const key = locale + JSON.stringify(opts);
  let f = fmtCache.get(key);
  if (!f) fmtCache.set(key, (f = new Intl.DateTimeFormat(locale, opts)));
  return f;
};

/** The calendar day of an instant in a timezone. */
export const dayInZone = (ms: number, timeZone: string) => fmt("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(ms).slice(0, 10);
/** Minutes offset of a timezone at an instant (e.g. -360 for Chicago in winter). */
const offsetMinutes = (ms: number, timeZone: string) => {
  const f = fmt("en-US", { timeZone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" });
  const p = Object.fromEntries(f.formatToParts(ms).map((x) => [x.type, x.value]));
  return (Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - Math.floor(ms / 1000) * 1000) / 60000;
};
/** "2026-12-29" + "09:30" in a timezone → ISO instant. Handles DST. */
export function zonedTime(day: string, time: string, timeZone: string) {
  const [y, m, d] = parts(day);
  const [hh, mm] = time.split(":").map(Number);
  const guess = Date.UTC(y, m - 1, d, hh, mm);
  const first = guess - offsetMinutes(guess, timeZone) * 60000;
  return new Date(guess - offsetMinutes(first, timeZone) * 60000).toISOString();
}

const tzLabel = (tz: string, at: number) => {
  const name = new Intl.DateTimeFormat("en-US", { timeZone: tz, timeZoneName: "shortOffset" }).formatToParts(at).find((p) => p.type === "timeZoneName")?.value ?? "";
  return `${tz.split("/").pop()!.replace(/_/g, " ")} (${name.replace("GMT", "UTC")})`;
};

/** iCalendar file text for "Add to calendar". */
export function toICS(slot: BookingSlot, service: BookingService, details: BookingDetails, reference?: string) {
  const s = new Date(slot.start);
  const e = new Date(s.getTime() + service.duration * 60000);
  const f = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const esc = (t: string) => t.replace(/[\\;,]/g, (c) => "\\" + c).replace(/\n/g, "\\n");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Lofistack//Booking//EN",
    "BEGIN:VEVENT",
    `UID:${reference ?? f(s)}@lofistack`,
    `DTSTAMP:${f(new Date())}`,
    `DTSTART:${f(s)}`,
    `DTEND:${f(e)}`,
    `SUMMARY:${esc(service.name + (service.host ? ` with ${service.host}` : ""))}`,
    service.location ? `LOCATION:${esc(service.location)}` : "",
    `DESCRIPTION:${esc(`Booked by ${details.name}${details.notes ? `\n${details.notes}` : ""}`)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ]
    .filter(Boolean)
    .join("\r\n");
}

const Svg = ({ d, className = "size-4" }: { d: string; className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/* ================================================================== */
/* Component                                                          */
/* ================================================================== */

export function BookingSlotPicker({
  service,
  getSlots,
  getMonthAvailability,
  onBook,
  timeZone: tzProp,
  timeZones,
  maxDaysAhead = 60,
  askPhone = false,
  weekStartsOn = 1,
  locale = "en-US",
  className = "",
}: BookingSlotPickerProps) {
  const uid = useId();
  const [tz, setTz] = useState<string>(tzProp ?? "UTC");
  const [today, setToday] = useState<string | null>(null);
  const [month, setMonth] = useState<string | null>(null);
  const [avail, setAvail] = useState<Record<string, number> | null>(null);
  const [day, setDay] = useState<string | null>(null);
  const [slots, setSlots] = useState<{ state: "idle" | "loading" | "ready" | "error"; items: BookingSlot[] }>({ state: "idle", items: [] });
  const [slot, setSlot] = useState<BookingSlot | null>(null);
  const [step, setStep] = useState<"pick" | "details" | "done">("pick");
  const [h12, setH12] = useState(locale.startsWith("en-US"));
  const [form, setForm] = useState<BookingDetails>({ name: "", email: "", phone: "", notes: "" });
  const [errors, setErrors] = useState<Partial<Record<keyof BookingDetails, string>>>({});
  const [submit, setSubmit] = useState<{ state: "idle" | "sending" | "error"; message?: string }>({ state: "idle" });
  const [reference, setReference] = useState<string | undefined>();
  const [reloadKey, setReloadKey] = useState(0);
  const slotsHead = useRef<HTMLHeadingElement>(null);
  const formHead = useRef<HTMLHeadingElement>(null);

  /* client-only: today + browser timezone */
  useEffect(() => {
    const t = setTimeout(() => {
      const zone = tzProp ?? browserTz();
      const d = dayInZone(clockNow(), zone);
      setTz(zone);
      setToday(d);
      setMonth(d.slice(0, 8) + "01");
    }, 0);
    return () => clearTimeout(t);
  }, [tzProp]);

  const last = today ? addDays(today, maxDaysAhead) : null;

  /* month availability */
  useEffect(() => {
    if (!month || !getMonthAvailability) return;
    let alive = true;
    getMonthAvailability(month.slice(0, 7), tz).then(
      (r) => alive && setAvail(r),
      () => alive && setAvail(null),
    );
    return () => {
      alive = false;
    };
  }, [month, tz, getMonthAvailability, reloadKey]);

  /* day slots */
  useEffect(() => {
    if (!day) return;
    let alive = true;
    const t = setTimeout(() => setSlots({ state: "loading", items: [] }), 0);
    getSlots(day, tz).then(
      (items) => {
        if (!alive) return;
        const nowMs = clockNow();
        setSlots({ state: "ready", items: items.filter((s) => new Date(s.start).getTime() > nowMs).sort((a, b) => a.start.localeCompare(b.start)) });
      },
      () => alive && setSlots({ state: "error", items: [] }),
    );
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [day, tz, getSlots, reloadKey]);

  const time = (s: string) => fmt(locale, { timeZone: tz, hour: "numeric", minute: "2-digit", hour12: h12 }).format(new Date(s));
  const longDay = (d: string) => new Date(d + "T12:00:00").toLocaleDateString(locale, { weekday: "long", month: "long", day: "numeric" });
  const hourIn = (s: string) => +fmt("en-US", { timeZone: tz, hour: "numeric", hourCycle: "h23" }).format(new Date(s));

  const chooseDay = (d: string) => {
    setDay(d);
    setSlot(null);
    requestAnimationFrame(() => slotsHead.current?.focus());
  };
  const nextAvailable = () => {
    if (!avail || !today) return;
    const d = Object.keys(avail)
      .filter((k) => avail[k] > 0 && k >= today)
      .sort()[0];
    if (d) chooseDay(d);
  };

  const validate = () => {
    const e: typeof errors = {};
    if (!form.name.trim()) e.name = "Add your name";
    if (!EMAIL.test(form.email.trim())) e.email = "Add a valid email";
    if (askPhone && form.phone && !/^[+\d][\d\s().-]{6,}$/.test(form.phone)) e.phone = "That phone number looks wrong";
    setErrors(e);
    return !Object.keys(e).length;
  };

  const book = async (e: FormEvent) => {
    e.preventDefault();
    if (!slot || !validate()) return;
    setSubmit({ state: "sending" });
    try {
      const res = await onBook(slot, { ...form, name: form.name.trim(), email: form.email.trim() }, tz);
      setReference(res && "reference" in res ? res.reference : undefined);
      setStep("done");
      setSubmit({ state: "idle" });
    } catch (err) {
      setSubmit({ state: "error", message: err instanceof Error ? err.message : "Couldn't book that time." });
      setReloadKey((k) => k + 1); // refresh slots in case it was taken
    }
  };

  const downloadICS = () => {
    if (!slot) return;
    const url = URL.createObjectURL(new Blob([toICS(slot, service, form, reference)], { type: "text/calendar" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${service.name.replace(/\W+/g, "-").toLowerCase()}.ics`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const googleLink = () => {
    if (!slot) return "#";
    const f = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    const s = new Date(slot.start);
    const e = new Date(s.getTime() + service.duration * 60000);
    const q = new URLSearchParams({ action: "TEMPLATE", text: service.name + (service.host ? ` with ${service.host}` : ""), dates: `${f(s)}/${f(e)}`, details: form.notes ?? "", location: service.location ?? "" });
    return `https://calendar.google.com/calendar/render?${q}`;
  };

  const style = { "--bk-ink": "#1d1430", "--bk-paper": "#fbf8f1", "--bk-rule": "rgba(29,20,48,.11)", "--bk-accent": "#351367" } as CSSProperties;
  const zones = [...new Set([tz, ...(timeZones ?? ["America/Los_Angeles", "America/Denver", "America/Chicago", "America/New_York", "Europe/London", "Europe/Berlin", "Asia/Dhaka", "Asia/Singapore", "Australia/Sydney"])])];
  const anchorMs = today ? new Date(today + "T12:00:00Z").getTime() : 0;

  /* ---------- calendar ---------- */
  const calendar = month && today && (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <p className="text-[15px] font-semibold" aria-live="polite">
          {new Date(month + "T12:00:00").toLocaleDateString(locale, { month: "long", year: "numeric" })}
        </p>
        <div className="flex gap-1">
          <button type="button" aria-label="Previous month" disabled={month <= today.slice(0, 8) + "01"} onClick={() => setMonth(addMonths(month, -1))} className="grid size-8 place-items-center rounded-lg hover:bg-[var(--bk-ink)]/[.06] disabled:opacity-25">
            <Svg d="M15 6l-6 6 6 6" />
          </button>
          <button type="button" aria-label="Next month" disabled={!!last && addMonths(month, 1) > last} onClick={() => setMonth(addMonths(month, 1))} className="grid size-8 place-items-center rounded-lg hover:bg-[var(--bk-ink)]/[.06] disabled:opacity-25">
            <Svg d="M9 6l6 6-6 6" />
          </button>
        </div>
      </div>
      <div role="group" aria-label="Choose a day" className="grid grid-cols-7 gap-1 text-center">
        {Array.from({ length: 7 }, (_, i) => (
          <span key={i} aria-hidden="true" className="pb-1 text-[10px] font-semibold uppercase opacity-70" style={{ fontFamily: MONO }}>
            {new Date(2026, 1, 1 + ((i + weekStartsOn) % 7)).toLocaleDateString(locale, { weekday: "short" }).slice(0, 2)}
          </span>
        ))}
        {(() => {
          const [y, m] = parts(month);
          const lead = (new Date(y, m - 1, 1).getDay() - weekStartsOn + 7) % 7;
          const count = new Date(y, m, 0).getDate();
          return Array.from({ length: lead + count }, (_, i) => {
            if (i < lead) return <span key={`b${i}`} />;
            const d = iso(y, m, i - lead + 1);
            const free = avail ? (avail[d] ?? 0) : null;
            const off = d < today || (!!last && d > last) || free === 0;
            const sel = d === day;
            return (
              <button
                key={d}
                type="button"
                aria-pressed={sel}
                disabled={off}
                aria-label={`${longDay(d)}${free !== null ? `, ${free} time${free === 1 ? "" : "s"} free` : ""}`}
                onClick={() => chooseDay(d)}
                className={`relative mx-auto grid aspect-square w-full max-w-11 place-items-center rounded-xl text-sm tabular-nums transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--bk-accent)] ${
                  sel ? "bg-[var(--bk-accent)] font-semibold text-white" : off ? "text-[var(--bk-ink)]/25" : "bg-[var(--bk-accent)]/[.07] font-medium text-[var(--bk-accent)] hover:bg-[var(--bk-accent)]/[.14]"
                }`}
              >
                {i - lead + 1}
                {d === today && <span aria-hidden="true" className={`absolute bottom-1 size-1 rounded-full ${sel ? "bg-white" : "bg-[var(--bk-accent)]"}`} />}
              </button>
            );
          });
        })()}
      </div>
      {avail && (
        <button type="button" onClick={nextAvailable} className="mt-3 text-xs font-medium text-[var(--bk-accent)] hover:underline">
          Jump to next available →
        </button>
      )}
    </div>
  );

  /* ---------- slots ---------- */
  const groups: [string, BookingSlot[]][] = [
    ["Morning", slots.items.filter((s) => hourIn(s.start) < 12)],
    ["Afternoon", slots.items.filter((s) => hourIn(s.start) >= 12 && hourIn(s.start) < 17)],
    ["Evening", slots.items.filter((s) => hourIn(s.start) >= 17)],
  ];

  const slotPanel = (
    <div className="min-w-0">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 ref={slotsHead} tabIndex={-1} className="text-[15px] font-semibold outline-none">
          {day ? longDay(day) : "Pick a day"}
        </h3>
        <div role="group" aria-label="Clock format" className="flex rounded-lg bg-[var(--bk-ink)]/[.05] p-0.5 text-[11px] font-medium">
          {[true, false].map((v) => (
            <button key={String(v)} type="button" aria-pressed={h12 === v} onClick={() => setH12(v)} className={`h-6 rounded-md px-2 ${h12 === v ? "bg-white shadow-sm" : "opacity-70"}`}>
              {v ? "12h" : "24h"}
            </button>
          ))}
        </div>
      </div>
      {!day ? (
        <p className="rounded-xl border border-dashed border-[var(--bk-rule)] px-4 py-10 text-center text-sm opacity-70">Choose a highlighted day to see open times.</p>
      ) : slots.state === "loading" || slots.state === "idle" ? (
        <div className="grid grid-cols-2 gap-2" aria-busy="true">
          {Array.from({ length: 8 }, (_, i) => (
            <span key={i} className="h-10 animate-pulse rounded-xl bg-[var(--bk-ink)]/[.06]" />
          ))}
        </div>
      ) : slots.state === "error" ? (
        <div role="alert" className="rounded-xl bg-rose-50 px-4 py-4 text-sm text-rose-800">
          Couldn&apos;t load times.{" "}
          <button type="button" onClick={() => setReloadKey((k) => k + 1)} className="font-semibold underline">
            Try again
          </button>
        </div>
      ) : slots.items.length === 0 ? (
        <p className="rounded-xl bg-[var(--bk-paper)] px-4 py-8 text-center text-sm opacity-70">Fully booked — try another day.</p>
      ) : (
        <div className="max-h-[22rem] space-y-4 overflow-y-auto pr-1">
          {groups
            .filter(([, list]) => list.length)
            .map(([name, list]) => (
              <div key={name}>
                <p className="mb-1.5 text-[10px] font-semibold tracking-[0.18em] uppercase opacity-70" style={{ fontFamily: MONO }}>
                  {name}
                </p>
                <div role="radiogroup" aria-label={`${name} times`} className="grid grid-cols-2 gap-2">
                  {list.map((s) => {
                    const on = slot?.start === s.start;
                    return (
                      <button
                        key={s.start}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        onClick={() => setSlot(s)}
                        className={`h-10 rounded-xl border text-sm font-medium tabular-nums transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--bk-accent)] ${
                          on ? "border-[var(--bk-accent)] bg-[var(--bk-accent)] text-white" : "border-[var(--bk-accent)]/30 text-[var(--bk-accent)] hover:border-[var(--bk-accent)] hover:bg-[var(--bk-accent)]/[.04]"
                        }`}
                      >
                        {time(s.start)}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
        </div>
      )}
      {slot && (
        <button
          type="button"
          onClick={() => {
            setStep("details");
            setSubmit({ state: "idle" });
            requestAnimationFrame(() => formHead.current?.focus());
          }}
          className="bk-in mt-4 h-11 w-full rounded-xl bg-[var(--bk-accent)] text-sm font-semibold text-white transition hover:brightness-125"
        >
          Continue with {time(slot.start)}
        </button>
      )}
    </div>
  );

  const summary = slot && (
    <p className="text-sm">
      <span className="font-semibold">{longDay(dayInZone(new Date(slot.start).getTime(), tz))}</span>
      <br />
      <span className="tabular-nums">
        {time(slot.start)} – {time(new Date(new Date(slot.start).getTime() + service.duration * 60000).toISOString())}
      </span>{" "}
      <span className="opacity-70">· {tz.split("/").pop()!.replace(/_/g, " ")}</span>
    </p>
  );

  const field = (k: keyof BookingDetails, label: string, type = "text", required = true) => (
    <label className="block">
      <span className="mb-1 block text-[13px] font-medium">
        {label}
        {!required && <span className="font-normal opacity-70"> (optional)</span>}
      </span>
      {k === "notes" ? (
        <textarea
          value={form[k] ?? ""}
          onChange={(e) => setForm((f) => ({ ...f, [k]: e.target.value }))}
          rows={3}
          className="w-full resize-none rounded-xl border border-[var(--bk-rule)] px-3 py-2.5 text-sm outline-none focus:border-[var(--bk-accent)] focus:ring-4 focus:ring-[var(--bk-accent)]/10"
        />
      ) : (
        <input
          type={type}
          value={form[k] ?? ""}
          autoComplete={k === "name" ? "name" : k === "email" ? "email" : k === "phone" ? "tel" : undefined}
          aria-invalid={!!errors[k] || undefined}
          aria-describedby={errors[k] ? `${uid}-${k}` : undefined}
          onChange={(e) => {
            setForm((f) => ({ ...f, [k]: e.target.value }));
            if (errors[k]) setErrors((x) => ({ ...x, [k]: undefined }));
          }}
          className={`h-11 w-full rounded-xl border px-3 text-sm outline-none focus:ring-4 ${errors[k] ? "border-rose-400 focus:ring-rose-400/15" : "border-[var(--bk-rule)] focus:border-[var(--bk-accent)] focus:ring-[var(--bk-accent)]/10"}`}
        />
      )}
      {errors[k] && (
        <span id={`${uid}-${k}`} className="mt-1 block text-xs text-rose-600">
          {errors[k]}
        </span>
      )}
    </label>
  );

  return (
    <section style={style} aria-label={`Book ${service.name}`} className={`bk @container overflow-hidden rounded-[1.5rem] border border-[var(--bk-rule)] bg-white text-[var(--bk-ink)] ${className}`}>
      <style>{`
        @keyframes bk-in { from { opacity: 0; transform: translateY(6px) } }
        @keyframes bk-tick { from { stroke-dashoffset: 24 } }
        .bk-in { animation: bk-in .25s ease-out }
        .bk-tick { stroke-dasharray: 24; animation: bk-tick .5s .15s ease-out both }
        @media (prefers-reduced-motion: reduce) { .bk-in, .bk-tick { animation: none } }
      `}</style>
      <div className="grid @4xl:grid-cols-[17rem_1fr]">
        {/* service card */}
        <aside className="border-b border-[var(--bk-rule)] bg-[var(--bk-paper)] p-5 @4xl:border-r @4xl:border-b-0 @4xl:p-6">
          {service.host && (
            <p className="flex items-center gap-2.5 text-sm opacity-75">
              <span className="grid size-9 place-items-center rounded-full bg-[var(--bk-accent)] text-xs font-semibold text-white">{service.hostInitials ?? service.host.slice(0, 2).toUpperCase()}</span>
              {service.host}
            </p>
          )}
          <h2 className="mt-3 text-xl font-semibold tracking-[-0.02em]">{service.name}</h2>
          <ul className="mt-3 space-y-1.5 text-[13px] opacity-75">
            <li className="flex items-center gap-2">
              <Svg d="M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z" className="size-4 opacity-60" />
              {service.duration} min
            </li>
            {service.location && (
              <li className="flex items-center gap-2">
                <Svg d="M12 21s-7-6.2-7-11a7 7 0 1 1 14 0c0 4.8-7 11-7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z" className="size-4 opacity-60" />
                {service.location}
              </li>
            )}
            {service.price && (
              <li className="flex items-center gap-2">
                <Svg d="M12 3v18M16.5 7.5c0-1.7-2-3-4.5-3s-4.5 1.3-4.5 3 2 2.6 4.5 3 4.5 1.3 4.5 3-2 3-4.5 3-4.5-1.3-4.5-3" className="size-4 opacity-60" />
                {service.price}
              </li>
            )}
          </ul>
          {service.description && <p className="mt-3 text-[13px] leading-relaxed opacity-65">{service.description}</p>}
          {step !== "done" && (
            <label className="mt-5 block">
              <span className="mb-1 block text-[10px] font-semibold tracking-[0.18em] uppercase opacity-70" style={{ fontFamily: MONO }}>
                Times shown in
              </span>
              <select
                value={tz}
                onChange={(e) => {
                  setTz(e.target.value);
                  setSlot(null);
                }}
                className="h-9 w-full rounded-lg border border-[var(--bk-rule)] bg-white px-2 text-[13px]"
              >
                {zones.map((z) => (
                  <option key={z} value={z}>
                    {anchorMs ? tzLabel(z, anchorMs) : z}
                  </option>
                ))}
              </select>
            </label>
          )}
          {step === "details" && slot && <div className="bk-in mt-5 rounded-xl bg-white p-3 ring-1 ring-[var(--bk-rule)]">{summary}</div>}
        </aside>

        {/* main */}
        <div className="p-5 @4xl:p-6">
          {!today ? (
            <div className="h-72 animate-pulse rounded-xl bg-[var(--bk-ink)]/[.04]" />
          ) : step === "pick" ? (
            <div className="grid gap-6 @2xl:grid-cols-[1fr_14rem] @5xl:grid-cols-[1fr_16rem]">
              {calendar}
              {slotPanel}
            </div>
          ) : step === "details" ? (
            <form onSubmit={book} noValidate className="bk-in mx-auto max-w-md space-y-3.5">
              <button type="button" onClick={() => setStep("pick")} className="mb-1 inline-flex items-center gap-1 text-xs font-medium text-[var(--bk-accent)] hover:underline">
                <Svg d="M15 6l-6 6 6 6" className="size-3.5" />
                Change time
              </button>
              <h3 ref={formHead} tabIndex={-1} className="text-lg font-semibold outline-none">
                Your details
              </h3>
              {field("name", "Name")}
              {field("email", "Email", "email")}
              {askPhone && field("phone", "Phone", "tel", false)}
              {field("notes", "Anything we should know?", "text", false)}
              {submit.state === "error" && (
                <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2.5 text-sm text-rose-800">
                  {submit.message}{" "}
                  <button type="button" onClick={() => setStep("pick")} className="font-semibold underline">
                    Pick another time
                  </button>
                </p>
              )}
              <button type="submit" disabled={submit.state === "sending"} className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[var(--bk-accent)] text-sm font-semibold text-white transition hover:brightness-125 disabled:opacity-60">
                {submit.state === "sending" && <span className="size-4 animate-spin rounded-full border-2 border-white/30 border-t-white" aria-hidden="true" />}
                {submit.state === "sending" ? "Booking…" : "Confirm booking"}
              </button>
              <p className="text-center text-[11px] opacity-70">You&apos;ll get a confirmation email with a link to reschedule.</p>
            </form>
          ) : (
            <div className="bk-in mx-auto flex max-w-md flex-col items-center py-6 text-center" role="status">
              <span className="grid size-14 place-items-center rounded-full bg-emerald-50 text-emerald-600">
                <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path className="bk-tick" d="M5 12l5 5L20 7" />
                </svg>
              </span>
              <h3 className="mt-4 text-xl font-semibold">You&apos;re booked</h3>
              <div className="mt-3 rounded-xl bg-[var(--bk-paper)] px-5 py-3">{summary}</div>
              <p className="mt-3 text-[13px] opacity-65">
                Confirmation sent to <span className="font-medium">{form.email}</span>
                {reference && (
                  <>
                    {" "}
                    · ref <span className="tabular-nums" style={{ fontFamily: MONO }}>{reference}</span>
                  </>
                )}
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <button type="button" onClick={downloadICS} className="h-10 rounded-xl border border-[var(--bk-rule)] px-4 text-sm font-medium hover:bg-[var(--bk-ink)]/[.03]">
                  Download .ics
                </button>
                <a href={googleLink()} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center rounded-xl border border-[var(--bk-rule)] px-4 text-sm font-medium hover:bg-[var(--bk-ink)]/[.03]">
                  Add to Google Calendar ↗
                </a>
              </div>
              <button
                type="button"
                onClick={() => {
                  setStep("pick");
                  setSlot(null);
                  setReloadKey((k) => k + 1);
                }}
                className="mt-4 text-xs font-medium text-[var(--bk-accent)] hover:underline"
              >
                Book another time
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export default BookingSlotPicker;
