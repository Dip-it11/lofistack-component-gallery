import type { PropDoc } from "@/components/site/ComponentPage";

export const PROPS: PropDoc[] = [
  { name: "items", type: "InboxNotification[]", description: "Required. { id, actor?, title, body?, createdAt, read, category?, avatar?, icon?, href?, actions?, resolved? }. Keep them in your state or store." },
  { name: "onMarkRead", type: "(ids, read) => void", description: "Mark one, several or all as read (or unread)." },
  { name: "onArchive", type: "(ids) => void", description: "Shows an archive button on each item." },
  { name: "onAction", type: "(item, actionId) => Promise<string | void>", description: "Runs an inline button such as Approve. Throw an Error to show it under the item; set item.resolved to replace the buttons." },
  { name: "onOpen", type: "(item) => void", description: "Clicking an item (it's also marked read)." },
  { name: "hasMore / onLoadMore", type: "boolean / () => Promise<void>", description: "Infinite loading of older notifications when you scroll to the end." },
  { name: "tabs", type: "{ id, label, filter(item) }[]", default: "All \u00b7 Unread \u00b7 Mentions", description: "Tabs across the top; unread counts are shown automatically." },
  { name: "inline", type: "boolean", default: "false", description: "Render just the panel (for a full /notifications page) instead of the bell + popover." },
  { name: "title / settingsHref", type: "string", default: "\"Notifications\"", description: "Heading and an optional link for the gear icon." },
  { name: "markReadOnOpen", type: "boolean", default: "false", description: "Mark everything read as soon as the bell is opened." },
  { name: "align / className", type: "\"left\" | \"right\" / string", default: "\"right\"", description: "Which side the popover lines up with; extra classes." },
];
