import type { Metadata } from "next";
import { ComponentPage } from "@/components/site/ComponentPage";
import { loadComponentFiles } from "@/lib/loadComponentFiles";
import { getComponent } from "@/lib/registry";
import { componentMetadata } from "@/lib/site";
import { Preview } from "./Preview";
import { PROMPT } from "./prompt";
import { PROPS } from "./props";

const entry = getComponent("command-palette")!;
const IMPORT_DIR = "src/components/command-palette";

export const metadata: Metadata = componentMetadata(entry);

const USAGE = `"use client";
import { useRouter } from "next/navigation";
import { CommandPalette, type CommandItem } from "@/components/command-palette";

const items: CommandItem[] = [
  { id: "home", title: "Dashboard", group: "Pages", href: "/dashboard" },
  { id: "pricing", title: "Pricing", group: "Pages", href: "/pricing", keywords: ["plans", "billing"] },
  {
    id: "theme", title: "Toggle dark theme", group: "Actions", shortcut: ["⇧", "D"],
    onSelect: async () => { document.documentElement.classList.toggle("dark"); },
    doneMessage: "Theme switched",
  },
  {
    id: "settings", title: "Settings", group: "Settings",
    children: [
      { id: "profile", title: "Profile", href: "/settings/profile" },
      { id: "billing", title: "Billing", href: "/settings/billing" },
    ],
  },
];

export function SiteSearch() {
  const router = useRouter();
  return (
    <CommandPalette
      items={items}
      recentKey="my-app-cmdk"
      onNavigate={(href) => router.push(href)}
      onSearch={async (q) => {
        const res = await fetch(\`/api/search?q=\${encodeURIComponent(q)}\`);
        return res.json(); // CommandItem[]
      }}
    />
  );
}
`;

const FEATURES = [
  "Opens anywhere with ⌘K / Ctrl+K (optionally /) as a native modal dialog — focus is trapped, Esc closes and focus returns to where you were.",
  "Fuzzy search that forgives typos and skipped letters, ranks word starts higher, highlights matched letters and also searches inside nested menus.",
  "Recently used commands, grouped results and a details panel for the selected item on wider screens.",
  "Nested pages with breadcrumbs — Backspace on an empty search goes back a level.",
  "Async actions show Running… then a ✓ or ✕ message; remote results get a loading skeleton, an error with Retry and an empty state.",
  "Full combobox / listbox keyboard and screen-reader support; fits phone screens, and reduced motion is respected.",
];

export default async function CommandPalettePage() {
  const files = await loadComponentFiles(IMPORT_DIR, [{ name: "CommandPalette.tsx" }, { name: "fuzzy.ts" }, { name: "index.ts" }], USAGE);
  return (
    <ComponentPage
      entry={entry}
      files={files}
      importDir={IMPORT_DIR}
      preview={<Preview />}
      previewDescription="Press ⌘K / Ctrl+K (or click the search bar) and type — try “bill”, open Settings, run “dark”, or “Export all data” to see an error. Type “offline” to see a failed docs search, then reopen to find your recents."
      codeDescription="Copy the three files into src/components/command-palette — no extra packages needed beyond React and Tailwind CSS."
      setup={[
        ["Copy the files", "Create src/components/command-palette and paste each file from the tabs below."],
        ["Describe your commands", "Pass items with a group and either an href, an onSelect function or nested children."],
        ["Mount it once", "Render <CommandPalette /> in your layout or header — the ⌘K shortcut works on every page."],
      ]}
      prompt={PROMPT}
      props={PROPS}
      propsDescription="Only items is required — everything else is optional and typed."
      features={FEATURES}
    />
  );
}
