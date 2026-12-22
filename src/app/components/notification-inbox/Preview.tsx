"use client";

import { useState } from "react";
import { PreviewFrame } from "@/components/site/PreviewFrame";
import { NotificationInboxDemo } from "./Demo";

const TOGGLE =
  "inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-border bg-white px-3 text-xs font-medium text-muted transition hover:text-foreground has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand";

export function Preview() {
  const [live, setLive] = useState(true);
  return (
    <PreviewFrame
      note="click the bell — a new notification arrives every 9 s"
      tools={
        <label className={TOGGLE}>
          <input type="checkbox" checked={live} onChange={(e) => setLive(e.target.checked)} className="size-4 accent-brand" />
          Live updates
        </label>
      }
    >
      {(key) => <NotificationInboxDemo key={key} live={live} />}
    </PreviewFrame>
  );
}
