import type { PropDoc } from "@/components/site/ComponentPage";

export const PROPS: PropDoc[] = [
  { name: "rows", type: "T[]", description: "Required. Your records — any shape." },
  { name: "columns", type: "DataTableColumn<T>[]", description: "Required. { id, header, value(row), cell?, align?, width?, sortable?, searchable?, facet?, hideable?, defaultHidden?, summary?(rows), csv?(row), primary?, wide? }. value drives sorting, search, filters and CSV; cell is what you see." },
  { name: "getRowId", type: "(row: T) => string", description: "Required. A stable unique id for each row (used for selection)." },
  { name: "bulkActions", type: "DataTableBulkAction<T>[]", description: "Buttons shown when rows are selected: { label, run(rows), tone?, confirm?, icon? }. run may return a message, { message, undo }, or throw an Error to show it." },
  { name: "renderDetail", type: "(row: T) => ReactNode", description: "Adds an expand arrow to each row and renders this underneath." },
  { name: "title / description", type: "string", description: "Heading and intro above the toolbar." },
  { name: "noun", type: "[string, string]", default: '["row", "rows"]', description: "Singular and plural word used in counts and messages." },
  { name: "initialSort", type: "{ id, dir }[]", description: "Starting sort, e.g. [{ id: \"issued\", dir: \"desc\" }]." },
  { name: "pageSizes / initialPageSize", type: "number[] / number", default: "[10, 25, 50]", description: "Rows-per-page choices." },
  { name: "storageKey", type: "string", description: "Remember hidden columns, density and page size in localStorage." },
  { name: "loading / error / onRetry", type: "boolean / string | null / () => void", description: "Skeleton rows while loading; an error panel with Try again." },
  { name: "emptyState", type: "{ title, description?, action? }", description: "What to show when there are no rows at all." },
  { name: "csvFilename", type: "string", default: '"export.csv"', description: "Name of the exported file (visible columns; selected rows if any are selected)." },
  { name: "selectable", type: "boolean", default: "true", description: "Show checkboxes and the bulk bar." },
  { name: "onSelectionChange", type: "(ids: string[]) => void", description: "Called whenever the selection changes." },
  { name: "searchPlaceholder / className", type: "string", description: "Search box text and extra classes." },
];
