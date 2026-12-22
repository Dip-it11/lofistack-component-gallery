import type { Metadata } from "next";
import { ComponentPage } from "@/components/site/ComponentPage";
import { loadComponentFiles } from "@/lib/loadComponentFiles";
import { getComponent } from "@/lib/registry";
import { componentMetadata } from "@/lib/site";
import { Preview } from "./Preview";
import { PROMPT } from "./prompt";
import { PROPS } from "./props";

const entry = getComponent("data-table")!;
const IMPORT_DIR = "src/components/data-table";

export const metadata: Metadata = componentMetadata(entry);

const USAGE = `"use client";
import { DataTable, type DataTableColumn } from "@/components/data-table";

type Order = { id: string; customer: string; status: "Paid" | "Pending" | "Refunded"; placed: Date; total: number };

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

const columns: DataTableColumn<Order>[] = [
  { id: "id", header: "Order", value: (o) => o.id, primary: true, hideable: false },
  { id: "customer", header: "Customer", value: (o) => o.customer, wide: true },
  { id: "status", header: "Status", value: (o) => o.status, facet: true },
  { id: "placed", header: "Placed", value: (o) => o.placed, cell: (o) => o.placed.toLocaleDateString() },
  {
    id: "total", header: "Total", value: (o) => o.total, align: "right",
    cell: (o) => money.format(o.total),
    summary: (rows) => money.format(rows.reduce((s, o) => s + o.total, 0)),
  },
];

export function Orders({ orders, refund }: { orders: Order[]; refund: (ids: string[]) => Promise<void> }) {
  return (
    <DataTable
      title="Orders"
      rows={orders}
      columns={columns}
      getRowId={(o) => o.id}
      noun={["order", "orders"]}
      initialSort={[{ id: "placed", dir: "desc" }]}
      storageKey="orders-table"
      csvFilename="orders.csv"
      bulkActions={[
        {
          label: "Refund",
          tone: "danger",
          confirm: true,
          run: async (rows) => {
            await refund(rows.map((r) => r.id)); // throw to show an error
            return \`Refunded \${rows.length} orders\`;
          },
        },
      ]}
    />
  );
}
`;

const FEATURES = [
  "Search, filter menus with live counts and removable chips, and multi-column sorting (shift-click) — blanks always sort last.",
  "Select rows, a whole page or every matching row; bulk actions show progress, confirm before danger and offer Undo.",
  "Expandable rows, a totals footer for everything that matches, and pagination with rows-per-page.",
  "Export the visible columns to CSV — Excel-friendly and safe from spreadsheet formula injection.",
  "Show/hide columns and comfortable/compact density, remembered with storageKey; loading, error, empty and no-results states.",
  "Real table semantics for screen readers (aria-sort, labelled checkboxes, live counts) and a card layout on phones.",
];

export default async function DataTablePage() {
  const files = await loadComponentFiles(IMPORT_DIR, [{ name: "DataTable.tsx" }, { name: "index.ts" }], USAGE);
  return (
    <ComponentPage
      entry={entry}
      files={files}
      importDir={IMPORT_DIR}
      preview={<Preview />}
      previewDescription="Search “harbor”, filter by Status, sort any column (shift-click for a second sort) and open a row with the arrow. Select rows to Mark paid, Send reminder or Delete (with Undo), or Export to CSV. Try the Loading, Error and Empty toggles, and Mobile to see the cards."
      codeDescription="Copy the two files into src/components/data-table — no extra packages needed beyond React and Tailwind CSS."
      setup={[
        ["Copy the files", "Create src/components/data-table and paste each file from the tabs below."],
        ["Describe your columns", "Give each column a value(row) for sorting, search and CSV, and an optional cell(row) for how it looks."],
        ["Add bulk actions", "Pass actions that call your API — return a message or { message, undo }, or throw to show an error."],
      ]}
      prompt={PROMPT}
      props={PROPS}
      propsDescription="rows, columns and getRowId are required — everything else is optional and typed. T is your own row type."
      features={FEATURES}
    />
  );
}
