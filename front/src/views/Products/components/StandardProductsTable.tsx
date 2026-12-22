import React, { useCallback } from "react";
import {
  ColumnDef,
  ColumnFiltersState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { Table, Tr, Tbody, Td, Spacer, Flex, HStack, useDisclosure, Box } from "@chakra-ui/react";
import { IUseTableConfigReturnType } from "hooks/useTableConfig";
import { StandardProductRow } from "./transformers";
import { removeFilter } from "utils/helpers";
import { FilteringSortingTableHeader } from "components/Table/v8/TableHeader";
import ColumnSelector from "components/Table/v8/ColumnSelector";
import { GlobalFilter } from "components/Table/GlobalFilter";
import { FilterPanel } from "@boxtribute/shared-components/filter/FilterPanel";
import type { IFilterValue } from "@boxtribute/shared-components/statviz/components/filter/MultiSelectFilter";
import { ProductsFilter } from "./ProductsFilter";
import { ProductsFilterChips } from "./ProductsFilterChips";
import {
  getInitialColumnVisibility,
  getInitialSorting,
  groupRowsByCategory,
  useSyncTableConfig,
} from "./productsTableUtils";
import { globalFilterFn, isGloballySearchable } from "components/Table/v8/globalFilter";

type StandardProductTableProps = {
  tableConfig: IUseTableConfigReturnType;
  tableData: StandardProductRow[];
  columns: ColumnDef<StandardProductRow, any>[];
  categoryOptions: IFilterValue[];
  genderOptions: IFilterValue[];
  sizeRangeOptions: IFilterValue[];
};

function StandardProductsTable({
  tableConfig,
  tableData,
  columns,
  categoryOptions,
  genderOptions,
  sizeRangeOptions,
}: StandardProductTableProps) {
  const table = useReactTable({
    columns,
    data: tableData,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    globalFilterFn,
    getColumnCanGlobalFilter: isGloballySearchable,
    // v7 sorted ascending first on every column
    defaultColumn: { sortDescFirst: false, sortUndefined: false },
    initialState: {
      sorting: getInitialSorting(tableConfig),
      columnFilters: tableConfig.getColumnFilters(),
      columnVisibility: getInitialColumnVisibility(tableConfig),
      globalFilter: tableConfig.getGlobalFilter(),
    },
  });

  useSyncTableConfig(table, tableConfig);

  const { columnFilters, globalFilter } = table.getState();
  const filterDisclosure = useDisclosure();

  const handleApplyFilters = useCallback(
    (newFilters: ColumnFiltersState) => {
      table.setColumnFilters(newFilters);
    },
    [table],
  );

  const handleClearFilters = useCallback(() => {
    table.setColumnFilters([]);
  }, [table]);

  const handleRemoveFilter = useCallback(
    (filterId: string, valueToRemove?: string) => {
      removeFilter(filterId, valueToRemove, columnFilters, table.setColumnFilters);
    },
    [columnFilters, table],
  );

  const groupedRows = groupRowsByCategory(table.getRowModel().rows);

  return (
    <Flex direction="column" height="100%">
      <Flex alignItems="center" flexWrap="wrap" key="columnSelector" flex="none">
        <Spacer />
        <HStack spacing={2} mb={2}>
          <ColumnSelector
            availableColumns={table.getAllLeafColumns().filter((column) => column.getCanHide())}
          />
          <GlobalFilter globalFilter={globalFilter ?? ""} setGlobalFilter={table.setGlobalFilter} />
          <FilterPanel
            isOpen={filterDisclosure.isOpen}
            onOpen={filterDisclosure.onOpen}
            onClose={filterDisclosure.onClose}
          >
            <ProductsFilter
              isOpen={filterDisclosure.isOpen}
              onClose={filterDisclosure.onClose}
              columnFilters={columnFilters}
              onApplyFilters={handleApplyFilters}
              categoryOptions={categoryOptions}
              genderOptions={genderOptions}
              sizeRangeOptions={sizeRangeOptions}
            />
          </FilterPanel>
        </HStack>
      </Flex>
      <ProductsFilterChips
        filters={columnFilters}
        categoryOptions={categoryOptions}
        genderOptions={genderOptions}
        sizeRangeOptions={sizeRangeOptions}
        onRemoveFilter={handleRemoveFilter}
        onClearAllFilters={handleClearFilters}
      />
      <Box overflowX="auto">
        <Table key="standard-products-table">
          <FilteringSortingTableHeader table={table} hideColumnFilters={true} />
          <Tbody>
            <Tr key={"header-spacer-std"}>
              <Td colSpan={table.getVisibleLeafColumns().length} p={0} border="none" h="16px" />
            </Tr>

            {groupedRows.map(([category, rows]) => (
              <React.Fragment key={category}>
                <Tr backgroundColor="gray.50" fontWeight="bold">
                  {table.getVisibleLeafColumns().map((column) => (
                    <Td key={column.id}>
                      {column.id === "enabled" ? `${category} (${rows.length})` : null}
                    </Td>
                  ))}
                </Tr>
                {rows.map((row) => (
                  <Tr key={row.id}>
                    {row.getVisibleCells().map((cell) => (
                      <Td key={cell.id}>
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </Td>
                    ))}
                  </Tr>
                ))}
              </React.Fragment>
            ))}
          </Tbody>
        </Table>
      </Box>
    </Flex>
  );
}

export default StandardProductsTable;
