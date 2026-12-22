"use client";

import { useEffect, useRef, useState } from "react";
import { NotificationInbox, type InboxNotification } from "@/components/notification-inbox";

const MIN = 60_000;
const ago = (m: number) => new Date(Date.now() - m * MIN).toISOString();

function seed(): InboxNotification[] {
  return [
    { id: "n1", actor: "Priya Shah", title: "mentioned you in Invoice INV-2041", body: "@Asif can you confirm the line items before I send this today?", createdAt: ago(4), read: false, category: "mention", avatar: "PS" },
    { id: "n2", actor: "Marco Ruiz", title: "requested access to the Q1 Roadmap", createdAt: ago(26), read: false, category: "requests", avatar: "MR", actions: [{ id: "approve", label: "Approve", tone: "primary" }, { id: "decline", label: "Decline" }] },
    { id: "n3", actor: "Stripe", title: "payout of $4,280.00 is on its way", body: "Expected in your bank account on Thursday.", createdAt: ago(95), read: false, category: "billing", avatar: "$" },
    { id: "n4", actor: "Dana Kim", title: "replied to your comment on Homepage v3", body: "Agreed — let's move the testimonials above the pricing table.", createdAt: ago(60 * 5), read: true, category: "mention", avatar: "DK" },
    { id: "n5", actor: "Build bot", title: "deploy to production failed on main", body: "Step “npm run build” exited with code 1.", createdAt: ago(60 * 26), read: false, category: "system", avatar: "⚙", actions: [{ id: "retry", label: "Retry deploy", tone: "primary" }, { id: "logs", label: "View logs" }] },
    { id: "n6", actor: "Leo Park", title: "invited you to the Brand Refresh project", createdAt: ago(60 * 30), read: true, category: "requests", avatar: "LP", resolved: "Accepted" },
    { id: "n7", actor: "Security", title: "new sign-in from Chrome on Windows · Dhaka", createdAt: ago(60 * 52), read: true, category: "system", avatar: "🔒" },
    { id: "n8", actor: "Amara Okafor", title: "assigned you “Fix checkout spacing”", createdAt: ago(60 * 24 * 3), read: true, category: "tasks", avatar: "AO" },
  ];
}

const OLDER: InboxNotification[] = Array.from({ length: 6 }, (_, i) => ({
  id: `old${i}`,
  actor: ["Ops", "Priya Shah", "Billing", "Dana Kim", "Marco Ruiz", "Security"][i],
  title: ["weekly report is ready", "shared “Pricing experiments” with you", "invoice INV-1990 was paid", "completed “Update hero copy”", "left a comment on Sprint 14", "password was changed"][i],
  createdAt: new Date(Date.now() - (60 * 24 * (9 + i * 3)) * MIN).toISOString(),
  read: true,
  category: ["system", "mention", "billing", "tasks", "mention", "system"][i],
  avatar: ["OP", "PS", "$", "DK", "MR", "🔒"][i],
}));

const LIVE = [
  { actor: "Jonah Bell", title: "commented on Landing page brief", body: "Love the new hero — can we try a darker variant?", category: "mention", avatar: "JB" },
  { actor: "Stripe", title: "new subscription: Pro (yearly) · $348", category: "billing", avatar: "$" },
  { actor: "Rina Sato", title: "requested a review on PR #214", category: "requests", avatar: "RS", actions: [{ id: "approve", label: "Approve", tone: "primary" as const }, { id: "decline", label: "Request changes" }] },
];

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export function NotificationInboxDemo({ live = true }: { live?: boolean }) {
  const [items, setItems] = useState<InboxNotification[]>(seed);
  const [older, setOlder] = useState(true);
  const [opened, setOpened] = useState<string | null>(null);
  const n = useRef(0);

  useEffect(() => {
    if (!live) return;
    const iv = setInterval(() => {
      const t = LIVE[n.current % LIVE.length];
      n.current++;
      setItems((all) => [{ ...t, id: `live${n.current}`, createdAt: new Date().toISOString(), read: false }, ...all]);
    }, 9000);
    return () => clearInterval(iv);
  }, [live]);

  const handlers = {
    onMarkRead: (ids: string[], read: boolean) => setItems((all) => all.map((i) => (ids.includes(i.id) ? { ...i, read } : i))),
    onArchive: (ids: string[]) => setItems((all) => all.filter((i) => !ids.includes(i.id))),
    onAction: async (item: InboxNotification, action: string) => {
      await wait(700);
      if (action === "retry" && !item.resolved && Math.random() < 0.5) throw new Error("Deploy is still failing — check the logs.");
      const result = { approve: "Approved", decline: item.id.startsWith("live") ? "Changes requested" : "Declined", retry: "Deploy succeeded", logs: "Opened logs" }[action] ?? "Done";
      setItems((all) => all.map((i) => (i.id === item.id ? { ...i, resolved: result, read: true } : i)));
    },
    onOpen: (item: InboxNotification) => setOpened(`${item.actor ?? ""} ${item.title}`),
    hasMore: older,
    onLoadMore: async () => {
      await wait(900);
      setItems((all) => [...all, ...OLDER]);
      setOlder(false);
    },
    tabs: [
      { id: "all", label: "All", filter: () => true },
      { id: "unread", label: "Unread", filter: (x: InboxNotification) => !x.read },
      { id: "mentions", label: "Mentions", filter: (x: InboxNotification) => x.category === "mention" },
      { id: "requests", label: "Requests", filter: (x: InboxNotification) => x.category === "requests" },
    ],
    settingsHref: "#notification-settings",
  };

  return (
    <div className="grid gap-6 @container">
      {/* app bar with the bell */}
      <div className="flex items-center justify-between rounded-2xl border border-black/10 bg-white px-4 py-3">
        <div className="flex items-center gap-2.5">
          <span className="grid size-8 place-items-center rounded-lg bg-[#351367] text-xs font-bold text-white">L</span>
          <span className="text-sm font-semibold">Lofistack workspace</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden text-xs text-black/65 @md:inline">{live ? "A new notification arrives every 9 s" : "Live updates off"}</span>
          <NotificationInbox items={items} {...handlers} />
        </div>
      </div>
      {opened && (
        <p className="-mt-3 text-xs text-black/65">
          Opened: <span className="font-medium text-black/80">{opened}</span>
        </p>
      )}
      {/* the same inbox, inline (e.g. a /notifications page) */}
      <div>
        <p className="mb-2 text-[10px] font-semibold tracking-[0.18em] text-black/65 uppercase">Inline mode · for a full notifications page</p>
        <div className="h-[30rem]">
          <NotificationInbox inline title="All notifications" items={items} {...handlers} />
        </div>
      </div>
    </div>
  );
}
