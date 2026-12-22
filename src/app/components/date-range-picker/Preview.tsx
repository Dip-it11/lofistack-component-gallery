"use client";

import { PreviewFrame } from "@/components/site/PreviewFrame";
import { DateRangePickerDemo } from "./Demo";

export function Preview() {
  return <PreviewFrame note="open a picker and try the presets or the keyboard">{(key) => <DateRangePickerDemo key={key} />}</PreviewFrame>;
}
