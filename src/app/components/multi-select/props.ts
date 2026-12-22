import type { PropDoc } from "@/components/site/ComponentPage";

export const PROPS: PropDoc[] = [
  { name: "label / value / onChange", type: "string / string[] / (values, options) => void", description: "Required. The selected values and the full option objects." },
  { name: "options", type: "{ value, label, group?, description?, avatar?, disabled? }[]", description: "Local options, ranked as you type (starts-with first). Groups get a Select all button." },
  { name: "onSearch", type: "(query) => Promise<Option[]>", description: "Remote search, debounced, with loading and error rows." },
  { name: "onCreate", type: "(text) => Option | string | null", description: "Turn typed or pasted text into an option. Return a string to show an error (\u201cNot a valid email\u201d)." },
  { name: "max / min / required", type: "number / number / boolean", description: "Limits with a live 3/8 counter and validation after the field is left." },
  { name: "collapseAfter", type: "number", default: "4", description: "Show \u201c+N more\u201d instead of every chip when the field isn't focused." },
  { name: "name", type: "string", description: "Adds hidden name[] inputs so it works in a plain <form> / FormData." },
  { name: "placeholder / hint / error", type: "string", description: "Empty text, help text and an external error message." },
  { name: "disabled / className", type: "boolean / string", description: "Turn it off; extra classes." },
];
