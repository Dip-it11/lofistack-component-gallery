import { ogImage } from "@/lib/og";
import { COMPONENTS } from "@/lib/registry";

/** Share image (1200×630) for link previews — exported as a real .png file. */
export const dynamic = "force-static";

export function GET() {
  return ogImage({ title: "All components", eyebrow: `${COMPONENTS.length} components`, subtitle: "Every component, week by week — each with a live preview, copyable code and the prompt behind it." });
}
