import type { Metadata } from "next";
import { ComponentPage } from "@/components/site/ComponentPage";
import { loadComponentFiles } from "@/lib/loadComponentFiles";
import { getComponent } from "@/lib/registry";
import { componentMetadata } from "@/lib/site";
import { Preview } from "./Preview";
import { PROMPT } from "./prompt";
import { PROPS } from "./props";

const entry = getComponent("booking-slot-picker")!;
const IMPORT_DIR = "src/components/booking-slot-picker";

export const metadata: Metadata = componentMetadata(entry);

const USAGE = `"use client";
import { BookingSlotPicker } from "@/components/booking-slot-picker";

export function BookCall() {
  return (
    <BookingSlotPicker
      service={{ name: "Discovery call", duration: 30, host: "Asif Rahman", location: "Google Meet" }}
      getSlots={(day, timeZone) => fetch(\`/api/slots?day=\${day}&tz=\${timeZone}\`).then((r) => r.json())}
      getMonthAvailability={(month, timeZone) => fetch(\`/api/availability?month=\${month}&tz=\${timeZone}\`).then((r) => r.json())}
      onBook={async (slot, details, timeZone) => {
        const res = await fetch("/api/bookings", { method: "POST", body: JSON.stringify({ ...details, start: slot.start, timeZone }) });
        if (res.status === 409) throw new Error("Someone just booked that time — please pick another.");
        if (!res.ok) throw new Error("Couldn't book — please try again.");
        return res.json(); // { reference }
      }}
    />
  );
}
`;

const FEATURES = [
  "A month calendar that only highlights days with free times, plus “Jump to next available”.",
  "Times shown in the visitor's own timezone (changeable), grouped into Morning, Afternoon and Evening, with a 12h/24h switch.",
  "Loading, empty (“Fully booked”) and error states for every day.",
  "A short details form with validation, then a confirmation with a reference number.",
  "If the time was taken meanwhile, the error is shown and the slots refresh by themselves.",
  "Download an .ics file or add to Google Calendar after booking; DST-safe timezone maths with no date libraries."
];

export default async function BookingSlotPickerPage() {
  const files = await loadComponentFiles(IMPORT_DIR, [{ name: "BookingSlotPicker.tsx" }, { name: "index.ts" }], USAGE);
  return (
    <ComponentPage
      entry={entry}
      files={files}
      importDir={IMPORT_DIR}
      preview={<Preview />}
      previewDescription="Pick a highlighted day, choose a time and fill in your details. Change “Times shown in” to see the slots move to another timezone. Turn on “Slot gets taken” to see what happens when someone books the same time first."
      codeDescription="Copy the two files into src/components/booking-slot-picker — no extra packages needed beyond React and Tailwind CSS."
      setup={[
        ["Copy the files", "Create src/components/booking-slot-picker and paste each file from the tabs below."],
        ["Serve your slots", "Return free start times for a day from getSlots (and counts per day from getMonthAvailability)."],
        ["Create bookings", "Save the booking in onBook; reply 409 / throw when the time is gone."],
      ]}
      prompt={PROMPT}
      props={PROPS}
      propsDescription="service, getSlots and onBook are required — everything else is optional and typed."
      features={FEATURES}
    />
  );
}
