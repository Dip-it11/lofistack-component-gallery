import type { Metadata } from "next";
import { ComponentPage } from "@/components/site/ComponentPage";
import { loadComponentFiles } from "@/lib/loadComponentFiles";
import { getComponent } from "@/lib/registry";
import { componentMetadata } from "@/lib/site";
import { Preview } from "./Preview";
import { PROMPT } from "./prompt";
import { PROPS } from "./props";

const entry = getComponent("wordmark-footer")!;
const IMPORT_DIR = "src/components/wordmark-footer";

export const metadata: Metadata = componentMetadata(entry);

const USAGE = `"use client";
import { WordmarkFooter } from "@/components/wordmark-footer";

export function SiteFooter() {
  return (
    <WordmarkFooter
      brand="LOFISTACK"
      columns={[
        { title: "Product", links: [{ label: "Components", href: "/components" }, { label: "Templates", href: "/templates", badge: "New" }] },
        { title: "Studio", links: [{ label: "About", href: "/about" }, { label: "Careers", href: "/careers", badge: "Hiring" }] },
      ]}
      newsletter={{
        title: "Notes from the studio, once a month.",
        onSubscribe: async (email) => {
          const res = await fetch("/api/subscribe", { method: "POST", body: JSON.stringify({ email }) });
          if (!res.ok) throw new Error("Couldn't subscribe — please try again.");
        },
      }}
      location={{ city: "Dhaka", timezone: "Asia/Dhaka", hours: [10, 19], days: [0, 1, 2, 3, 4] }}
      socials={[{ label: "GitHub", href: "https://github.com" }]}
      legal={[{ label: "Privacy", href: "/privacy" }, { label: "Terms", href: "/terms" }]}
    />
  );
}
`;

const FEATURES = [
  "A giant wordmark measured to run exactly edge to edge at any width, for any brand name or font.",
  "A soft gradient spotlight follows your cursor across the letters, and drifts on its own when you're not hovering (static with reduced motion).",
  "Newsletter form with every state — invalid email, sending, success and a server error with your own message.",
  "Link columns with New / Hiring badges and external-link arrows that fold into accessible accordions on phones.",
  "A live local clock with an open / closed badge for your studio's hours and days, plus a Back to top button.",
  "Ink (dark) and paper (light) variants, container-query layout and no extra packages.",
];

export default async function WordmarkFooterPage() {
  const files = await loadComponentFiles(IMPORT_DIR, [{ name: "WordmarkFooter.tsx" }, { name: "index.ts" }], USAGE);
  return (
    <ComponentPage
      entry={entry}
      files={files}
      importDir={IMPORT_DIR}
      preview={<Preview />}
      previewDescription="Move your cursor over the wordmark to light it up. Subscribe with a bad email, a good one, or already@lofistack.dev — then switch to Mobile to see the columns fold into accordions, and try the Paper toggle."
      codeDescription="Copy the two files into src/components/wordmark-footer — no extra packages needed beyond React and Tailwind CSS."
      setup={[
        ["Copy the files", "Create src/components/wordmark-footer and paste each file from the tabs below."],
        ["Add your links", "Pass your columns, brand name, socials and legal links."],
        ["Wire the newsletter", "Give onSubscribe your API call — throw an Error to show a message, or pass newsletter={false} to hide it."],
      ]}
      prompt={PROMPT}
      props={PROPS}
      propsDescription="Only columns is required — everything else is optional and typed."
      features={FEATURES}
    />
  );
}
