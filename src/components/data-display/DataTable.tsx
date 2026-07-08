import { useState } from "react";
import {
  type ColumnDef,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  type SortingState,
  useReactTable,
} from "@tanstack/react-table";
import {
  ArrowDown,
  ArrowUp,
  ChevronsUpDown,
  Download,
  Search,
} from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TableSkeleton } from "./TableSkeleton";
import { EmptyState } from "./EmptyState";
import { ErrorState } from "./ErrorState";

export interface DataTableProps<TData> {
  columns: ColumnDef<TData, unknown>[];
  data: TData[];
  pageSize?: number;
  emptyMessage?: string;
  onRowClick?: (row: TData) => void;
  /** Shows a search box above the table that filters across all columns. */
  searchable?: boolean;
  searchPlaceholder?: string;
  /** Shows an Export button above the table. Not yet functional — see PRODUCT_REQUIREMENTS.md FR-14; disabled until export is implemented. */
  exportable?: boolean;
  /** Sort state to show on first render, e.g. [{ id: "total_sale", desc: true }] when the data already arrives pre-sorted and the header should reflect that. */
  initialSorting?: SortingState;
  /** When set, only this many (sorted/filtered) rows are shown by default, with a "View All (X)" / "Show Top N" toggle rendered below the table — X is the full `data` length, independent of search. Ignored when `pageSize` is set. */
  topN?: number;
  /** Noun appended to the "View All (X ...)" toggle label, e.g. "Products". Omit for a plain "View All (X)". */
  itemLabel?: string;
  /** Controls the topN expand/collapse state from outside (e.g. a "View All (X)" button in a card header) instead of DataTable's own below-table toggle. When provided together with `onExpandedChange`, the built-in toggle button is not rendered — the parent owns the button. */
  expanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  /** Shows a TableSkeleton in place of the table — none of today's hooks ever set this (all mock data resolves synchronously), but it's here for when a real fetch is wired in. */
  isLoading?: boolean;
  /** Shows a professional error card with an optional Retry button instead of the table. */
  isError?: boolean;
  onRetry?: () => void;
}

// Generic sortable/paginated table — see COMPONENT_GUIDELINES.md §2.
export function DataTable<TData>({
  columns,
  data,
  pageSize,
  emptyMessage = "No data for this period.",
  onRowClick,
  searchable = false,
  searchPlaceholder = "Search...",
  exportable = false,
  initialSorting = [],
  topN,
  itemLabel,
  expanded,
  onExpandedChange,
  isLoading = false,
  isError = false,
  onRetry,
}: DataTableProps<TData>) {
  const [sorting, setSorting] = useState<SortingState>(initialSorting);
  const [globalFilter, setGlobalFilter] = useState("");
  const [internalExpanded, setInternalExpanded] = useState(false);
  const isControlledExpanded = onExpandedChange != null;
  const isExpanded = isControlledExpanded ? (expanded ?? false) : internalExpanded;
  const toggleExpanded = () =>
    isControlledExpanded
      ? onExpandedChange(!isExpanded)
      : setInternalExpanded((current) => !current);

  const table = useReactTable({
    data,
    columns,
    state: { sorting, globalFilter: searchable ? globalFilter : undefined },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    ...(searchable ? { getFilteredRowModel: getFilteredRowModel() } : {}),
    ...(pageSize
      ? {
          getPaginationRowModel: getPaginationRowModel(),
          initialState: { pagination: { pageSize } },
        }
      : {}),
  });

  if (isLoading) {
    return (
      <div className="space-y-3">
        <TableSkeleton rows={pageSize ?? topN ?? 5} columns={columns.length} />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-xl border">
        <ErrorState onRetry={onRetry} />
      </div>
    );
  }

  const sortedFilteredRows = table.getRowModel().rows;
  const useTopN = topN != null && !pageSize;
  const showToggle = useTopN && data.length > topN;
  const visibleRows =
    useTopN && !isExpanded
      ? sortedFilteredRows.slice(0, topN)
      : sortedFilteredRows;

  return (
    <div className="space-y-3">
      {searchable || exportable ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          {searchable ? (
            <div className="relative w-full max-w-xs">
              <Search className="text-muted-foreground absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
              <Input
                value={globalFilter}
                onChange={(e) => setGlobalFilter(e.target.value)}
                placeholder={searchPlaceholder}
                className="pl-8"
                aria-label={searchPlaceholder}
              />
            </div>
          ) : (
            <div />
          )}
          {exportable ? (
            <Button
              variant="outline"
              size="sm"
              disabled
              title="Export will be available once reporting data is live"
            >
              <Download className="size-4" />
              Export
            </Button>
          ) : null}
        </div>
      ) : null}

      <div className="overflow-hidden rounded-xl border">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  const canSort = header.column.getCanSort();
                  const sortState = header.column.getIsSorted();
                  return (
                    <TableHead key={header.id}>
                      {header.isPlaceholder ? null : canSort ? (
                        <button
                          type="button"
                          className="hover:text-foreground flex items-center gap-1"
                          onClick={header.column.getToggleSortingHandler()}
                        >
                          {flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                          {sortState === "asc" ? (
                            <ArrowUp className="size-3.5" />
                          ) : sortState === "desc" ? (
                            <ArrowDown className="size-3.5" />
                          ) : (
                            <ChevronsUpDown className="size-3.5 opacity-40" />
                          )}
                        </button>
                      ) : (
                        flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )
                      )}
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {visibleRows.length ? (
              visibleRows.map((row) => (
                <TableRow
                  key={row.id}
                  onClick={() => onRowClick?.(row.original)}
                  className={onRowClick ? "cursor-pointer" : undefined}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext()
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={columns.length} className="p-0">
                  <EmptyState title={emptyMessage} />
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {pageSize && table.getPageCount() > 1 ? (
        <div className="flex items-center justify-end gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
          >
            Previous
          </Button>
          <span className="text-muted-foreground text-sm">
            Page {table.getState().pagination.pageIndex + 1} of{" "}
            {table.getPageCount()}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
          >
            Next
          </Button>
        </div>
      ) : null}

      {showToggle && !isControlledExpanded ? (
        <div>
          <Button variant="outline" size="sm" onClick={toggleExpanded}>
            {isExpanded
              ? `Show Top ${topN}`
              : `View All (${data.length}${itemLabel ? ` ${itemLabel}` : ""})`}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
