"use client";

import { useState } from "react";
import { BookingSlotPicker, dayInZone, zonedTime, type BookingSlot } from "@/components/booking-slot-picker";

/* Fake scheduling API. The business works 8:00–16:00 Chicago time, Mon–Sat; some hours are already booked. */
const BUSINESS_TZ = "America/Chicago";
const taken = new Set<string>();
const busy = (iso: string) => {
  let h = 7;
  for (const ch of iso) h = (h * 33 + ch.charCodeAt(0)) >>> 0;
  return h % 10 < 4; // ~40% already booked
};
const shift = (day: string, n: number) => {
  const d = new Date(day + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
function businessSlots(day: string): BookingSlot[] {
  const dow = new Date(day + "T12:00:00Z").getUTCDay();
  if (dow === 0) return []; // closed Sundays
  const hours = dow === 6 ? [9, 10, 11] : [8, 9, 10, 11, 13, 14, 15, 16];
  return hours.map((h) => ({ start: zonedTime(day, `${String(h).padStart(2, "0")}:00`, BUSINESS_TZ) })).filter((s) => !busy(s.start) && !taken.has(s.start));
}
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

async function getSlots(day: string, tz: string) {
  await wait(450);
  // a visitor's day can overlap two business days, so look either side
  return [shift(day, -1), day, shift(day, 1)].flatMap(businessSlots).filter((s) => dayInZone(new Date(s.start).getTime(), tz) === day);
}
async function getMonthAvailability(month: string, tz: string) {
  await wait(250);
  const out: Record<string, number> = {};
  const [y, m] = month.split("-").map(Number);
  const days = new Date(y, m, 0).getDate();
  for (let d = 1; d <= days; d++) {
    const day = `${month}-${String(d).padStart(2, "0")}`;
    out[day] = [shift(day, -1), day, shift(day, 1)].flatMap(businessSlots).filter((s) => new Date(s.start).getTime() > Date.now() && dayInZone(new Date(s.start).getTime(), tz) === day).length;
  }
  return out;
}

export function BookingSlotPickerDemo({ race = false }: { race?: boolean }) {
  const [log, setLog] = useState<string | null>(null);
  return (
    <div>
      <BookingSlotPicker
        service={{
          name: "Free roof & HVAC inspection",
          duration: 60,
          host: "Brightline Roofing (demo)",
          hostInitials: "BR",
          price: "Free · no obligation",
          location: "At your home",
          description: "A technician checks your roof and heating system and sends a photo report the same day.",
        }}
        getSlots={getSlots}
        getMonthAvailability={getMonthAvailability}
        askPhone
        onBook={async (slot, details, tz) => {
          await wait(900);
          if (race) {
            taken.add(slot.start);
            throw new Error("Sorry — someone just booked that time. The list has been refreshed.");
          }
          taken.add(slot.start);
          setLog(`onBook → ${slot.start} · ${details.name} <${details.email}> · ${tz}`);
          return { reference: "BK-" + slot.start.slice(5, 13).replace(/\D/g, "") };
        }}
      />
      {log && (
        <p className="mt-3 truncate text-xs text-black/65" style={{ fontFamily: "ui-monospace, monospace" }}>
          {log}
        </p>
      )}
    </div>
  );
}
