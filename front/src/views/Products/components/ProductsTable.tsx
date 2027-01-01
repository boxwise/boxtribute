import React, { useCallback, useMemo, useState } from "react";
import {
  ColumnDef,
  ColumnFiltersState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import {
  Table,
  Tr,
  Tbody,
  Td,
  Flex,
  Button,
  HStack,
  useDisclosure,
  FormControl,
  FormLabel,
  Switch,
  Box,
} from "@chakra-ui/react";
import { Link } from "react-router-dom";
import { AddIcon } from "@chakra-ui/icons";
import { IUseTableConfigReturnType } from "hooks/useTableConfig";
import { ProductRow } from "./transformers";
import { removeFilter } from "utils/helpers";
import { FilteringSortingTableHeader } from "components/Table/TableHeader";
import ColumnSelector from "components/Table/ColumnSelector";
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
import { globalFilterFn, isGloballySearchable } from "components/Table/globalFilter";
import { useTranslation } from "react-i18next";

type ProductTableProps = {
  tableConfig: IUseTableConfigReturnType;
  tableData: ProductRow[];
  columns: ColumnDef<ProductRow, any>[];
  onRowClick: (productId: string, isStandard: boolean) => void;
  categoryOptions: IFilterValue[];
  genderOptions: IFilterValue[];
  sizeRangeOptions: IFilterValue[];
};

function ProductsTable({
  tableConfig,
  tableData,
  columns,
  onRowClick,
  categoryOptions,
  genderOptions,
  sizeRangeOptions,
}: ProductTableProps) {
  const { t } = useTranslation();
  const [showOnlyAssort, setShowOnlyAssort] = useState(false);

  const filteredData = useMemo(
    () => (showOnlyAssort ? tableData.filter((row) => row.isStandard) : tableData),
    [showOnlyAssort, tableData],
  );

  const table = useReactTable({
    columns,
    data: filteredData,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    globalFilterFn,
    getColumnCanGlobalFilter: isGloballySearchable,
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
      <Flex
        direction={{ base: "column", md: "row" }}
        alignItems={{ base: "flex-start", md: "center" }}
        key="columnSelector"
        flex="none"
      >
        <Link to="create">
          <Button leftIcon={<AddIcon />} mb={2} borderRadius="0">
            {t("addNewProduct", "Add New Product")}
          </Button>
        </Link>
        <Flex wrap="wrap" mb={2} ml={{ md: "auto" }} gap={2} alignItems="center">
          <FormControl display="flex" alignItems="center" width="auto">
            <Switch
              id="show-only-assort"
              isChecked={showOnlyAssort}
              onChange={(e) => setShowOnlyAssort(e.target.checked)}
              mr={2}
            />
            <FormLabel htmlFor="show-only-assort" mb={0} whiteSpace="nowrap" fontWeight="normal">
              <Box as="span" display={{ base: "none", md: "inline" }}>
                {t("showOnlyAssortProducts", "Show only ASSORT products")}
              </Box>
              <Box as="span" display={{ base: "inline", md: "none" }}>
                {t("onlyAssort", "Only ASSORT")}
              </Box>
            </FormLabel>
          </FormControl>
          <HStack spacing={2} ml="auto">
            <ColumnSelector
              availableColumns={table.getAllLeafColumns().filter((column) => column.getCanHide())}
            />
            <GlobalFilter
              globalFilter={globalFilter ?? ""}
              setGlobalFilter={table.setGlobalFilter}
            />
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
        <Table key="products-table">
          <FilteringSortingTableHeader table={table} hideColumnFilters={true} />
          <Tbody>
            <Tr key={"header-spacer"}>
              <Td colSpan={table.getVisibleLeafColumns().length} p={0} border="none" h="16px" />
            </Tr>

            {groupedRows.map(([category, rows]) => (
              <React.Fragment key={category}>
                <Tr backgroundColor="gray.50" fontWeight="bold">
                  {table.getVisibleLeafColumns().map((column) => (
                    <Td key={column.id}>
                      {column.id === "name" ? `${category} (${rows.length})` : null}
                    </Td>
                  ))}
                </Tr>
                {rows.map((row) => (
                  <Tr
                    key={row.id}
                    onClick={() =>
                      onRowClick(
                        row.original.isStandard
                          ? (row.original.standardInstantiationId ?? row.original.id)
                          : row.original.id,
                        row.original.isStandard,
                      )
                    }
                    cursor="pointer"
                  >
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

export default ProductsTable;
