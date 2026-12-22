import type { PropDoc } from "@/components/site/ComponentPage";

export const PROPS: PropDoc[] = [
  { name: "columns", type: "{ id, title, limit?, color? }[]", description: "Required. The columns, in order. limit is the work-in-progress limit." },
  { name: "cards", type: "KanbanCard[]", description: "Required. { id, columnId, title, description?, labels?, assignee?, due?, priority?, comments? }. Array order = order in each column." },
  { name: "onChange", type: "(cards, move?) => void", description: "Required. The new card list after a move or add, plus { cardId, from, to, index }." },
  { name: "canMove", type: "(card, toColumn) => true | string", description: "Block a move with a reason, e.g. \u201cAssign someone before Review\u201d." },
  { name: "onAddCard", type: "(columnId, title) => KanbanCard | Promise<KanbanCard>", description: "Shows \u201cAdd card\u201d in each column." },
  { name: "onOpenCard", type: "(card) => void", description: "Clicking a card title \u2014 open your details drawer." },
  { name: "today", type: "string", default: "the visitor's today", description: "Override today for due-date colours." },
  { name: "className", type: "string", description: "Extra classes." },
];
