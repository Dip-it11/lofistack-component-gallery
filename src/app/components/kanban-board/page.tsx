import type { Metadata } from "next";
import { ComponentPage } from "@/components/site/ComponentPage";
import { loadComponentFiles } from "@/lib/loadComponentFiles";
import { getComponent } from "@/lib/registry";
import { componentMetadata } from "@/lib/site";
import { Preview } from "./Preview";
import { PROMPT } from "./prompt";
import { PROPS } from "./props";

const entry = getComponent("kanban-board")!;
const IMPORT_DIR = "src/components/kanban-board";

export const metadata: Metadata = componentMetadata(entry);

const USAGE = `"use client";
import { useState } from "react";
import { KanbanBoard, type KanbanCard } from "@/components/kanban-board";

const columns = [
  { id: "todo", title: "To do" },
  { id: "doing", title: "In progress", limit: 3 },
  { id: "done", title: "Done" },
];

export function Board({ initial }: { initial: KanbanCard[] }) {
  const [cards, setCards] = useState(initial);
  return (
    <KanbanBoard
      columns={columns}
      cards={cards}
      onChange={(next, move) => {
        setCards(next);
        if (move) fetch(\`/api/cards/\${move.cardId}\`, { method: "PATCH", body: JSON.stringify({ column: move.to, position: move.index }) });
      }}
      canMove={(card, to) => (to.id === "done" && !card.assignee ? "Assign someone first" : true)}
      onAddCard={(columnId, title) => ({ id: crypto.randomUUID(), columnId, title })}
    />
  );
}
`;

const FEATURES = [
  "Drag cards between and within columns with a placeholder showing where they'll land, and auto-scroll near the edges.",
  "Touch-friendly: drag from the grip so the board still scrolls, or use the ⋯ Move-to menu.",
  "Keyboard moving: focus the grip, Space to pick up, arrows to move, Space to drop, Esc to undo — all announced.",
  "Work-in-progress limits that turn red when exceeded, and canMove rules that block a move with a reason.",
  "Labels, priority bars, due dates that turn amber/red, comment counts and assignee avatars.",
  "Filter by text or by person, inline “Add card”, and no drag-and-drop library."
];

export default async function KanbanBoardPage() {
  const files = await loadComponentFiles(IMPORT_DIR, [{ name: "KanbanBoard.tsx" }, { name: "index.ts" }], USAGE);
  return (
    <ComponentPage
      entry={entry}
      files={files}
      importDir={IMPORT_DIR}
      preview={<Preview />}
      previewDescription="Drag cards between columns (In progress and Review have limits), try moving the unassigned “Write meta descriptions” card to Review, add a card, filter by a person, or use the grip and Space to move a card with the keyboard. On phones, swipe between columns and use ⋯ to move."
      codeDescription="Copy the two files into src/components/kanban-board — no extra packages needed beyond React and Tailwind CSS."
      setup={[
        ["Copy the files", "Create src/components/kanban-board and paste each file from the tabs below."],
        ["Keep cards in state", "Pass columns and cards; save the new list in onChange."],
        ["Add rules", "Use limit on columns and canMove for your workflow rules."],
      ]}
      prompt={PROMPT}
      props={PROPS}
      propsDescription="columns, cards and onChange are required — everything else is optional and typed."
      features={FEATURES}
    />
  );
}
