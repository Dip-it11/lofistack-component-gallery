/** The prompt that rebuilds this component — shown (and copyable) on the component page. */
export const PROMPT = `Build a reusable React site footer called <WordmarkFooter /> whose centrepiece is a giant brand wordmark that runs edge to edge and lights up under the cursor.

## Stack
- Next.js (App Router) + React + TypeScript, styled with Tailwind CSS v4 (container queries).
- Client component ("use client"). CSS masks, gradients and requestAnimationFrame — no animation libraries.
- Files: WordmarkFooter.tsx and index.ts.

## Look (editorial, not cartoonish)
- A large rounded footer in deep ink (#120720-ish, very faint film grain, a soft Lofistack purple #351367 glow at the bottom) or a warm paper (#fbf8f1) variant.
- Top row: newsletter heading and description on the left, a pill-shaped email field with a Subscribe button on the right.
- Link columns with tiny uppercase monospace headings, optional "New" / "Hiring" badges and ↗ arrows for external links.
- The wordmark in a tall condensed display face (Bebas Neue) with tight line height, as two stacked layers: a faint outline layer, and a gradient layer (amber → coral → lilac on ink, purple → violet → coral on paper) revealed only inside a soft radial mask.
- Bottom bar: © year + name, legal links, a monospace "City · 3:04 PM · Studio open" badge with a green/grey dot, socials and a Back to top button.

## Props
columns (required: { title, links: { label, href, badge?, external? }[] }[]), brand="LOFISTACK", tagline, newsletter ({ title, description, placeholder, onSubscribe(email) } | false), location ({ city, timezone, hours? [open, close], days? 0–6 }), socials, legal, copyright, variant "ink" | "paper", backToTop=true, className.

## Behaviour
1. Fit the wordmark exactly to the available width for any brand or font: measure the text at a 100px reference size (offsetWidth, so parent transforms don't matter), scale to the padded width, and re-measure on resize (ResizeObserver) and when fonts finish loading. Put letter-spacing on the text itself so it scales with the font.
2. The mask centre follows the pointer through CSS variables set on a ref (no React re-render per move). When the pointer leaves, the spotlight drifts slowly by itself on a requestAnimationFrame loop. With reduced motion, show the gradient statically at reduced opacity.
3. Newsletter states: idle → "invalid" (bad email format) → "sending" (button shows Subscribing…, field disabled) → "done" (thank-you message) or "error" (show the thrown Error's message). Editing the field clears the message.
4. Columns sit in a grid on wide containers; below @md each column becomes an accordion (a button with aria-expanded and aria-controls, + / × icon), keeping a visible heading for wide layouts.
5. Live clock: render only on the client (no hydration mismatch), update every 20 seconds, and use Intl.DateTimeFormat formatToParts with the location's timezone to decide "Studio open" / "Studio closed" from hours and days.
6. Back to top scrolls smoothly (instantly with reduced motion).
7. Use grid columns of minmax(0, 1fr) so nothing overflows on narrow phones.

## Accessibility
- <footer> with an aria-label, <nav aria-label="Footer">, a labelled email input with aria-invalid and aria-describedby pointing to the message (role="status" / role="alert").
- The decorative wordmark is aria-hidden; the brand name still appears in text.

## Demo
Four columns (Product, Resources, Studio, Community), a Dhaka studio open 10:00–19:00 Sunday to Thursday, and a fake subscribe call where already@lofistack.dev returns "That email is already subscribed — check your inbox."`;
