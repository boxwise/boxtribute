import { useEffect, useMemo } from "react";
import type { Row, RowData, SortingState, Table, VisibilityState } from "@tanstack/react-table";
import type { IUseTableConfigReturnType } from "hooks/useTableConfig";

export const getInitialSorting = (tableConfig: IUseTableConfigReturnType): SortingState =>
  tableConfig.getSortBy().map(({ id, desc }) => ({ id, desc: Boolean(desc) }));

export const getInitialColumnVisibility = (
  tableConfig: IUseTableConfigReturnType,
): VisibilityState =>
  Object.fromEntries((tableConfig.getHiddenColumns() ?? []).map((columnId) => [columnId, false]));

// Keeps the stored table config in sync with the table state. Reference checks prevent update loops,
// because writing to the config re-renders the component with a new config object.
export function useSyncTableConfig<TData extends RowData>(
  table: Table<TData>,
  tableConfig: IUseTableConfigReturnType,
) {
  const { sorting, columnFilters, columnVisibility, globalFilter } = table.getState();
  const hiddenColumns = useMemo(
    () =>
      Object.entries(columnVisibility)
        .filter(([, visible]) => !visible)
        .map(([columnId]) => columnId),
    [columnVisibility],
  );

  useEffect(() => {
    if (sorting !== tableConfig.getSortBy()) tableConfig.setSortBy(sorting);
  }, [sorting, tableConfig]);

  useEffect(() => {
    if (columnFilters !== tableConfig.getColumnFilters())
      tableConfig.setColumnFilters(columnFilters);
  }, [columnFilters, tableConfig]);

  useEffect(() => {
    if (hiddenColumns !== tableConfig.getHiddenColumns())
      tableConfig.setHiddenColumns(hiddenColumns);
  }, [hiddenColumns, tableConfig]);

  useEffect(() => {
    if (globalFilter !== tableConfig.getGlobalFilter()) tableConfig.setGlobalFilter(globalFilter);
  }, [globalFilter, tableConfig]);
}

// Rows arrive already sorted, so each category keeps the sort order of its rows
export function groupRowsByCategory<TData extends { category: string }>(
  rows: Row<TData>[],
): [string, Row<TData>[]][] {
  const groups = new Map<string, Row<TData>[]>();
  rows.forEach((row) => {
    const group = groups.get(row.original.category);
    if (group) group.push(row);
    else groups.set(row.original.category, [row]);
  });
  return [...groups].sort(([a], [b]) => a.localeCompare(b));
}
