"use client";

import { useState } from "react";
import { PreviewFrame } from "@/components/site/PreviewFrame";
import { FileUploaderDemo } from "./Demo";

const TOGGLE =
  "inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-border bg-white px-3 text-xs font-medium text-muted transition hover:text-foreground has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand";

export function Preview() {
  const [flaky, setFlaky] = useState(false);
  return (
    <PreviewFrame
      note="drop, browse or paste files — or use Add sample files"
      tools={
        <label className={TOGGLE}>
          <input type="checkbox" checked={flaky} onChange={(e) => setFlaky(e.target.checked)} className="size-4 accent-brand" />
          Flaky network
        </label>
      }
    >
      {(key) => <FileUploaderDemo key={key} flaky={flaky} />}
    </PreviewFrame>
  );
}
