/** The prompt that rebuilds this component — shown (and copyable) on the component page. */
export const PROMPT = `Build a reusable React command palette called <CommandPalette /> — a keyboard-first "⌘K" menu that lets people jump to pages, run actions and change settings from anywhere in an app.

## Stack
- Next.js (App Router) + React + TypeScript, styled with Tailwind CSS v4 (container queries).
- Client component ("use client"). Native <dialog> with showModal() — no headless-UI, cmdk or fuzzy-search libraries.
- Files: CommandPalette.tsx, fuzzy.ts (the matcher) and index.ts.

## Look (editorial, not cartoonish)
- White panel with a warm paper (#fbf8f1) footer and details panel, ink text #1d1430, Lofistack purple #351367 for the active row, focus rings and highlights.
- Large rounded corners, a soft deep shadow, a lightly blurred purple-ink backdrop.
- Small uppercase monospace group labels with wide letter spacing; a 2px purple bar marks the active row.
- Keyboard hints as small <kbd> keycaps (↑ ↓ move, ↵ select, esc close) and a result count in the footer.
- A trigger button styled like a search bar with a "⌘K" (or "Ctrl K" on Windows/Linux) hint.
- Opens with a quick scale-and-fade; reduced motion removes it.

## Data
CommandItem = { id, title, subtitle?, group?, keywords?, icon?, shortcut? (string[]), href?, onSelect? (may return a Promise), doneMessage?, keepOpen?, children? (CommandItem[] → nested page), preview? { description, meta: [label, value][], image }, disabled? }

## Props
items (required), open + onOpenChange (optional control), slashToOpen=false, showTrigger=true, placeholder, recentKey (localStorage key for recents), maxRecents=4, onSearch(query) => Promise<CommandItem[]> (remote results), onSelect(item), onNavigate(href, item) (default window.location.assign), className.

## Behaviour
1. Global ⌘K / Ctrl+K toggles the palette (and / when slashToOpen, ignored while typing in inputs). Focus goes to the input; on close it returns to the trigger.
2. fuzzy(query, text) → { score, indices } | null: a substring scores highest; otherwise letters must appear in order, with bonuses for word starts and consecutive runs. Match title, subtitle and keywords; highlight the matched letters with <mark>.
3. Search also looks inside nested children and shows them with a breadcrumb subtitle ("Settings · Billing"). Groups are ordered by their best score.
4. Empty query shows a Recent group (from localStorage) above the normal groups.
5. Items with children open a nested page: breadcrumb chips above the input; Backspace on an empty input goes back one level. Esc clears the search first, then goes back a level, then closes.
6. Async onSelect: show "Running…" on the row, then close and show a short "✓ doneMessage" status; if it throws, stay open and show "✕ error message" inside the palette.
7. onSearch is debounced for 2+ characters: a "From the docs" group with skeleton rows while loading, an error row with Retry, and the empty state "No results for …" when nothing matches.
8. A details panel (preview description, meta list, image) appears beside the list when the panel is at least @2xl wide.
9. Mouse hover only moves the active row after the pointer really moves (so typing never jumps the selection). Arrow keys wrap, Home/End jump, the active row scrolls into view.

## Accessibility
- Input is role="combobox" with aria-expanded, aria-controls and aria-activedescendant; the list is role="listbox" with role="option" rows and aria-selected.
- Group labels are announced; status messages use role="status" / role="alert".
- Respect prefers-reduced-motion; every control works by keyboard.

## Demo
Pages (Dashboard, Components, Pricing, Changelog), Actions (toggle dark theme with a delay, copy link, new project, Invite teammate with nested roles, "Export all data" that fails), Settings with nested Profile / Notifications / Billing / Team / API keys, People, and a fake docs search with 600 ms latency that fails for "offline".`;
