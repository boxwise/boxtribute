import { TriangleDownIcon, TriangleUpIcon } from "@chakra-ui/icons";
import { Thead, Tr, Th, chakra, HStack } from "@chakra-ui/react";
import { flexRender, Table } from "@tanstack/react-table";

interface IFilteringSortingTableHeaderProps {
  table: Table<any>;
  hideColumnFilters?: boolean;
}

export function FilteringSortingTableHeader({
  table,
  hideColumnFilters = false,
}: IFilteringSortingTableHeaderProps) {
  return (
    <Thead position="sticky" top={0} background="gray.100" zIndex={2}>
      {table.getHeaderGroups().map((headerGroup) => (
        <Tr key={headerGroup.id}>
          {headerGroup.headers.map((header) => {
            const { column } = header;
            const sorted = column.getIsSorted();
            const Filter = column.columnDef.meta?.Filter;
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
                    {sorted === "desc" && <TriangleDownIcon aria-label="sorted descending" />}
                    {sorted === "asc" && <TriangleUpIcon aria-label="sorted ascending" />}
                    <div
                      role={column.getCanSort() ? "button" : undefined}
                      tabIndex={column.getCanSort() ? 0 : undefined}
                      onClick={column.getToggleSortingHandler()}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ")
                          column.getToggleSortingHandler()?.(e);
                      }}
                      title={column.getCanSort() ? "Toggle SortBy" : undefined}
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
