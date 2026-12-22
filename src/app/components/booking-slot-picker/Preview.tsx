"use client";

import { useState } from "react";
import { PreviewFrame } from "@/components/site/PreviewFrame";
import { BookingSlotPickerDemo } from "./Demo";

const TOGGLE =
  "inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-border bg-white px-3 text-xs font-medium text-muted transition hover:text-foreground has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand";

export function Preview() {
  const [race, setRace] = useState(false);
  return (
    <PreviewFrame
      note="pick a day, a time and book it"
      tools={
        <label className={TOGGLE}>
          <input type="checkbox" checked={race} onChange={(e) => setRace(e.target.checked)} className="size-4 accent-brand" />
          Slot gets taken
        </label>
      }
    >
      {(key) => <BookingSlotPickerDemo key={key} race={race} />}
    </PreviewFrame>
  );
}
