"use client";

import type { ReactNode } from "react";
import type { Table } from "@tanstack/react-table";
import { Skeleton } from "@/components/admin/metronic/ui/skeleton";
import {
  DataGrid,
  DataGridContainer,
  type DataGridProps,
} from "@/components/admin/metronic/data-grid/data-grid";
import { DataGridTable } from "@/components/admin/metronic/data-grid/data-grid-table";
import { DataGridPagination } from "@/components/admin/metronic/data-grid/data-grid-pagination";
import { adminTableLabels } from "./i18n";

/**
 * Default skeleton shown inside a loading row. Pages put it on a column with
 * `meta: { skeleton: ADMIN_CELL_SKELETON }`.
 */
export const ADMIN_CELL_SKELETON = <Skeleton className="h-4 w-full max-w-[9rem]" />;

export type AdminDataTableProps<TData extends object> = {
  table: Table<TData>;
  recordCount: number;
  /** Interface language: `true` for English, `false` for Persian. */
  en: boolean;
  isLoading?: boolean;
  emptyMessage?: ReactNode;
  className?: string;
  tableLayout?: DataGridProps<TData>["tableLayout"];
  onRowClick?: (row: TData) => void;
  showPagination?: boolean;
  pageSizes?: number[];
};

/**
 * Metronic DataGrid wired with Gitira's bilingual labels, dense table layout
 * and a horizontal scroll wrapper so wide tables never break small screens.
 */
export function AdminDataTable<TData extends object>({
  table,
  recordCount,
  en,
  isLoading = false,
  emptyMessage,
  className,
  tableLayout,
  onRowClick,
  showPagination = true,
  pageSizes,
}: AdminDataTableProps<TData>) {
  const labels = adminTableLabels(en);

  return (
    <DataGrid
      table={table}
      recordCount={recordCount}
      isLoading={isLoading}
      loadingMode="skeleton"
      loadingMessage={labels.loading}
      emptyMessage={emptyMessage ?? labels.empty}
      selectRowLabel={labels.selectRow}
      selectAllLabel={labels.selectAll}
      onRowClick={onRowClick}
      tableLayout={{
        dense: true,
        rowBorder: true,
        headerBackground: true,
        headerBorder: true,
        headerSticky: false,
        width: "auto",
        ...tableLayout,
      }}
    >
      <DataGridContainer className={className}>
        <div className="w-full overflow-x-auto">
          <DataGridTable />
        </div>
      </DataGridContainer>
      {showPagination ? (
        <div className="px-4 pb-3 pt-3 sm:px-5">
          <DataGridPagination
            sizesLabel={labels.rowsPerPage}
            sizesDescription={labels.perPage}
            info={labels.info}
            previousLabel={labels.previous}
            nextLabel={labels.next}
            sizes={pageSizes}
          />
        </div>
      ) : null}
    </DataGrid>
  );
}
