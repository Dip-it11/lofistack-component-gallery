/** The prompt that rebuilds this component — shown (and copyable) on the component page. */
export const PROMPT = `Build a reusable, generic React data table called <DataTable<T> /> for real business records (invoices, orders, leads, users), with search, filters, sorting, selection, bulk actions and CSV export.

## Stack
- Next.js (App Router) + React + TypeScript, styled with Tailwind CSS v4 (container queries).
- Client component ("use client"). No table, grid or CSV libraries.
- Files: DataTable.tsx and index.ts.

## Look (editorial, not cartoonish)
- A rounded panel on warm paper (#fbf8f1) with very faint film grain; the table itself sits in a white rounded card.
- Ink text #1d1430, Lofistack purple #351367 for focus, active sort, selected rows (soft tint + 2px left bar) and the current page.
- Small uppercase monospace column headers with wide letter spacing, tabular numbers for money, hairline row rules.
- Toolbar: search with an icon, one filter button per facet column (badge with the count of chosen values), a "View" menu (show/hide columns + comfortable/compact density) and Export.
- A dark ink bulk-action bar appears above the table when rows are selected.

## Columns
DataTableColumn<T> = { id, header, value(row) (string | number | Date | boolean | null), cell?(row) => ReactNode, align?, width?, sortable?, searchable?, facet?, hideable?, defaultHidden?, summary?(rows) => ReactNode, csv?(row), primary? (card title on phones), wide? (full width in cards) }.

## Props
rows, columns, getRowId (required); title, description, noun [singular, plural], selectable=true, bulkActions, renderDetail(row), pageSizes=[10,25,50], initialPageSize, initialSort, storageKey, loading, error, onRetry, emptyState { title, description, action }, csvFilename, searchPlaceholder, onSelectionChange, className.

## Behaviour
1. Search (deferred with useDeferredValue) matches searchable columns. Facet menus list every distinct value with a live count that respects the search and the other filters; chosen values show as removable chips with "Clear all".
2. Click a header to sort ascending → descending → off; Shift-click adds a second sort (numbered). Blanks always sort last; strings compare with localeCompare numeric. Set aria-sort on the <th>.
3. Selection: row checkboxes, a header checkbox for the page (indeterminate when partial), and "Select all N" for every matching row. Ids of rows that no longer exist are dropped automatically.
4. Bulk actions receive the selected rows. run() may return a message, { message, undo } (show an Undo button for 8 s) or throw (show the error). Danger actions with confirm need a second click ("Confirm delete 3?").
5. Expandable rows via renderDetail, with aria-expanded / aria-controls.
6. Footer row with each column's summary (e.g. the total amount of all matching rows, not just the page).
7. Pagination: "11–20 of 248", rows-per-page select, numbered pages with ellipses (just "2 / 25" on narrow widths); clamp the page during render when results shrink.
8. Export CSV of the visible columns (selected rows if any, otherwise all matching rows) with a UTF-8 BOM for Excel, quoting, and protection against spreadsheet formula injection (prefix =, +, -, @ with ').
9. storageKey remembers hidden columns, density and page size (read after mount in a setTimeout, try/catch).
10. States: shimmer skeleton rows while loading, an error panel with Try again, an empty state, and "No invoices match …" with Clear filters.
11. Below the @2xl container width, render each row as a card: primary column as the title, the rest as a two-column label/value list, a Sort select and the same selection and details.

## Accessibility
Real <table> with <caption>, scope="col", aria-sort, labelled checkboxes, aria-live counts ("50 invoices, 3 selected"), role="status" / role="alert" notices, visible focus rings, reduced motion.

## Demo
248 seeded invoices (customer + email, status Paid / Pending / Overdue / Draft with "12d late", issued, due, method, amount with a total), an item breakdown in the detail row, and bulk actions Mark paid, Send reminder (fails if nothing is due) and Delete with Undo.`;
