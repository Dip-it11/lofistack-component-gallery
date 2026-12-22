import type { PropDoc } from "@/components/site/ComponentPage";

export const PROPS: PropDoc[] = [
  { name: "service", type: "{ name, duration, host?, hostInitials?, price?, location?, description? }", description: "Required. What's being booked; duration is in minutes." },
  { name: "getSlots", type: "(day, timeZone) => Promise<{ start }[]>", description: "Required. Free start times (ISO instants) for one day in the visitor's timezone." },
  { name: "onBook", type: "(slot, details, timeZone) => Promise<{ reference? } | void>", description: "Required. Create the booking. Throw an Error (e.g. \u201cThat time was just taken\u201d) to show it \u2014 slots refresh automatically." },
  { name: "getMonthAvailability", type: "(month, timeZone) => Promise<Record<day, count>>", description: "Free slots per day \u2014 greys out full days and enables \u201cJump to next available\u201d." },
  { name: "timeZone / timeZones", type: "string / string[]", default: "the browser's", description: "Visitor timezone and the options in the selector." },
  { name: "maxDaysAhead", type: "number", default: "60", description: "How far ahead people can book." },
  { name: "askPhone", type: "boolean", default: "false", description: "Adds an optional phone field." },
  { name: "weekStartsOn / locale", type: "0 | 1 / string", default: "1 / \"en-US\"", description: "Calendar layout and language; 12h/24h toggle starts from the locale." },
  { name: "className", type: "string", description: "Extra classes." },
];
