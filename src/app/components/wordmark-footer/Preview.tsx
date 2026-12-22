"use client";

import { useState } from "react";
import { PreviewFrame } from "@/components/site/PreviewFrame";
import { FooterDemo } from "./Demo";

const TOGGLE =
  "inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-border bg-white px-3 text-xs font-medium text-muted transition hover:text-foreground has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand";

export function Preview() {
  const [paper, setPaper] = useState(false);
  const [fail, setFail] = useState(false);
  return (
    <PreviewFrame
      note="move your cursor over the wordmark"
      tools={
        <>
          <label className={TOGGLE}>
            <input type="checkbox" checked={paper} onChange={(e) => setPaper(e.target.checked)} className="size-4 accent-brand" />
            Paper (light)
          </label>
          <label className={TOGGLE}>
            <input type="checkbox" checked={fail} onChange={(e) => setFail(e.target.checked)} className="size-4 accent-brand" />
            Subscribe error
          </label>
        </>
      }
    >
      {(key) => <FooterDemo key={key} variant={paper ? "paper" : "ink"} fail={fail} />}
    </PreviewFrame>
  );
}
