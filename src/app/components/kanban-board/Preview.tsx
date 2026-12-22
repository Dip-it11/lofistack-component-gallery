"use client";

import { PreviewFrame } from "@/components/site/PreviewFrame";
import { KanbanBoardDemo } from "./Demo";

export function Preview() {
  return <PreviewFrame note="drag cards, or use the grip + Space with the keyboard">{(key) => <KanbanBoardDemo key={key} />}</PreviewFrame>;
}
