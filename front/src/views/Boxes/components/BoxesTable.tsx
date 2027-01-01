import { useEffect, useMemo, useCallback, useRef, useState } from "react";
import {
  Skeleton,
  Table,
  Tr,
  Tbody,
  Td,
  Spacer,
  Flex,
  Text,
  HStack,
  Box,
  useDisclosure,
} from "@chakra-ui/react";
import type { ColumnFiltersState } from "@tanstack/react-table";
import {
  Column,
  ColumnDef,
  flexRender,
  getCoreRowModel,
  RowSelectionState,
  useReactTable,
  VisibilityState,
} from "@tanstack/react-table";
import { FilteringSortingTableHeader } from "components/Table/TableHeader";
import { IUseTableConfigReturnType } from "hooks/useTableConfig";
import IndeterminateCheckbox from "./Checkbox";
import { BoxRow } from "./types";
import { boxesRawDataToTableDataTransformer } from "./transformers";
import { ActionOptionsForBoxesViewQuery } from "queries/types";
import ColumnSelector from "components/Table/ColumnSelector";
import { GlobalFilter } from "components/Table/GlobalFilter";
import { PaginationControls } from "components/Table/PaginationControls";
import { SelectAll } from "components/Table/SelectAll";
import { SkeletonRows } from "components/Table/SkeletonRows";
import useBoxesActions from "../hooks/useBoxesActions";
import { useBoxRows } from "../hooks/useBoxRows";
import { useBoxesViewUrlState } from "../hooks/useBoxesViewUrlState";
import {
  COLUMN_ID_TO_SORT_BY,
  PAGE_SIZE,
  SORT_BY_TO_COLUMN_ID,
  getNextSort,
} from "../boxesViewUrlState";
import BoxesActions from "./BoxesActions";
import { IDropdownOption } from "components/Form/SelectField";
import { BoxesFilter } from "./BoxesFilter";
import type { IFilterValue } from "@boxtribute/shared-components/statviz/components/filter/MultiSelectFilter";
import { BoxFilterChips } from "./BoxFilterChips";
import { FilterPanel } from "@boxtribute/shared-components/filter/FilterPanel";
import { removeFilter, formatWeight, formatMonetaryValue } from "utils/helpers";
import { useAuthorization } from "hooks/useAuthorization";
import { useTranslation } from "react-i18next";

interface IBoxesTableProps {
  baseId: string;
  /** The state of the view derived from the URL */
  urlState: ReturnType<typeof useBoxesViewUrlState>;
  tableConfig: IUseTableConfigReturnType;
  actionOptionsData: ActionOptionsForBoxesViewQuery;
  columns: ColumnDef<BoxRow, any>[];
  locationOptions: IFilterValue[];
  tagOptions: IFilterValue[];
  shipmentOptions: IDropdownOption[];
  productOptions: IFilterValue[];
  categoryOptions: IFilterValue[];
  genderOptions: IFilterValue[];
  sizeOptions: IFilterValue[];
}

function BoxesTable({
  baseId,
  urlState,
  tableConfig,
  actionOptionsData,
  columns,
  locationOptions,
  tagOptions,
  shipmentOptions,
  productOptions,
  categoryOptions,
  genderOptions,
  sizeOptions,
}: IBoxesTableProps) {
  const { t } = useTranslation();
  const authorize = useAuthorization();
  const showWeightAndValue = authorize({ minBeta: 7 });
  const {
    filters,
    search,
    sortBy,
    descending,
    page: currentPage,
    filterBoxInput,
    setFilters,
    setSearch,
    setSort,
    setPage,
  } = urlState;

  const { rows, totals, maxPage, isLoading, isPrefetching, isRefetching, refetch } = useBoxRows({
    baseId,
    filters,
    search,
    sortBy,
    descending,
    page: currentPage,
  });

  const tableData = useMemo(
    () => boxesRawDataToTableDataTransformer({ page: rows }, actionOptionsData),
    [rows, actionOptionsData],
  );

  // Filters, sorting and pagination are controlled by the URL, not by react-table
  const controlledSortBy = useMemo(
    () => (sortBy ? [{ id: SORT_BY_TO_COLUMN_ID[sortBy], desc: descending }] : []),
    [sortBy, descending],
  );
  const pagination = useMemo(
    () => ({ pageIndex: currentPage - 1, pageSize: PAGE_SIZE }),
    [currentPage],
  );

  // Select-all: all boxes matching the filters of the view are selected, including the ones that
  // are not loaded. The selection checkboxes are disabled while it is active.
  const [isSelectAll, setIsSelectAll] = useState(false);
  const isSelectAllRef = useRef(isSelectAll);
  isSelectAllRef.current = isSelectAll;

  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  // Only the hidden columns are persisted in the table config
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>(() =>
    Object.fromEntries((tableConfig.getHiddenColumns() ?? []).map((id) => [id, false])),
  );

  const columnsWithSelection = useMemo<ColumnDef<BoxRow, any>[]>(
    () => [
      {
        id: "selection",
        enableSorting: false,
        header: ({ table }) => (
          <IndeterminateCheckbox
            checked={table.getIsAllPageRowsSelected()}
            indeterminate={table.getIsSomePageRowsSelected()}
            onChange={table.getToggleAllPageRowsSelectedHandler()}
            title={t("toggleAllCurrentPageRowsSelected", "Toggle All Current Page Rows Selected")}
            disabled={isSelectAllRef.current}
          />
        ),
        cell: ({ row }) => (
          <IndeterminateCheckbox
            checked={row.getIsSelected()}
            onChange={row.getToggleSelectedHandler()}
            title={t("toggleRowSelected", "Toggle Row Selected")}
            disabled={isSelectAllRef.current}
          />
        ),
      },
      ...columns,
    ],
    [columns, t],
  );

  const table = useReactTable<BoxRow>({
    columns: columnsWithSelection,
    data: tableData,
    getCoreRowModel: getCoreRowModel(),
    getRowId: (row) => row.labelIdentifier,
    state: {
      columnFilters: filters,
      sorting: controlledSortBy,
      pagination,
      rowSelection,
      columnVisibility,
    },
    onRowSelectionChange: setRowSelection,
    onColumnVisibilityChange: setColumnVisibility,
    manualPagination: true,
    manualFiltering: true,
    manualSorting: true,
    enableMultiSort: false,
    autoResetPageIndex: false,
    pageCount: maxPage,
    // sorting is cycled by the URL state (see getNextSort), which starts with ascending
    defaultColumn: { sortDescFirst: false, sortUndefined: false },
  });
  const selectedFlatRows = table.getSelectedRowModel().flatRows;
  const toggleAllRowsSelected = table.toggleAllRowsSelected;
  const totalNumberOfBoxes = totals?.totalNumberOfBoxes ?? 0;
  const selectedCount = isSelectAll ? totalNumberOfBoxes : selectedFlatRows.length;
  const weightUnit = "kg";
  const currency = actionOptionsData.base?.monetaryCurrencyCode ?? null;

  // toggleAllRowsSelected(false) only deselects the rows that are currently loaded
  const resetSelectedRows = useCallback(() => setRowSelection({}), []);

  const resetSelection = useCallback(() => {
    setIsSelectAll(false);
    resetSelectedRows();
  }, [resetSelectedRows]);

  // The boxes found by the backend for select-all are restricted to the locations of the base,
  // unless the filters specify locations. Otherwise, boxes of other bases that the user has access
  // to would be affected as well.
  const baseLocations = actionOptionsData.base?.locations;
  const baseLocationIds = useMemo(
    () => baseLocations?.map(({ id }) => Number(id)),
    [baseLocations],
  );
  const selectAll = useMemo(
    () =>
      isSelectAll
        ? {
            filters: {
              ...filterBoxInput,
              locationIds: filterBoxInput.locationIds ?? baseLocationIds,
            },
            onDone: resetSelection,
          }
        : undefined,
    [isSelectAll, filterBoxInput, baseLocationIds, resetSelection],
  );

  const {
    onBoxRowClick,
    onMoveBoxes,
    onDeleteBoxes,
    onAssignTags,
    onUnassignTags,
    onAssignBoxesToShipment,
    onUnassignBoxesToShipment,
    actionsAreLoading,
  } = useBoxesActions(selectedFlatRows, refetch, selectAll);

  // Select-all and the row selection are reset when the boxes of the view change
  const viewKey = JSON.stringify([baseId, filters, search, sortBy, descending]);
  useEffect(() => {
    resetSelection();
  }, [viewKey, resetSelection]);

  // The row selection is limited to the current page, unless select-all is active. In that case,
  // the rows of the new page are selected once they are loaded.
  useEffect(() => {
    if (!isSelectAllRef.current) {
      resetSelectedRows();
    }
  }, [currentPage, resetSelectedRows]);
  useEffect(() => {
    if (isSelectAll) {
      toggleAllRowsSelected(true);
    }
  }, [isSelectAll, tableData, toggleAllRowsSelected]);

  const hiddenColumns = useMemo(
    () =>
      Object.entries(columnVisibility)
        .filter(([, isVisible]) => !isVisible)
        .map(([columnId]) => columnId),
    [columnVisibility],
  );
  useEffect(() => {
    if (hiddenColumns !== tableConfig.getHiddenColumns()) {
      tableConfig.setHiddenColumns(hiddenColumns);
    }
  }, [hiddenColumns, tableConfig]);

  // Correct a page that is out of range, e.g. because of a manually edited URL
  useEffect(() => {
    if (totals !== null && currentPage > maxPage) {
      setPage(maxPage, { replace: true });
    }
  }, [totals, currentPage, maxPage, setPage]);

  const filterDisclosure = useDisclosure();

  const handleApplyFilters = useCallback(
    (newFilters: ColumnFiltersState) => {
      setFilters(newFilters);
    },
    [setFilters],
  );

  const handleClearFilters = useCallback(() => {
    setFilters([]);
  }, [setFilters]);

  const handleRemoveFilter = useCallback(
    (filterId: string, valueToRemove?: string) => {
      // Special handling for createdOn date range filter
      if (filterId === "createdOn") {
        const createdOnFilter = filters.find((f) => f.id === "createdOn");
        if (!createdOnFilter || !Array.isArray(createdOnFilter.value)) {
          return;
        }
        const [from, to] = createdOnFilter.value as [string, string];

        if (!valueToRemove) {
          // Remove the entire filter
          setFilters(filters.filter((f) => f.id !== "createdOn"));
          return;
        }

        const newFrom = valueToRemove === "from" ? "" : from;
        const newTo = valueToRemove === "to" ? "" : to;

        if (!newFrom && !newTo) {
          setFilters(filters.filter((f) => f.id !== "createdOn"));
        } else {
          setFilters(
            filters.map((f) => (f.id === "createdOn" ? { ...f, value: [newFrom, newTo] } : f)),
          );
        }
        return;
      }

      removeFilter(filterId, valueToRemove, filters, setFilters);
    },
    [filters, setFilters],
  );

  const handleSortColumn = useCallback(
    (column: Column<any, unknown>) => {
      const clicked = COLUMN_ID_TO_SORT_BY[column.id];
      if (clicked) {
        setSort(getNextSort({ sortBy, descending }, clicked));
      }
    },
    [setSort, sortBy, descending],
  );

  const columnCount = table.getVisibleLeafColumns().length;
  const isRowLoading = actionsAreLoading || isRefetching;

  return (
    <Flex direction="column" height="100%">
      <Flex alignItems="center" flexWrap="wrap" key="columnSelector" flex="none">
        <BoxesActions
          selectedBoxes={selectedFlatRows}
          isSelectAll={isSelectAll}
          selectAllExport={
            selectAll ? { baseId: Number(baseId), filters: selectAll.filters } : undefined
          }
          selectedCount={selectedCount}
          onMoveBoxes={onMoveBoxes}
          locationOptions={locationOptions}
          onDeleteBoxes={onDeleteBoxes}
          onAssignTags={onAssignTags}
          onUnassignTags={onUnassignTags}
          tagOptions={tagOptions}
          onAssignBoxesToShipment={onAssignBoxesToShipment}
          shipmentOptions={shipmentOptions}
          onUnassignBoxesToShipment={onUnassignBoxesToShipment}
          actionsAreLoading={isRowLoading}
        />
        <Spacer />
        <HStack spacing={2} mb={2}>
          <ColumnSelector
            availableColumns={table
              .getAllLeafColumns()
              .filter((column) => column.id !== "selection" && column.id !== "shipmentId")}
          />
          <GlobalFilter
            globalFilter={search}
            setGlobalFilter={(value) => setSearch(value ?? "")}
            placeholder={t("search", "Search")}
            syncWithGlobalFilter
          />
          <FilterPanel
            isOpen={filterDisclosure.isOpen}
            onOpen={filterDisclosure.onOpen}
            onClose={filterDisclosure.onClose}
          >
            <BoxesFilter
              isOpen={filterDisclosure.isOpen}
              onClose={filterDisclosure.onClose}
              columnFilters={filters}
              onApplyFilters={handleApplyFilters}
              productOptions={productOptions}
              categoryOptions={categoryOptions}
              genderOptions={genderOptions}
              sizeOptions={sizeOptions}
              locationOptions={locationOptions}
              tagOptions={tagOptions}
            />
          </FilterPanel>
        </HStack>
      </Flex>
      <BoxFilterChips
        filters={filters}
        productOptions={productOptions}
        categoryOptions={categoryOptions}
        genderOptions={genderOptions}
        sizeOptions={sizeOptions}
        locationOptions={locationOptions}
        tagOptions={tagOptions}
        onRemoveFilter={handleRemoveFilter}
        onClearAllFilters={handleClearFilters}
      />
      <Box bg="gray.100" px={4} py={2} mb={2} width="100%" data-testid="total-summary">
        {isLoading || totals === null ? (
          <HStack spacing={2}>
            <Text fontWeight="bold">{t("total", "Total")}</Text>
            <Skeleton height={5} width={20} />
          </HStack>
        ) : (
          <HStack spacing={10} data-testid="boxes-count">
            <Text fontWeight="bold">{t("total", "Total")}</Text>
            <Text>
              <Text as="span" fontWeight="bold">
                {totals.totalNumberOfBoxes}
              </Text>{" "}
              {t("box", "box")}
              {totals.totalNumberOfBoxes === 1 ? "" : t("es", "es")}
            </Text>
            <Text>
              <Text as="span" fontWeight="bold">
                {totals.totalNumberOfItems}
              </Text>{" "}
              {t("items2", "items")}
            </Text>
            {showWeightAndValue && totals.totalWeight > 0 && (
              <Text>
                <Text as="span" fontWeight="bold">
                  {formatWeight(totals.totalWeight, null)}
                </Text>{" "}
                {t("estWeight", "est. weight")}
                {weightUnit ? ` (${weightUnit})` : ""}
              </Text>
            )}
            {showWeightAndValue && totals.totalMonetaryValue > 0 && (
              <Text>
                <Text as="span" fontWeight="bold">
                  {formatMonetaryValue(totals.totalMonetaryValue, currency)}
                </Text>{" "}
                {t("estValue", "est. value")}
              </Text>
            )}
          </HStack>
        )}
      </Box>
      <SelectAll
        testId="selected-boxes-counter"
        selectedCount={selectedCount}
        isSelectAll={isSelectAll}
        isLoading={isLoading || totals === null}
        totalCount={totalNumberOfBoxes}
        selectedText={t("countBoxesSelected", {
          defaultValue_one: "{{count}} Box selected",
          defaultValue_other: "{{count}} Boxes selected",
          count: selectedCount,
        })}
        selectAllText={t("selectAllCountBoxes", {
          defaultValue_one: "Select all {{count}} box",
          defaultValue_other: "Select all {{count}} boxes",
          count: totalNumberOfBoxes,
        })}
        onSelectAll={() => setIsSelectAll(true)}
        onClear={resetSelection}
      />
      <Table key="boxes-table">
        <FilteringSortingTableHeader
          table={table}
          hideColumnFilters={true}
          onSortColumn={handleSortColumn}
        />
        <Tbody>
          {isLoading && <SkeletonRows columnCount={columnCount} />}

          {!isLoading &&
            table.getRowModel().rows.map((row) => {
              if (row.getIsSelected() && isRowLoading) {
                return (
                  <Tr key={row.original.labelIdentifier}>
                    <Td colSpan={columnCount}>
                      <Skeleton height={5} />
                    </Td>
                  </Tr>
                );
              }

              return (
                <Tr
                  cursor="pointer"
                  onClick={() => onBoxRowClick(row.original.labelIdentifier)}
                  key={row.original.labelIdentifier}
                >
                  {row.getVisibleCells().map((cell) => (
                    <Td key={cell.id}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </Td>
                  ))}
                </Tr>
              );
            })}
        </Tbody>
      </Table>
      <PaginationControls
        currentPage={currentPage}
        maxPage={maxPage}
        isMaxPageLoading={totals === null}
        onPageChange={setPage}
        isNextDisabled={isLoading || isPrefetching}
      />
    </Flex>
  );
}

export default BoxesTable;
