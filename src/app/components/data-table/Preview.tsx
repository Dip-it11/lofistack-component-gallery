"use client";

import { useState } from "react";
import { PreviewFrame } from "@/components/site/PreviewFrame";
import { DataTableDemo } from "./Demo";

const TOGGLE =
  "inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-border bg-white px-3 text-xs font-medium text-muted transition hover:text-foreground has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand";

export function Preview() {
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [empty, setEmpty] = useState(false);
  const toggle = (label: string, v: boolean, set: (b: boolean) => void) => (
    <label className={TOGGLE}>
      <input type="checkbox" checked={v} onChange={(e) => set(e.target.checked)} className="size-4 accent-brand" />
      {label}
    </label>
  );
  return (
    <PreviewFrame note="select rows to see bulk actions" tools={<>{toggle("Loading", loading, setLoading)}{toggle("Error", failed, setFailed)}{toggle("Empty", empty, setEmpty)}</>}>
      {(key) => <DataTableDemo key={key} loading={loading} failed={failed} empty={empty} />}
    </PreviewFrame>
  );
}
