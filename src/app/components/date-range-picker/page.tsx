import type { Metadata } from "next";
import { ComponentPage } from "@/components/site/ComponentPage";
import { loadComponentFiles } from "@/lib/loadComponentFiles";
import { getComponent } from "@/lib/registry";
import { componentMetadata } from "@/lib/site";
import { Preview } from "./Preview";
import { PROMPT } from "./prompt";
import { PROPS } from "./props";

const entry = getComponent("date-range-picker")!;
const IMPORT_DIR = "src/components/date-range-picker";

export const metadata: Metadata = componentMetadata(entry);

const USAGE = `"use client";
import { useState } from "react";
import { DateRangePicker, type DateRange } from "@/components/date-range-picker";

export function ReportFilter() {
  const [range, setRange] = useState<DateRange | null>(null);
  const [previous, setPrevious] = useState<DateRange | null>(null);
  return (
    <DateRangePicker
      label="Report period"
      value={range}
      max={new Date().toISOString().slice(0, 10)}
      compare
      onChange={(r, { compare }) => {
        setRange(r);
        setPrevious(compare ?? null); // fetch both periods to show the change
      }}
    />
  );
}
`;

const FEATURES = [
  "Two months side by side (one on phones) with a hover preview of the range before the second click.",
  "Presets for the usual reporting ranges, plus typed start/end dates in several formats.",
  "Min, max, blocked days, a maximum length and an option to stop ranges crossing blocked days.",
  "Compare to the previous period of the same length — handy for analytics cards.",
  "Plain \"YYYY-MM-DD\" values, so the chosen days never shift with timezones.",
  "Full keyboard grid: arrows, Page Up/Down for months, Home/End for the week, Enter to pick, Esc to close."
];

export default async function DateRangePickerPage() {
  const files = await loadComponentFiles(IMPORT_DIR, [{ name: "DateRangePicker.tsx" }, { name: "index.ts" }], USAGE);
  return (
    <ComponentPage
      entry={entry}
      files={files}
      importDir={IMPORT_DIR}
      preview={<Preview />}
      previewDescription="Left: an analytics card — pick a preset, drag across days, or switch on Compare to see the change against the previous period. Right: a booking picker that starts today, allows 14 nights at most and won't cross booked dates."
      codeDescription="Copy the two files into src/components/date-range-picker — no extra packages needed beyond React and Tailwind CSS."
      setup={[
        ["Copy the files", "Create src/components/date-range-picker and paste each file from the tabs below."],
        ["Keep the value in state", "Store { start, end } as \"YYYY-MM-DD\" strings and pass it back in as value."],
        ["Add limits", "Use min, max, maxDays and isDisabled for what your data or calendar allows."],
      ]}
      prompt={PROMPT}
      props={PROPS}
      propsDescription="value and onChange are required — everything else is optional and typed."
      features={FEATURES}
    />
  );
}
