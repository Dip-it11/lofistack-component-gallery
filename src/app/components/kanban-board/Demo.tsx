"use client";

import { useState } from "react";
import { KanbanBoard, type KanbanCard, type KanbanColumn } from "@/components/kanban-board";

const COLUMNS: KanbanColumn[] = [
  { id: "backlog", title: "Backlog", color: "#94a3b8" },
  { id: "todo", title: "To do", color: "#6366f1" },
  { id: "doing", title: "In progress", color: "#f59e0b", limit: 3 },
  { id: "review", title: "Review", color: "#ec4899", limit: 2 },
  { id: "done", title: "Done", color: "#10b981" },
];

const P = {
  asif: { name: "Asif Rahman", initials: "AR", color: "#351367" },
  priya: { name: "Priya Shah", initials: "PS", color: "#0f766e" },
  marco: { name: "Marco Ruiz", initials: "MR", color: "#b45309" },
  dana: { name: "Dana Kim", initials: "DK", color: "#be185d" },
};
const L = { design: { text: "Design", color: "#7c3aed" }, dev: { text: "Dev", color: "#2563eb" }, copy: { text: "Copy", color: "#0d9488" }, bug: { text: "Bug", color: "#e11d48" }, seo: { text: "SEO", color: "#ca8a04" } };

const day = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const seed = (): KanbanCard[] => [
  { id: "k1", columnId: "backlog", title: "Case study page for Brightline", labels: [L.copy, L.design], priority: "low" },
  { id: "k2", columnId: "backlog", title: "Add Spanish translations", labels: [L.copy], comments: 2 },
  { id: "k3", columnId: "todo", title: "Pricing page: annual toggle", description: "Show the 2 months free badge and update the FAQ.", labels: [L.dev], assignee: P.priya, due: day(4), priority: "medium" },
  { id: "k4", columnId: "todo", title: "Write meta descriptions for 12 pages", labels: [L.seo], due: day(6), priority: "low" },
  { id: "k5", columnId: "todo", title: "Checkout button overlaps on iPhone SE", labels: [L.bug], assignee: P.marco, due: day(1), priority: "urgent", comments: 4 },
  { id: "k6", columnId: "doing", title: "Booking widget: timezone selector", labels: [L.dev], assignee: P.asif, due: day(2), priority: "high", comments: 3 },
  { id: "k7", columnId: "doing", title: "Hero illustration v2", labels: [L.design], assignee: P.dana, due: day(-1), priority: "medium", comments: 6 },
  { id: "k8", columnId: "review", title: "Footer newsletter states", labels: [L.dev, L.design], assignee: P.asif, due: day(0), priority: "medium", comments: 1 },
  { id: "k9", columnId: "done", title: "Set up GitHub Pages deploy", labels: [L.dev], assignee: P.asif, due: day(-6) },
  { id: "k10", columnId: "done", title: "Brand colour tokens", labels: [L.design], assignee: P.dana, due: day(-9), comments: 2 },
];

let n = 100;

export function KanbanBoardDemo() {
  const [cards, setCards] = useState<KanbanCard[]>(seed);
  const [opened, setOpened] = useState<KanbanCard | null>(null);
  const [last, setLast] = useState<string>("");

  return (
    <div>
      <KanbanBoard
        columns={COLUMNS}
        cards={cards}
        onChange={(next, move) => {
          setCards(next);
          if (move) setLast(`onChange → ${move.cardId}: ${move.from} → ${move.to} at #${move.index + 1}`);
        }}
        canMove={(card, to) => (to.id === "review" && !card.assignee ? "Assign someone before moving a card to Review" : true)}
        onAddCard={(columnId, title) => ({ id: `k${n++}`, columnId, title })}
        onOpenCard={setOpened}
      />
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-black/65">
        {last && <span style={{ fontFamily: "ui-monospace, monospace" }}>{last}</span>}
        {opened && (
          <span>
            Opened: <span className="font-medium text-black/80">{opened.title}</span>
          </span>
        )}
      </div>
    </div>
  );
}
