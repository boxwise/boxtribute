import { TriangleDownIcon, TriangleUpIcon } from "@chakra-ui/icons";
import { Thead, Tr, Th, chakra, HStack } from "@chakra-ui/react";
import { flexRender, Column, Table } from "@tanstack/react-table";
import { useTranslation } from "react-i18next";

interface IFilteringSortingTableHeaderProps {
  table: Table<any>;
  hideColumnFilters?: boolean;
  /** Replaces the sort handling of react-table if the sort state is controlled externally (e.g.
   * by URL search params). Only called for sortable columns. */
  onSortColumn?: (column: Column<any, unknown>) => void;
}

export function FilteringSortingTableHeader({
  table,
  hideColumnFilters = false,
  onSortColumn,
}: IFilteringSortingTableHeaderProps) {
  const { t } = useTranslation();
  return (
    <Thead position="sticky" top={0} background="gray.100" zIndex={2}>
      {table.getHeaderGroups().map((headerGroup) => (
        <Tr key={headerGroup.id}>
          {headerGroup.headers.map((header) => {
            const { column } = header;
            const sorted = column.getIsSorted();
            const Filter = column.columnDef.meta?.Filter;
            const handleSort = column.getCanSort()
              ? (event: unknown) => {
                  if (onSortColumn) onSortColumn(column);
                  else column.getToggleSortingHandler()?.(event);
                }
              : undefined;
            return (
              <Th
                key={header.id}
                colSpan={header.colSpan}
                color="black"
                isNumeric={column.columnDef.meta?.isNumeric}
                aria-sort={sorted ? (sorted === "desc" ? "descending" : "ascending") : undefined}
              >
                {!header.isPlaceholder && (
                  <HStack alignItems="center" spacing={1}>
                    {sorted === "desc" && (
                      <TriangleDownIcon aria-label={t("sortedDescending", "sorted descending")} />
                    )}
                    {sorted === "asc" && (
                      <TriangleUpIcon aria-label={t("sortedAscending", "sorted ascending")} />
                    )}
                    <div
                      role={column.getCanSort() ? "button" : undefined}
                      tabIndex={column.getCanSort() ? 0 : undefined}
                      onClick={handleSort}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") handleSort?.(e);
                      }}
                      title={column.getCanSort() ? t("toggleSortby", "Toggle SortBy") : undefined}
                      style={column.getCanSort() ? { cursor: "pointer" } : undefined}
                    >
                      {flexRender(column.columnDef.header, header.getContext())}
                    </div>
                    {!hideColumnFilters && Filter && column.getCanFilter() && (
                      <chakra.span>{flexRender(Filter, { column, table })}</chakra.span>
                    )}
                  </HStack>
                )}
              </Th>
            );
          })}
        </Tr>
      ))}
    </Thead>
  );
}
