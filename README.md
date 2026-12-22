# Lofistack Component Gallery

Reusable, accessible React components for the **90 Day Build Challenge — Track A** — every week's components and agent logs in one repo.

Live: https://dip-it11.github.io/lofistack-component-gallery/

- **Stack:** Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4
- **Output:** fully static export (`out/`) — host on Cloudflare Pages, Netlify, Vercel or GitHub Pages
- Every component lives at its own route: `/components/<slug>/`, with a live preview, props playground and copy-ready code.

## Components

| Component | Route |
| --- | --- |
| Week 1 · 01 — Cat Reveal Hero: a cat walks in, reveals the company name and sits down | `/components/cat-reveal-hero/` |
| Week 1 · 02 — Vinyl Player Card: a lofi music card with a spinning record, tonearm and a live-generated beat | `/components/vinyl-player-card/` |
| Week 2 · 01 — Radio Tuner Pricing: a pricing section you tune like a retro radio | `/components/radio-tuner-pricing/` |
| Week 2 · 02 — Typewriter Contact Form: a contact form typed onto paper, sent as a flying envelope | `/components/typewriter-contact-form/` |
| Week 3 · 01 — Elevator Panel Navbar: a sticky navbar with a floor dial, direction lamps and elevator doors | `/components/elevator-panel-navbar/` |
| Week 3 · 02 — Film Projector Lightbox: a film-strip gallery that opens on a flickering projector screen | `/components/film-projector-lightbox/` |
| Week 4 · 01 — Receipt Printer Toasts: notifications that print out of a thermal printer and tear off | `/components/receipt-printer-toasts/` |
| Week 4 · 02 — Filing Cabinet FAQ: an accordion of drawers you pull open to read the answers | `/components/filing-cabinet-faq/` |
| Week 5 · 01 — Answering Machine Voice Recorder: record voice messages after the beep on a tape answering machine | `/components/answering-machine-recorder/` |
| Week 5 · 02 — Rolodex Team Directory: a 3D card wheel of your team you spin, search and flip | `/components/rolodex-team-directory/` |
| Week 6 · 01 — Light Table Slide Sorter: drag-and-drop photo ordering on a glowing light box with a loupe | `/components/light-table-slide-sorter/` |
| Week 6 · 02 — Kaleidoscope Avatar Generator: a unique, repeatable kaleidoscope avatar from any name | `/components/kaleidoscope-avatar-generator/` |
| Week 7 · 01 — Rolling-Digit Stats Band: landing-page numbers that roll in like mechanical counters, with trends and live updates | `/components/rolling-stats-band/` |
| Week 7 · 02 — Multi-step Onboarding Form: a configurable setup flow with validation, review, drafts and submit states | `/components/onboarding-flow/` |
| Week 8 · 01 — ⌘K Command Palette: keyboard-first fuzzy search across pages, actions and settings, with recents and nested menus | `/components/command-palette/` |
| Week 8 · 02 — Big-Wordmark Footer: a giant cursor-lit wordmark, newsletter states, accordion columns and a live studio clock | `/components/wordmark-footer/` |
| Week 9 · 01 — Data Table: search, filters, multi-sort, bulk actions with undo, totals, CSV export and mobile cards | `/components/data-table/` |
| Week 9 · 02 — Smart File Uploader: drag/paste/browse, validation, photo shrinking, progress, cancel/retry and an XHR uploader | `/components/file-uploader/` |
| Week 10 · 01 — Notification Inbox: bell + grouped inbox with tabs, inline actions, live arrivals and infinite loading | `/components/notification-inbox/` |
| Week 10 · 02 — Date Range Picker: two-month picker with presets, typed dates, limits and compare-to-previous | `/components/date-range-picker/` |
| Week 11 · 01 — Booking Slot Picker: availability calendar, timezone-aware slots, details form and add-to-calendar | `/components/booking-slot-picker/` |
| Week 11 · 02 — Kanban Board: drag and drop, WIP limits, move rules, filters and keyboard moving | `/components/kanban-board/` |
| Week 12 · 01 — Multi-select Combobox: chips, groups, async search, create and paste-a-list | `/components/multi-select/` |
| Week 12 · 02 — Testimonial Wall: masonry reviews with rating summary, filters, search and paging | `/components/testimonial-wall/` |

## Develop

```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # static site in ./out
```

## Deploy to GitHub Pages

The repo includes `.github/workflows/deploy.yml`, which builds the site and publishes it on every push to `main`.

1. Repo **Settings → Pages → Build and deployment → Source: GitHub Actions**.
2. Push to `main` (or run the workflow from the **Actions** tab).
3. The site appears at `https://<user>.github.io/<repo>/` — component pages at `/components/<slug>/`.

The workflow sets `NEXT_PUBLIC_BASE_PATH=/<repo>` automatically (empty for `<user>.github.io` repos).

## Other hosts

`npm run build` writes a static site to `out/` that also works on Cloudflare Pages, Netlify or Vercel (leave `NEXT_PUBLIC_BASE_PATH` unset).

## Adding a component

1. Build it in `src/components/<slug>/` with typed props.
2. Register it in `src/lib/registry.ts`.
3. Create `src/app/components/<slug>/page.tsx` (preview + playground + code).

## Agent logs

The weekly Track B agent logs live in `src/lib/agent-logs.ts` and show on the home page next to each week's components.
