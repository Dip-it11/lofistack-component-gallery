"use client";

import { PreviewFrame } from "@/components/site/PreviewFrame";
import { CommandPaletteDemo } from "./Demo";

export function Preview() {
  return <PreviewFrame note="press ⌘K / Ctrl+K, or click the search bar">{(key) => <CommandPaletteDemo key={key} />}</PreviewFrame>;
}
