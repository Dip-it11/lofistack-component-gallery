"use client";

import { useState, type ReactNode } from "react";
import { CommandPalette, type CommandItem } from "@/components/command-palette";

const I = (d: ReactNode) => (
  <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {d}
  </svg>
);
const icons = {
  home: I(<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z" />),
  grid: I(<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" />),
  tag: I(<path d="M3 12V4h8l9 9-8 8zM7.5 7.5h.01" />),
  list: I(<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" />),
  moon: I(<path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z" />),
  link: I(<path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1" />),
  plus: I(<path d="M12 5v14M5 12h14" />),
  user: I(<path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20a8 8 0 0 1 16 0" />),
  gear: I(<path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />),
  card: I(<path d="M3 6h18v12H3zM3 10h18" />),
  key: I(<path d="M15 7a4 4 0 1 1-3.9 5H9v2H7v2H4v-3l6.1-6.1A4 4 0 0 1 15 7z" />),
  bell: I(<path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10 21h4" />),
  team: I(<path d="M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14.5a6.5 6.5 0 0 1 3.5 5.5" />),
  doc: I(<path d="M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6" />),
  bolt: I(<path d="M13 3 4 14h7l-1 7 9-11h-7z" />),
};

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

const ITEMS: CommandItem[] = [
  { id: "home", group: "Pages", title: "Dashboard", subtitle: "Overview of your workspace", icon: icons.home, shortcut: ["G", "D"], href: "/dashboard", preview: { description: "Your projects, recent activity and usage at a glance.", meta: [["Updated", "2 min ago"], ["Projects", "12"]] } },
  { id: "components", group: "Pages", title: "Components", subtitle: "Browse all 16 components", icon: icons.grid, shortcut: ["G", "C"], href: "/components", keywords: ["library", "ui"], preview: { description: "Every Lofistack component with live previews, code and prompts.", meta: [["Components", "16"], ["Newest", "Onboarding Form"]] } },
  { id: "pricing", group: "Pages", title: "Pricing", subtitle: "Plans and billing options", icon: icons.tag, href: "/pricing", keywords: ["plans", "cost", "upgrade"], preview: { description: "Free, Pro and Team plans — switch monthly or yearly.", meta: [["Pro", "$12 / month"], ["Team", "$39 / month"]] } },
  { id: "changelog", group: "Pages", title: "Changelog", subtitle: "What shipped this week", icon: icons.list, href: "/changelog", keywords: ["release", "new", "updates"] },
  {
    id: "theme",
    group: "Actions",
    title: "Toggle dark theme",
    subtitle: "Switch between light and dark",
    icon: icons.moon,
    shortcut: ["⇧", "D"],
    keywords: ["appearance", "mode", "night"],
    onSelect: () => wait(700),
    doneMessage: "Switched to dark theme",
    preview: { description: "Applies to this browser only. Your team keeps their own setting." },
  },
  { id: "copy", group: "Actions", title: "Copy page link", icon: icons.link, keywords: ["share", "url"], onSelect: () => wait(300), doneMessage: "Link copied to clipboard" },
  { id: "new", group: "Actions", title: "New project", subtitle: "Start from a template", icon: icons.plus, shortcut: ["N"], keywords: ["create", "add"], onSelect: () => wait(900), doneMessage: "Project “Untitled” created" },
  {
    id: "invite",
    group: "Actions",
    title: "Invite teammate…",
    subtitle: "Choose a role",
    icon: icons.team,
    keywords: ["add member", "share"],
    children: [
      { id: "invite-admin", title: "As Admin", subtitle: "Full access, including billing", icon: icons.key, onSelect: () => wait(600), doneMessage: "Invite link (Admin) copied" },
      { id: "invite-editor", title: "As Editor", subtitle: "Can edit projects", icon: icons.user, onSelect: () => wait(600), doneMessage: "Invite link (Editor) copied" },
      { id: "invite-viewer", title: "As Viewer", subtitle: "Read-only", icon: icons.user, onSelect: () => wait(600), doneMessage: "Invite link (Viewer) copied" },
    ],
  },
  { id: "fail", group: "Actions", title: "Export all data", subtitle: "Simulates a failed action", icon: icons.bolt, keywords: ["download", "backup"], onSelect: async () => { await wait(800); throw new Error("Export failed — the server is busy. Try again in a minute."); } },
  {
    id: "settings",
    group: "Settings",
    title: "Settings",
    subtitle: "Profile, billing, team and more",
    icon: icons.gear,
    keywords: ["preferences", "account"],
    children: [
      { id: "profile", group: "Account", title: "Profile", subtitle: "Name, avatar, email", icon: icons.user, href: "/settings/profile" },
      { id: "notifications", group: "Account", title: "Notifications", subtitle: "Email and push", icon: icons.bell, href: "/settings/notifications" },
      { id: "billing", group: "Workspace", title: "Billing", subtitle: "Plan, invoices, payment method", icon: icons.card, href: "/settings/billing", keywords: ["invoice", "payment", "card"], preview: { description: "You're on Pro (yearly). Next invoice on 1 Jan 2027.", meta: [["Plan", "Pro · yearly"], ["Next invoice", "$120.00"], ["Card", "•••• 4242"]] } },
      { id: "team", group: "Workspace", title: "Team members", subtitle: "6 people", icon: icons.team, href: "/settings/team" },
      { id: "api", group: "Workspace", title: "API keys", subtitle: "Create and revoke keys", icon: icons.key, href: "/settings/api", keywords: ["token", "developer"], disabled: false },
    ],
  },
  ...[
    ["ada", "Ada Okafor", "Head of Design · Lagos"],
    ["bruno", "Bruno Castell", "Frontend Engineer · Barcelona"],
    ["kenji", "Kenji Sato", "Motion Designer · Osaka"],
    ["maya", "Maya Cohen", "Engineering Manager · Toronto"],
  ].map(([id, name, sub]) => ({ id, group: "People", title: name, subtitle: sub, icon: icons.user, href: `/people/${id}`, keywords: ["team", "member"] })),
];

const DOCS = [
  ["Getting started", "Install and use your first component"],
  ["Theming with CSS variables", "Change colours, fonts and radius"],
  ["Accessibility checklist", "Keyboard, screen readers, reduced motion"],
  ["Using the command palette", "Hotkeys, nested pages and server results"],
  ["Billing FAQ", "Invoices, refunds and plan changes"],
  ["Error states guide", "Designing helpful failure messages"],
];

/** Fake docs search: ~600 ms, fails for "offline" so you can see the error state. */
async function searchDocs(q: string): Promise<CommandItem[]> {
  await wait(600);
  if (q.toLowerCase().includes("offline")) throw new Error("offline");
  const words = q.toLowerCase().split(/\s+/);
  return DOCS.filter(([t, s]) => words.some((w) => `${t} ${s}`.toLowerCase().includes(w)))
    .slice(0, 3)
    .map(([t, s]) => ({ id: `doc-${t}`, group: "From the docs", title: t, subtitle: s, icon: icons.doc, href: `/docs/${t.toLowerCase().replace(/\W+/g, "-")}` }));
}

export function CommandPaletteDemo() {
  const [last, setLast] = useState<string | null>(null);
  return (
    <div className="mx-auto max-w-2xl py-6">
      <p className="mb-3 text-sm text-[#5d5275]">
        Press <strong>⌘K</strong> (or <strong>Ctrl K</strong>) anywhere on this page, or click the search box.
      </p>
      <CommandPalette items={ITEMS} recentKey="lofistack-cmdk-demo" onSearch={searchDocs} onSelect={(it) => setLast(it.title)} onNavigate={() => {}} />
      <p className="mt-1 text-xs text-[#5d5275]">{last ? `Last chosen: ${last}` : "Tip: type “bill”, open Settings, or try “offline” to see the docs error state."}</p>
    </div>
  );
}
