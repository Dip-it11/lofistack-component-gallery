"use client";

import { useState } from "react";
import { PreviewFrame } from "@/components/site/PreviewFrame";
import { TestimonialWallDemo } from "./Demo";

const TOGGLE =
  "inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-border bg-white px-3 text-xs font-medium text-muted transition hover:text-foreground has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand";

export function Preview() {
  const [ink, setInk] = useState(false);
  return (
    <PreviewFrame
      note="filter by topic or stars, or search the reviews"
      tools={
        <label className={TOGGLE}>
          <input type="checkbox" checked={ink} onChange={(e) => setInk(e.target.checked)} className="size-4 accent-brand" />
          Dark
        </label>
      }
    >
      {(key) => <TestimonialWallDemo key={key} variant={ink ? "ink" : "paper"} />}
    </PreviewFrame>
  );
}
