import { ogImage } from "@/lib/og";

/** Share image (1200×630) for link previews — exported as a real .png file. */
export const dynamic = "force-static";

export function GET() {
  return ogImage({ slug: "kaleidoscope-avatar-generator" });
}
