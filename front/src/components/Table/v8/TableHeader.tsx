import { TriangleDownIcon, TriangleUpIcon } from "@chakra-ui/icons";
import { Thead, Tr, Th, chakra, HStack } from "@chakra-ui/react";
import { flexRender, Table } from "@tanstack/react-table";
import { useTranslation } from "react-i18next";

interface IFilteringSortingTableHeaderProps {
  table: Table<any>;
  hideColumnFilters?: boolean;
}

export function FilteringSortingTableHeader({
  table,
  hideColumnFilters = false,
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
            return (
              <Th key={header.id} colSpan={header.colSpan} color="black">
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
                      onClick={column.getToggleSortingHandler()}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ")
                          column.getToggleSortingHandler()?.(e);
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
