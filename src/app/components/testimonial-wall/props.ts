import type { PropDoc } from "@/components/site/ComponentPage";

export const PROPS: PropDoc[] = [
  { name: "testimonials", type: "Testimonial[]", description: "Required. { id, quote, author, role?, company?, avatar?, rating?, source?, sourceUrl?, date?, tags?, verified?, highlight? }." },
  { name: "eyebrow / title / description", type: "string", default: "\"Testimonials\" / \"What our customers say\"", description: "Heading text." },
  { name: "pageSize", type: "number", default: "9", description: "Cards shown before \u201cShow more\u201d." },
  { name: "summary", type: "boolean", default: "true", description: "Average rating, star breakdown (click to filter), topic chips, search and sort." },
  { name: "variant", type: "\"paper\" | \"ink\"", default: "\"paper\"", description: "Warm paper or deep ink (dark) styling." },
  { name: "locale / className", type: "string", default: "\"en-US\"", description: "Date format and extra classes." },
];
