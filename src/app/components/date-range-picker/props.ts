import type { PropDoc } from "@/components/site/ComponentPage";

export const PROPS: PropDoc[] = [
  { name: "value / onChange", type: "DateRange | null / (range, { preset, compare }) => void", description: "Required. Dates are plain \"YYYY-MM-DD\" strings, so there are no timezone bugs. onChange runs on Apply." },
  { name: "presets", type: "RangePreset[] | false", default: "8 common ranges", description: "Today, Yesterday, Last 7/30/90 days, This month, Last month, Year to date \u2014 or your own, or none." },
  { name: "min / max", type: "string", description: "Earliest and latest selectable days." },
  { name: "maxDays", type: "number", description: "Longest allowed range (inclusive) \u2014 days further away are disabled while picking." },
  { name: "isDisabled", type: "(day) => boolean", description: "Block specific days such as holidays or booked nights." },
  { name: "allowDisabledInRange", type: "boolean", default: "true", description: "Set false for bookings, so a range can't span a blocked day." },
  { name: "compare", type: "boolean", default: "false", description: "Adds a Compare switch; onChange also gets the previous period of the same length." },
  { name: "weekStartsOn / locale", type: "0 | 1 / string", default: "1 / \"en-US\"", description: "First day of the week and the date language (typed dates follow it too)." },
  { name: "label / placeholder", type: "string", default: "\"Date range\"", description: "Field label and empty text." },
  { name: "today", type: "string", default: "the visitor's today", description: "Override today (tests, demos)." },
  { name: "align / className", type: "\"left\" | \"right\" / string", default: "\"left\"", description: "Popover alignment; extra classes." },
];
