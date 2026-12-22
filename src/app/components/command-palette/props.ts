import type { PropDoc } from "@/components/site/ComponentPage";

export const PROPS: PropDoc[] = [
  { name: "items", type: "CommandItem[]", description: "Required. Commands: { id, title, subtitle?, group?, keywords?, icon?, shortcut?, href?, onSelect?, doneMessage?, keepOpen?, children?, preview?, disabled? }. Items with children open a nested page; onSelect may return a Promise (Running… → done / error)." },
  { name: "open", type: "boolean", description: "Control the open state yourself (pair with onOpenChange). Leave it out and ⌘K / Ctrl+K handles everything." },
  { name: "onOpenChange", type: "(open: boolean) => void", description: "Called whenever the palette opens or closes." },
  { name: "onSearch", type: "(query: string) => Promise<CommandItem[]>", description: "Remote results (docs, records…), debounced, with a loading skeleton, error state and Retry." },
  { name: "onNavigate", type: "(href: string, item: CommandItem) => void", description: "Handle href items with your router (e.g. router.push). Defaults to location.assign." },
  { name: "onSelect", type: "(item: CommandItem) => void", description: "Called for every selected item — handy for analytics." },
  { name: "recentKey", type: "string", description: "localStorage key; when set, recently used commands appear in a Recent group." },
  { name: "maxRecents", type: "number", default: "4", description: "How many recent commands to remember." },
  { name: "slashToOpen", type: "boolean", default: "false", description: "Also open with the / key (ignored while typing in a field)." },
  { name: "showTrigger", type: "boolean", default: "true", description: "Render the search-bar trigger button with its ⌘K hint." },
  { name: "placeholder", type: "string", default: '"Search pages, actions, people…"', description: "Input placeholder." },
  { name: "className", type: "string", description: "Extra classes for the trigger button." },
];
