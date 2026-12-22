"use client";

import { useState } from "react";
import { DataTable, type DataTableColumn } from "@/components/data-table";

type Status = "Paid" | "Pending" | "Overdue" | "Draft";
type Invoice = { id: string; customer: string; email: string; status: Status; issued: Date; due: Date; amount: number; method: string; items: { name: string; qty: number; price: number }[] };

/* ---------- deterministic demo data (seeded, so server and client match) ---------- */
function seeded(seed: number) {
  let s = seed;
  return () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);
}
const CUSTOMERS = [
  ["Harbor & Pine Dental", "accounts@harborpine.co"],
  ["Northwind Logistics", "ap@northwind.io"],
  ["Studio Kettle", "hello@studiokettle.com"],
  ["Ferris Bakery", "orders@ferrisbakery.com"],
  ["Atlas Physio", "billing@atlasphysio.com"],
  ["Mosaic Legal LLP", "finance@mosaiclegal.com"],
  ["Greenline Solar", "ap@greenlinesolar.com"],
  ["Juniper Yoga", "team@juniperyoga.studio"],
  ["Bright Path Tutors", "admin@brightpath.edu"],
  ["Copper Fox Coffee", "owner@copperfox.cafe"],
  ["Little Lantern Daycare", "office@littlelantern.org"],
  ["Ridge Roofing Co.", "jobs@ridgeroofing.com"],
] as const;
const SERVICES = [
  ["Website care plan", 240],
  ["Landing page build", 1450],
  ["SEO audit", 680],
  ["Booking widget setup", 390],
  ["Monthly analytics report", 180],
  ["Brand refresh", 2200],
  ["Email automation", 520],
] as const;
const METHODS = ["Card", "Bank transfer", "ACH", "PayPal"];
const DAY = 86_400_000;
const TODAY = Date.UTC(2026, 11, 22);

function makeInvoices(n: number): Invoice[] {
  const rnd = seeded(9);
  return Array.from({ length: n }, (_, i) => {
    const [customer, email] = CUSTOMERS[Math.floor(rnd() * CUSTOMERS.length)];
    const issued = new Date(TODAY - Math.floor(rnd() * 160) * DAY);
    const due = new Date(issued.getTime() + (rnd() < 0.7 ? 14 : 30) * DAY);
    const items = Array.from({ length: 1 + Math.floor(rnd() * 3) }, () => {
      const [name, price] = SERVICES[Math.floor(rnd() * SERVICES.length)];
      return { name, qty: 1 + Math.floor(rnd() * 2), price };
    });
    const amount = items.reduce((s, it) => s + it.qty * it.price, 0);
    const r = rnd();
    const status: Status = r < 0.06 ? "Draft" : due.getTime() > TODAY ? (r < 0.45 ? "Paid" : "Pending") : r < 0.78 ? "Paid" : "Overdue";
    return { id: `INV-${String(2026_0412 + i * 7).slice(-6)}`, customer, email, status, issued, due, amount, method: status === "Draft" ? "" : METHODS[Math.floor(rnd() * METHODS.length)], items };
  });
}
const INVOICES = makeInvoices(248);

/* ---------- formatting ---------- */
const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const date = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const PILL: Record<Status, string> = {
  Paid: "bg-emerald-50 text-emerald-700 ring-emerald-600/15",
  Pending: "bg-amber-50 text-amber-800 ring-amber-600/20",
  Overdue: "bg-rose-50 text-rose-700 ring-rose-600/15",
  Draft: "bg-slate-100 text-slate-600 ring-slate-500/15",
};
const initials = (s: string) =>
  s
    .split(/\s+/)
    .filter((w) => /^[A-Z]/.test(w))
    .slice(0, 2)
    .map((w) => w[0])
    .join("");

const COLUMNS: DataTableColumn<Invoice>[] = [
  { id: "id", header: "Invoice", value: (r) => r.id, primary: true, hideable: false, width: "8rem", cell: (r) => <span className="font-medium tabular-nums" style={{ fontFamily: 'ui-monospace, "SFMono-Regular", Menlo, monospace' }}>{r.id}</span> },
  {
    id: "customer",
    header: "Customer",
    value: (r) => r.customer,
    cell: (r) => (
      <span className="flex min-w-0 items-center gap-2.5">
        <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[#351367]/[.08] text-[10px] font-semibold text-[#351367]">{initials(r.customer)}</span>
        <span className="min-w-0">
          <span className="block truncate font-medium">{r.customer}</span>
          <span className="block truncate text-xs opacity-70">{r.email}</span>
        </span>
      </span>
    ),
    csv: (r) => r.customer,
    wide: true,
  },
  { id: "email", header: "Email", value: (r) => r.email, defaultHidden: true },
  { id: "status", header: "Status", value: (r) => r.status, facet: true, width: "7rem", cell: (r) => <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${PILL[r.status]}`}><span className="size-1.5 rounded-full bg-current" aria-hidden="true" />{r.status}</span> },
  { id: "issued", header: "Issued", value: (r) => r.issued, cell: (r) => <span className="whitespace-nowrap">{date.format(r.issued)}</span>, searchable: false },
  {
    id: "due",
    header: "Due",
    value: (r) => r.due,
    searchable: false,
    cell: (r) => {
      const late = r.status === "Overdue" ? Math.round((TODAY - r.due.getTime()) / DAY) : 0;
      return (
        <span className="whitespace-nowrap">
          {date.format(r.due)}
          {late > 0 && <span className="ml-1.5 text-xs font-medium text-rose-600">{late}d late</span>}
        </span>
      );
    },
  },
  { id: "method", header: "Method", value: (r) => r.method, facet: true },
  { id: "amount", header: "Amount", value: (r) => r.amount, align: "right", cell: (r) => money.format(r.amount), csv: (r) => r.amount.toFixed(2), summary: (rows) => money.format(rows.reduce((s, r) => s + r.amount, 0)), searchable: false },
];

const wait = (ms: number) => new Promise<void>((res) => setTimeout(res, ms));

export function DataTableDemo({ loading = false, failed = false, empty = false }: { loading?: boolean; failed?: boolean; empty?: boolean }) {
  const [rows, setRows] = useState(INVOICES);
  const [retrying, setRetrying] = useState(false);
  const [recovered, setRecovered] = useState(false);
  const showError = failed && !recovered;

  return (
    <DataTable
      rows={empty ? [] : rows}
      columns={COLUMNS}
      getRowId={(r) => r.id}
      title="Invoices"
      description="Every invoice from the last six months. Search, filter, sort (shift-click for a second sort), select rows for bulk actions, or export what you see."
      noun={["invoice", "invoices"]}
      initialSort={[{ id: "issued", dir: "desc" }]}
      storageKey="lofistack-datatable-demo"
      csvFilename="invoices.csv"
      searchPlaceholder="Search invoice, customer or email…"
      loading={loading || retrying}
      error={showError ? "The billing service didn't respond (timeout after 10 s)." : null}
      onRetry={async () => {
        setRetrying(true);
        await wait(1200);
        setRetrying(false);
        setRecovered(true);
      }}
      emptyState={{ title: "No invoices yet", description: "When you send your first invoice it will show up here.", action: <button type="button" className="h-9 rounded-lg bg-[#351367] px-4 text-sm font-semibold text-white">Create invoice</button> }}
      renderDetail={(r) => (
        <div className="grid gap-4 @3xl:grid-cols-[1fr_14rem]">
          <table className="w-full text-[13px]">
            <thead>
              <tr className="text-left text-[10px] tracking-[0.14em] uppercase opacity-70">
                <th className="pb-1.5 font-semibold">Item</th>
                <th className="pb-1.5 text-right font-semibold">Qty</th>
                <th className="pb-1.5 text-right font-semibold">Price</th>
              </tr>
            </thead>
            <tbody>
              {r.items.map((it, i) => (
                <tr key={i} className="border-t border-black/5">
                  <td className="py-1.5">{it.name}</td>
                  <td className="py-1.5 text-right tabular-nums">{it.qty}</td>
                  <td className="py-1.5 text-right tabular-nums">{money.format(it.qty * it.price)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="text-[13px] leading-relaxed">
            <p className="opacity-60">Billed to</p>
            <p className="font-medium">{r.customer}</p>
            <p className="opacity-60">{r.email}</p>
          </div>
        </div>
      )}
      bulkActions={[
        {
          label: "Mark paid",
          run: async (sel) => {
            await wait(700);
            const ids = new Set(sel.filter((r) => r.status !== "Paid" && r.status !== "Draft").map((r) => r.id));
            setRows((all) => all.map((r) => (ids.has(r.id) ? { ...r, status: "Paid" as const, method: r.method || "Bank transfer" } : r)));
            return `Marked ${ids.size} invoice${ids.size === 1 ? "" : "s"} as paid${sel.length > ids.size ? ` (${sel.length - ids.size} already paid or draft)` : ""}`;
          },
        },
        {
          label: "Send reminder",
          run: async (sel) => {
            await wait(900);
            const due = sel.filter((r) => r.status === "Overdue" || r.status === "Pending");
            if (!due.length) throw new Error("None of the selected invoices are pending or overdue.");
            return `Reminder emailed to ${new Set(due.map((r) => r.customer)).size} customer${due.length === 1 ? "" : "s"} for ${due.length} invoice${due.length === 1 ? "" : "s"}`;
          },
        },
        {
          label: "Delete",
          tone: "danger",
          confirm: true,
          run: (sel) => {
            const before = rows;
            const ids = new Set(sel.map((r) => r.id));
            setRows((all) => all.filter((r) => !ids.has(r.id)));
            return { message: `Deleted ${sel.length} invoice${sel.length === 1 ? "" : "s"}`, undo: () => setRows(before) };
          },
        },
      ]}
    />
  );
}
