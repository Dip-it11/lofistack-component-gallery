import type { Metadata } from "next";
import { ComponentPage } from "@/components/site/ComponentPage";
import { loadComponentFiles } from "@/lib/loadComponentFiles";
import { getComponent } from "@/lib/registry";
import { componentMetadata } from "@/lib/site";
import { Preview } from "./Preview";
import { PROMPT } from "./prompt";
import { PROPS } from "./props";

const entry = getComponent("testimonial-wall")!;
const IMPORT_DIR = "src/components/testimonial-wall";

export const metadata: Metadata = componentMetadata(entry);

const USAGE = `import { TestimonialWall, type Testimonial } from "@/components/testimonial-wall";

// Use real reviews you have permission to show, and link to the original where you can.
const reviews: Testimonial[] = [
  {
    id: "r1",
    quote: "They rebuilt our booking flow and bookings doubled within a month.",
    author: "Jordan Lee",
    company: "Your customer",
    rating: 5,
    source: "Google",
    sourceUrl: "https://g.page/your-business/review",
    date: "2026-11-02",
    tags: ["Websites"],
    highlight: "bookings doubled",
  },
];

export default function Reviews() {
  return <TestimonialWall testimonials={reviews} title="What our customers say" />;
}
`;

const FEATURES = [
  "A masonry wall (1 → 2 → 3 columns by container width) of review cards with stars, quote, author and source.",
  "An average rating with a 5→1 star breakdown — click a bar to filter by that rating.",
  "Topic chips, search with highlighted matches, and sort by most recent or highest rated.",
  "Long reviews clamp with Read more; a highlighted phrase in each quote; verified badges and links to the original review.",
  "“Show more” paging, gentle staggered entrance (off with reduced motion), and paper or ink variants.",
  "Real figure/blockquote/figcaption markup with star ratings readable by screen readers."
];

export default async function TestimonialWallPage() {
  const files = await loadComponentFiles(IMPORT_DIR, [{ name: "TestimonialWall.tsx" }, { name: "index.ts" }], USAGE);
  return (
    <ComponentPage
      entry={entry}
      files={files}
      importDir={IMPORT_DIR}
      preview={<Preview />}
      previewDescription="Click a star bar to filter by rating, pick a topic, search for “booking”, sort by highest rated, open a long review with Read more and load the rest with Show more. Toggle Dark for the ink variant. The reviews are fictional demo content."
      codeDescription="Copy the two files into src/components/testimonial-wall — no extra packages needed beyond React and Tailwind CSS."
      setup={[
        ["Copy the files", "Create src/components/testimonial-wall and paste each file from the tabs below."],
        ["Add your reviews", "Pass real, permissioned reviews with a rating, source and date where you have them."],
        ["Tag them", "Add tags (e.g. Websites, Support) to get topic filters for free."],
      ]}
      prompt={PROMPT}
      props={PROPS}
      propsDescription="Only testimonials is required — everything else is optional and typed."
      features={FEATURES}
    />
  );
}
