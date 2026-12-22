import type { Metadata } from "next";
import { ComponentPage } from "@/components/site/ComponentPage";
import { loadComponentFiles } from "@/lib/loadComponentFiles";
import { getComponent } from "@/lib/registry";
import { componentMetadata } from "@/lib/site";
import { Preview } from "./Preview";
import { PROMPT } from "./prompt";
import { PROPS } from "./props";

const entry = getComponent("multi-select")!;
const IMPORT_DIR = "src/components/multi-select";

export const metadata: Metadata = componentMetadata(entry);

const USAGE = `"use client";
import { useState } from "react";
import { MultiSelect } from "@/components/multi-select";

const EMAIL = /^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$/;

export function InviteField() {
  const [emails, setEmails] = useState<string[]>([]);
  return (
    <MultiSelect
      label="Invite people"
      name="invite"
      value={emails}
      onChange={setEmails}
      onSearch={(q) => fetch(\`/api/team?q=\${encodeURIComponent(q)}\`).then((r) => r.json())}
      onCreate={(t) => (EMAIL.test(t) ? { value: t, label: t } : "That email doesn't look right")}
      max={10}
      required
    />
  );
}
`;

const FEATURES = [
  "Chips inside the field, a listbox with checkmarks and groups, and Select all / Clear group per group.",
  "Local filtering ranked by relevance, plus debounced remote search with loading and error rows.",
  "Create your own options with validation, and paste a comma, semicolon or line separated list to add many at once.",
  "Keyboard: arrows to move, Enter to toggle, Backspace twice to remove the last chip, ← to walk the chips, Delete to remove.",
  "max/min/required with a live counter and messages, “+N more” collapsing, and hidden inputs for plain forms.",
  "Proper combobox / multiselect listbox ARIA with announcements for every add and remove."
];

export default async function MultiSelectPage() {
  const files = await loadComponentFiles(IMPORT_DIR, [{ name: "MultiSelect.tsx" }, { name: "index.ts" }], USAGE);
  return (
    <ComponentPage
      entry={entry}
      files={files}
      importDir={IMPORT_DIR}
      preview={<Preview />}
      previewDescription="Skills: pick from groups, use Select all, or type a new skill. Invite: search the team (“ma”), paste “a@b.com, c@d.com”, or type “error” to see a failed search. Labels: collapse to “+N more” when you click away. Save shows what a normal form submit would send."
      codeDescription="Copy the two files into src/components/multi-select — no extra packages needed beyond React and Tailwind CSS."
      setup={[
        ["Copy the files", "Create src/components/multi-select and paste each file from the tabs below."],
        ["Give it options", "Pass options for a fixed list, or onSearch for a server search (or both)."],
        ["Allow new values", "Add onCreate to accept typed or pasted values, returning a string to reject them."],
      ]}
      prompt={PROMPT}
      props={PROPS}
      propsDescription="label, value and onChange are required — everything else is optional and typed."
      features={FEATURES}
    />
  );
}
