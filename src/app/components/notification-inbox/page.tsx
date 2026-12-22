import type { Metadata } from "next";
import { ComponentPage } from "@/components/site/ComponentPage";
import { loadComponentFiles } from "@/lib/loadComponentFiles";
import { getComponent } from "@/lib/registry";
import { componentMetadata } from "@/lib/site";
import { Preview } from "./Preview";
import { PROMPT } from "./prompt";
import { PROPS } from "./props";

const entry = getComponent("notification-inbox")!;
const IMPORT_DIR = "src/components/notification-inbox";

export const metadata: Metadata = componentMetadata(entry);

const USAGE = `"use client";
import { NotificationInbox, type InboxNotification } from "@/components/notification-inbox";

export function HeaderBell({ items, setItems }: { items: InboxNotification[]; setItems: (fn: (all: InboxNotification[]) => InboxNotification[]) => void }) {
  return (
    <NotificationInbox
      items={items}
      onMarkRead={(ids, read) => {
        setItems((all) => all.map((n) => (ids.includes(n.id) ? { ...n, read } : n)));
        fetch("/api/notifications/read", { method: "POST", body: JSON.stringify({ ids, read }) });
      }}
      onArchive={(ids) => setItems((all) => all.filter((n) => !ids.includes(n.id)))}
      onAction={async (item, action) => {
        const res = await fetch(\`/api/requests/\${item.id}/\${action}\`, { method: "POST" });
        if (!res.ok) throw new Error("Couldn't do that — try again.");
        setItems((all) => all.map((n) => (n.id === item.id ? { ...n, resolved: action === "approve" ? "Approved" : "Declined" } : n)));
      }}
      settingsHref="/settings/notifications"
    />
  );
}
// New notifications (websocket, polling, SSE): add them to items — the bell rings and screen readers hear it.
`;

const FEATURES = [
  "A bell with an unread badge that rings when something new arrives — and announces it to screen readers.",
  "Grouped by Today, Yesterday, This week and Earlier, with live “5m” times and tabs with unread counts.",
  "Mark read/unread, Mark all read and Archive on every item; clicking an item opens it and marks it read.",
  "Inline actions like Approve / Decline with a spinner, error message and a resolved state.",
  "Infinite loading of older notifications, empty states per tab, and an inline mode for a full notifications page.",
  "Esc and outside-click to close, arrow keys between items, reduced motion respected, no extra packages."
];

export default async function NotificationInboxPage() {
  const files = await loadComponentFiles(IMPORT_DIR, [{ name: "NotificationInbox.tsx" }, { name: "index.ts" }], USAGE);
  return (
    <ComponentPage
      entry={entry}
      files={files}
      importDir={IMPORT_DIR}
      preview={<Preview />}
      previewDescription="Click the bell. Approve or decline the access request, retry the failed deploy (it fails half the time), mark items read or archive them, switch tabs, and scroll to the end to load older ones. Below it is the same inbox in inline mode."
      codeDescription="Copy the two files into src/components/notification-inbox — no extra packages needed beyond React and Tailwind CSS."
      setup={[
        ["Copy the files", "Create src/components/notification-inbox and paste each file from the tabs below."],
        ["Keep items in state", "Load notifications from your API into state and pass them in."],
        ["Wire the callbacks", "Update state (and your server) in onMarkRead, onArchive and onAction."],
      ]}
      prompt={PROMPT}
      props={PROPS}
      propsDescription="Only items is required — everything else is optional and typed."
      features={FEATURES}
    />
  );
}
