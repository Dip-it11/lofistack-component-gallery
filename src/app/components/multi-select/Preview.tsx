"use client";

import { PreviewFrame } from "@/components/site/PreviewFrame";
import { MultiSelectDemo } from "./Demo";

export function Preview() {
  return <PreviewFrame note="type, paste a list, or use Backspace twice">{(key) => <MultiSelectDemo key={key} />}</PreviewFrame>;
}
