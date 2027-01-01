import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Box,
  Flex,
  HStack,
  Spacer,
  Tab,
  TabList,
  TabPanel,
  TabPanels,
  Table,
  Tabs,
  Tbody,
  Td,
  Tr,
  useDisclosure,
} from "@chakra-ui/react";
import {
  Column,
  ColumnDef,
  RowSelectionState,
  VisibilityState,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { FilteringSortingTableHeader } from "components/Table/TableHeader";
import ColumnSelector from "components/Table/ColumnSelector";
import { GlobalFilter } from "components/Table/GlobalFilter";
import { PaginationControls } from "components/Table/PaginationControls";
import { SelectAll } from "components/Table/SelectAll";
import { SkeletonRows } from "components/Table/SkeletonRows";
import { IUseTableConfigReturnType } from "hooks/useTableConfig";
import { FilterPanel } from "@boxtribute/shared-components/filter/FilterPanel";
import { IDropdownOption } from "components/Form/SelectField";
import type { IFilterValue } from "@boxtribute/shared-components/statviz/components/filter/MultiSelectFilter";
import IndeterminateCheckbox from "views/Boxes/components/Checkbox";
import { PAGE_SIZE } from "views/Boxes/boxesViewUrlState";
import { BeneficiaryRow, IBeneficiaryTag } from "./types";
import { beneficiaryRowsToTableDataTransformer, toFilterBeneficiaryInput } from "./transformers";
import { BeneficiariesPrimaryActions, BeneficiariesSecondaryActions } from "./BeneficiariesActions";
import { useBeneficiariesActions } from "../hooks/useBeneficiariesActions";
import { BeneficiariesFilter } from "./BeneficiariesFilter";
import { BeneficiaryFilterChips } from "./BeneficiaryFilterChips";
import { useBeneficiariesViewUrlState } from "../hooks/useBeneficiariesViewUrlState";
import { useBeneficiaryRows } from "../hooks/useBeneficiaryRows";
import {
  BeneficiariesTab,
  COLUMN_ID_TO_SORT_BY,
  IBeneficiaryFilters,
  SORT_BY_TO_COLUMN_ID,
  TABS,
  getNextSort,
} from "../beneficiariesViewUrlState";
import { useTranslation } from "react-i18next";

interface IBeneficiariesTableProps {
  baseId: string;
  currencyName: string;
  /** The state of the view derived from the URL */
  urlState: ReturnType<typeof useBeneficiariesViewUrlState>;
  tableConfig: IUseTableConfigReturnType;
  columns: ColumnDef<BeneficiaryRow, any>[];
  tags: IBeneficiaryTag[];
  tagOptions: IFilterValue[];
  serviceOptions: IDropdownOption[];
}

const TAB_TITLES: Record<BeneficiariesTab, string> = {
  active: "ACTIVE",
  deactivated: "DEACTIVATED",
};

function BeneficiariesTable({
  baseId,
  currencyName,
  urlState,
  tableConfig,
  columns,
  tags,
  tagOptions,
  serviceOptions,
}: IBeneficiariesTableProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const {
    tab,
    pages,
    page: currentPage,
    search,
    sortBy,
    descending,
    genders,
    tagIds,
    excludedTagIds,
    createdFrom,
    createdTo,
    quickFilters,
    ageRanges,
    setTab,
    setFilters,
    setSearch,
    setSort,
    setPage,
  } = urlState;

  const filters: IBeneficiaryFilters = useMemo(
    () => ({
      genders,
      tagIds,
      excludedTagIds,
      createdFrom,
      createdTo,
      quickFilters,
      ageRanges,
    }),
    [genders, tagIds, excludedTagIds, createdFrom, createdTo, quickFilters, ageRanges],
  );

  const viewOfTab = (deactivated: boolean) => ({
    baseId,
    deactivated,
    ...filters,
    search,
    sortBy,
    descending,
  });
  const rowsOfTabs = {
    active: useBeneficiaryRows({
      view: viewOfTab(false),
      page: pages.active,
      isSelected: tab === "active",
    }),
    deactivated: useBeneficiaryRows({
      view: viewOfTab(true),
      page: pages.deactivated,
      isSelected: tab === "deactivated",
    }),
  };
  const { rows, totalNumberOfBeneficiaries, maxPage, isLoading, isPrefetching } = rowsOfTabs[tab];

  const tableData = useMemo(
    () => beneficiaryRowsToTableDataTransformer(rows, tags, { sortBy, descending }),
    [rows, tags, sortBy, descending],
  );

  // Sorting and pagination are controlled by the URL, not by react-table
  const controlledSortBy = useMemo(
    () => [{ id: SORT_BY_TO_COLUMN_ID[sortBy], desc: descending }],
    [sortBy, descending],
  );
  const pagination = useMemo(
    () => ({ pageIndex: currentPage - 1, pageSize: PAGE_SIZE }),
    [currentPage],
  );

  // Select-all per tab: all beneficiaries matching the filters of the view are selected, including
  // the ones that are not loaded. The selection checkboxes are disabled while it is active.
  // The actions fetch the IDs of the beneficiaries if they do not fit on the page.
  const [selectAllTabs, setSelectAllTabs] = useState<Record<BeneficiariesTab, boolean>>({
    active: false,
    deactivated: false,
  });
  const isSelectAll = selectAllTabs[tab];
  const isSelectAllRef = useRef(isSelectAll);
  isSelectAllRef.current = isSelectAll;

  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  // Only the hidden columns are persisted in the table config
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>(() =>
    Object.fromEntries((tableConfig.getHiddenColumns() ?? []).map((id) => [id, false])),
  );

  const columnsWithSelection = useMemo<ColumnDef<BeneficiaryRow, any>[]>(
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

  const table = useReactTable<BeneficiaryRow>({
    columns: columnsWithSelection,
    data: tableData,
    getCoreRowModel: getCoreRowModel(),
    getRowId: (row) => row.id,
    state: { sorting: controlledSortBy, pagination, rowSelection, columnVisibility },
    onRowSelectionChange: setRowSelection,
    onColumnVisibilityChange: setColumnVisibility,
    manualPagination: true,
    manualSorting: true,
    manualFiltering: true,
    enableMultiSort: false,
    autoResetPageIndex: false,
    pageCount: maxPage,
    // sorting is cycled by the URL state (see getNextSort), which starts with ascending
    defaultColumn: { sortDescFirst: false, sortUndefined: false },
  });
  const selectedFlatRows = table.getSelectedRowModel().flatRows;
  const toggleAllRowsSelected = table.toggleAllRowsSelected;

  const selectedCount = isSelectAll ? (totalNumberOfBeneficiaries ?? 0) : selectedFlatRows.length;

  // toggleAllRowsSelected(false) only deselects the rows that are currently loaded
  const resetSelectedRows = useCallback(() => setRowSelection({}), []);
  const resetSelection = useCallback(() => {
    setSelectAllTabs({ active: false, deactivated: false });
    resetSelectedRows();
  }, [resetSelectedRows]);

  // Both tabs are reloaded since the actions move beneficiaries between them and change the totals
  const { refetch: refetchActive } = rowsOfTabs.active;
  const { refetch: refetchDeactivated } = rowsOfTabs.deactivated;
  const handleActionDone = useCallback(() => {
    resetSelection();
    refetchActive();
    refetchDeactivated();
  }, [resetSelection, refetchActive, refetchDeactivated]);

  const selectionFilters = useMemo(
    () => toFilterBeneficiaryInput(filters, search, tab === "deactivated"),
    [filters, search, tab],
  );
  const actions = useBeneficiariesActions({
    baseId,
    filters: selectionFilters,
    selection: { isSelectAll, totalCount: selectedCount, selectedRows: selectedFlatRows },
    onDone: handleActionDone,
  });

  // The selection is reset when the beneficiaries of the view change
  const viewKey = JSON.stringify([baseId, filters, search, sortBy, descending]);
  useEffect(() => {
    resetSelection();
  }, [viewKey, resetSelection]);

  // The row selection is limited to the current page of the current tab, unless select-all is
  // active. In that case, the rows of the new page are selected once they are loaded.
  useEffect(() => {
    if (!isSelectAllRef.current) {
      resetSelectedRows();
    }
  }, [tab, currentPage, resetSelectedRows]);
  useEffect(() => {
    if (isSelectAll) {
      toggleAllRowsSelected(true);
    }
  }, [isSelectAll, tableData, toggleAllRowsSelected]);

  // Only the hidden columns are persisted in the table config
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
    if (totalNumberOfBeneficiaries !== null && currentPage > maxPage) {
      setPage(maxPage, { replace: true });
    }
  }, [totalNumberOfBeneficiaries, currentPage, maxPage, setPage]);

  const filterDisclosure = useDisclosure();

  const handleRemoveFilter = useCallback(
    (key: keyof IBeneficiaryFilters, value?: string) => {
      const current = filters[key];
      setFilters({
        ...filters,
        [key]: Array.isArray(current) ? current.filter((v) => v !== value) : "",
      });
    },
    [filters, setFilters],
  );

  const handleClearFilters = useCallback(
    () =>
      setFilters({
        genders: [],
        tagIds: [],
        excludedTagIds: [],
        createdFrom: "",
        createdTo: "",
        quickFilters: [],
        ageRanges: [],
      }),
    [setFilters],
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
  const tabTitle = (t: BeneficiariesTab) => {
    const total = rowsOfTabs[t].totalNumberOfBeneficiaries;
    return total === null ? TAB_TITLES[t] : `${TAB_TITLES[t]} (${total})`;
  };
  const totalCount = totalNumberOfBeneficiaries ?? 0;

  const tabContent = (
    <Flex direction="column" height="100%" minHeight={0}>
      <Flex alignItems="center" flexWrap="wrap" flex="none">
        <SelectAll
          testId="selected-beneficiaries-counter"
          selectedCount={selectedCount}
          isSelectAll={isSelectAll}
          isLoading={isLoading || totalNumberOfBeneficiaries === null}
          totalCount={totalCount}
          selectedText={t("countBeneficiariesSelected", {
            defaultValue_one: "{{count}} beneficiary selected",
            defaultValue_other: "{{count}} beneficiaries selected",
            count: selectedCount,
          })}
          selectAllText={t("selectAllCountBeneficiaries", {
            defaultValue_one: "Select all {{count}} beneficiary",
            defaultValue_other: "Select all {{count}} beneficiaries",
            count: totalCount,
          })}
          clearText="clear all"
          onSelectAll={() => setSelectAllTabs((previous) => ({ ...previous, [tab]: true }))}
          onClear={resetSelection}
        />
        <BeneficiariesSecondaryActions
          baseId={baseId}
          currencyName={currencyName}
          tab={tab}
          selectedRows={selectedFlatRows}
          selectedCount={selectedCount}
          isSelectAll={isSelectAll}
          actions={actions}
        />
      </Flex>
      <Box flex="1" minHeight={0} overflow="auto">
        <Table key="beneficiaries-table">
          <FilteringSortingTableHeader
            table={table}
            hideColumnFilters={true}
            onSortColumn={handleSortColumn}
          />
          <Tbody>
            {isLoading && <SkeletonRows columnCount={columnCount} />}

            {!isLoading && table.getRowModel().rows.length === 0 && (
              <Tr>
                <Td colSpan={columnCount} textAlign="center">
                  {t("noBeneficiariesRegistered", "No beneficiaries registered.")}
                </Td>
              </Tr>
            )}

            {!isLoading &&
              table.getRowModel().rows.map((row) => {
                const { groupHeader } = row.original;
                return [
                  groupHeader && (
                    <Tr key={`group-${row.original.id}`} bg="gray.50" data-testid="group-header">
                      <Td colSpan={columnCount} fontWeight="bold">
                        {groupHeader.name} ({groupHeader.count})
                      </Td>
                    </Tr>
                  ),
                  <Tr
                    key={row.original.id}
                    opacity={tab === "active" && row.original.soonToBeDeactivated ? 0.5 : undefined}
                    // Deactivated beneficiaries cannot be edited
                    cursor={tab === "active" ? "pointer" : undefined}
                    _hover={tab === "active" ? { bg: "gray.50" } : undefined}
                    onClick={
                      tab === "active"
                        ? () => navigate(`/bases/${baseId}/beneficiaries/${row.original.id}/edit`)
                        : undefined
                    }
                  >
                    {row.getVisibleCells().map((cell) => (
                      <Td
                        key={cell.id}
                        // Separates families and individuals from each other
                        borderTop={row.original.familyHeadId == null ? "2px solid" : undefined}
                        borderTopColor="gray.300"
                        // Selecting a row must not open it
                        onClick={
                          cell.column.id === "selection" ? (e) => e.stopPropagation() : undefined
                        }
                      >
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </Td>
                    ))}
                  </Tr>,
                ];
              })}
          </Tbody>
        </Table>
      </Box>
      <PaginationControls
        currentPage={currentPage}
        maxPage={maxPage}
        isMaxPageLoading={totalNumberOfBeneficiaries === null}
        onPageChange={setPage}
        isNextDisabled={isLoading || isPrefetching}
      />
    </Flex>
  );

  return (
    <Flex direction="column" height="100%">
      <Flex flex="none" alignItems="center" flexWrap="wrap" columnGap={4}>
        <Box mb={2}>
          <BeneficiariesPrimaryActions
            key={tab}
            baseId={baseId}
            tab={tab}
            selectedRows={selectedFlatRows}
            selectedCount={selectedCount}
            isSelectAll={isSelectAll}
            filters={selectionFilters}
            columns={columns}
            tagOptions={tagOptions}
            serviceOptions={serviceOptions}
            actions={actions}
          />
        </Box>
        <Spacer />
        <HStack spacing={2} mb={2}>
          <ColumnSelector
            availableColumns={table
              .getAllLeafColumns()
              .filter((column) => column.id !== "selection")}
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
            <BeneficiariesFilter
              isOpen={filterDisclosure.isOpen}
              onClose={filterDisclosure.onClose}
              filters={filters}
              onApplyFilters={setFilters}
              tagOptions={tagOptions}
            />
          </FilterPanel>
        </HStack>
      </Flex>
      <BeneficiaryFilterChips
        filters={filters}
        tagOptions={tagOptions}
        onRemoveFilter={handleRemoveFilter}
        onClearAllFilters={handleClearFilters}
      />
      <Tabs
        index={TABS.indexOf(tab)}
        onChange={(index) => setTab(TABS[index])}
        display="flex"
        flexDirection="column"
        flex="1"
        minHeight={0}
      >
        <TabList flex="none">
          {TABS.map((t) => (
            <Tab flex={1} fontWeight={t == tab ? "bold" : "inherit"} key={t}>
              {tabTitle(t)}
            </Tab>
          ))}
        </TabList>
        <TabPanels flex="1" minHeight={0}>
          {TABS.map((t) => (
            <TabPanel key={t} height="100%" px={0} pb={0}>
              {t === tab && tabContent}
            </TabPanel>
          ))}
        </TabPanels>
      </Tabs>
    </Flex>
  );
}

export default BeneficiariesTable;
