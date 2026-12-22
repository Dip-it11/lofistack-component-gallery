import { ogImage } from "@/lib/og";

/** Share image (1200×630) for link previews — exported as a real .png file. */
export const dynamic = "force-static";

export function GET() {
  return ogImage({ title: "Component Gallery", eyebrow: "90 Day Build Challenge · Track A", subtitle: "Reusable, accessible React components — two new ones every week, each with a live preview, its code, the prompt and the agent log behind it." });
}
