"use client";

import { useState } from "react";
import { MultiSelect, type MultiSelectOption } from "@/components/multi-select";

const SKILLS: MultiSelectOption[] = [
  ...["UI design", "UX research", "Branding", "Illustration", "Motion design"].map((l) => ({ value: l.toLowerCase().replace(/\s+/g, "-"), label: l, group: "Design" })),
  ...["React", "Next.js", "TypeScript", "Tailwind CSS", "Node.js", "PostgreSQL", "GraphQL"].map((l) => ({ value: l.toLowerCase().replace(/[\s.]+/g, "-"), label: l, group: "Development" })),
  ...["SEO", "Copywriting", "Email marketing", "Paid ads", "Analytics"].map((l) => ({ value: l.toLowerCase().replace(/\s+/g, "-"), label: l, group: "Marketing" })),
  { value: "cobol", label: "COBOL", group: "Development", description: "Not hiring for this one", disabled: true },
];

const PEOPLE = [
  ["Priya Shah", "priya@lofistack.dev", "PS", "Design lead"],
  ["Marco Ruiz", "marco@lofistack.dev", "MR", "Frontend"],
  ["Dana Kim", "dana@lofistack.dev", "DK", "Illustrator"],
  ["Leo Park", "leo@lofistack.dev", "LP", "Backend"],
  ["Amara Okafor", "amara@lofistack.dev", "AO", "Marketing"],
  ["Jonah Bell", "jonah@lofistack.dev", "JB", "Support"],
  ["Rina Sato", "rina@lofistack.dev", "RS", "QA"],
  ["Tomás Silva", "tomas@lofistack.dev", "TS", "Product"],
].map(([name, email, initials, role]) => ({ value: email, label: name, avatar: initials, description: `${role} · ${email}` }));

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

async function searchPeople(q: string) {
  await wait(400);
  if (q.toLowerCase() === "error") throw new Error("offline");
  const s = q.toLowerCase();
  return PEOPLE.filter((p) => p.label.toLowerCase().includes(s) || p.value.includes(s));
}

export function MultiSelectDemo() {
  const [skills, setSkills] = useState<string[]>(["react", "typescript", "ui-design"]);
  const [invite, setInvite] = useState<string[]>([]);
  const [tags, setTags] = useState<string[]>(["urgent"]);
  const [sent, setSent] = useState<string | null>(null);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        setSent(JSON.stringify({ skills: data.getAll("skills[]"), invite: data.getAll("invite[]"), tags: data.getAll("tags[]") }));
      }}
      className="mx-auto grid max-w-xl gap-6 rounded-[1.5rem] border border-black/10 bg-white p-5 sm:p-7"
    >
      <MultiSelect
        label="Skills"
        name="skills"
        value={skills}
        onChange={setSkills}
        options={SKILLS}
        max={8}
        min={2}
        required
        onCreate={(t) => (t.length < 2 ? null : { value: t.toLowerCase().replace(/\s+/g, "-"), label: t, group: "Other" })}
        hint="Pick 2–8. Can't find one? Type it and press Enter."
      />
      <MultiSelect
        label="Invite teammates"
        name="invite"
        value={invite}
        onChange={setInvite}
        onSearch={searchPeople}
        max={5}
        placeholder="Name or email — or paste a list of emails"
        onCreate={(t) => (EMAIL.test(t) ? { value: t.toLowerCase(), label: t.toLowerCase(), avatar: "@", description: "Invite by email" } : t.includes("@") ? "That email doesn't look right" : null)}
        hint="Searches the team (try “ma”). Paste “a@b.com, c@d.com” to add several. Type “error” to see a failed search."
      />
      <MultiSelect
        label="Labels"
        name="tags"
        value={tags}
        onChange={setTags}
        options={["urgent", "bug", "feature", "design", "copy", "needs-review", "blocked", "quick-win"].map((t) => ({ value: t, label: t }))}
        collapseAfter={3}
        onCreate={(t) => ({ value: t.toLowerCase().replace(/\s+/g, "-"), label: t.toLowerCase().replace(/\s+/g, "-") })}
      />
      <div className="flex items-center gap-3">
        <button type="submit" className="h-10 rounded-xl bg-[#351367] px-5 text-sm font-semibold text-white hover:brightness-125">
          Save
        </button>
        {sent && (
          <code className="min-w-0 truncate text-[11px] text-black/65" title={sent}>
            FormData → {sent}
          </code>
        )}
      </div>
    </form>
  );
}
