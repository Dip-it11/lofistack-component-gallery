import type { PropDoc } from "@/components/site/ComponentPage";

export const PROPS: PropDoc[] = [
  { name: "columns", type: "FooterColumn[]", description: "Required. Link columns: { title, links: { label, href, badge?, external? }[] }. They sit side by side on wide screens and fold into accordions on phones." },
  { name: "brand", type: "string", default: '"LOFISTACK"', description: "The giant wordmark — it is measured and sized to run edge to edge for any length or font." },
  { name: "newsletter", type: "{ title?, description?, placeholder?, onSubscribe? } | false", description: "Newsletter block. onSubscribe(email) may return a Promise — throw an Error to show its message. Pass false to hide it." },
  { name: "tagline", type: "string", description: "Short line shown when there is no newsletter description." },
  { name: "location", type: "{ city, timezone, hours?, days? }", description: "Live local time plus an open / closed badge. hours = [open, close] in 24h, days = 0 (Sun) – 6 (Sat)." },
  { name: "socials", type: "{ label, href }[]", description: "Social links in the bottom bar (open in a new tab)." },
  { name: "legal", type: "{ label, href }[]", description: "Privacy, terms and similar links next to the copyright." },
  { name: "copyright", type: "string", description: "Name after © and the current year. Defaults to brand." },
  { name: "variant", type: '"ink" | "paper"', default: '"ink"', description: "Deep ink (dark) or warm paper (light) styling." },
  { name: "backToTop", type: "boolean", default: "true", description: "Show the Back to top button (smooth, or instant with reduced motion)." },
  { name: "className", type: "string", description: "Extra classes for the footer." },
];
