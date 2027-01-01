import { useMemo, useCallback } from "react";
import { useQuery } from "@apollo/client";
import {
  Alert,
  AlertIcon,
  Button,
  Heading,
  HStack,
  Spacer,
  Stack,
  Tab,
  Table,
  TableContainer,
  TabList,
  Tabs,
  Tbody,
  Td,
  Tr,
  useDisclosure,
} from "@chakra-ui/react";
import { Link, useNavigate } from "react-router-dom";
import { useAtom, useAtomValue } from "jotai";
import { ALL_SHIPMENTS_QUERY } from "queries/queries";
import { AddIcon } from "@chakra-ui/icons";
import { TableSkeleton } from "components/Skeletons";
import {
  CellContext,
  ColumnDef,
  FilterFn,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  Row,
  useReactTable,
} from "@tanstack/react-table";
import { createOptions } from "utils/filterOptions";
import { formatWeight, formatMonetaryValue, removeFilter } from "utils/helpers";
import { useAuthorization } from "hooks/useAuthorization";
import { FilteringSortingTableHeader } from "components/Table/TableHeader";
import ColumnSelector from "components/Table/ColumnSelector";
import { globalFilterFn, isGloballySearchable } from "components/Table/globalFilter";
import { GlobalFilter } from "components/Table/GlobalFilter";
import { FilterPanel } from "@boxtribute/shared-components/filter/FilterPanel";
import { BaseOrgCell, BoxesCell, StateCell } from "./components/TableCells";
import { useLoadAndSetGlobalPreferences } from "hooks/useLoadAndSetGlobalPreferences";
import { selectedBaseIdAtom } from "stores/globalPreferenceStore";
import { shipmentsDirectionAtom } from "stores/globalCacheStore";
import { SendingIcon } from "components/Icon/Transfer/SendingIcon";
import { ReceivingIcon } from "components/Icon/Transfer/ReceivingIcon";
import { ShipmentState } from "queries/types";
import { DateCell } from "components/Table/Cells";
import ShipmentExportButton from "./components/ShipmentExportButton";
import { ShipmentFilter } from "./components/ShipmentFilter";
import { ShipmentFilterChips } from "./components/ShipmentFilterChips";
import type { ShipmentColumnFilter, ShipmentFilterId } from "./components/types";
import { useTranslation } from "react-i18next";
import i18next from "@boxtribute/shared-components/utils/i18n";

// TODO: Revisit this after gql.tada merge
type ShipmentRow = {
  id: string;
  labelIdentifier: string;
  direction: "Sending" | "Receiving";
  sourceBaseOrg: { id: string; base: string; organisation: string };
  targetBaseOrg: { id: string; base: string; organisation: string };
  state: ShipmentState | null | undefined;
  boxes: number;
  estimatedWeight: number | null;
  estimatedMonetaryValue: number | null;
  weightUnit: string | null;
  currency: string | null;
  lastUpdated: Date | undefined;
  href: string;
};

type ShipmentFilterMatcher = (row: ShipmentRow, selected: string[]) => boolean;

// Column filters: each matcher checks a row against the selected values of one filter dimension
const shipmentFilterMatchers: Record<string, ShipmentFilterMatcher> = {
  direction: (row, selected) => selected.includes(row.direction),
  sourceBaseOrg: (row, selected) => selected.includes(row.sourceBaseOrg.id),
  targetBaseOrg: (row, selected) => selected.includes(row.targetBaseOrg.id),
  state: (row, selected) => row.state != null && selected.includes(row.state),
};

const matchesShipmentFilter = (columnId: string, row: ShipmentRow, value: unknown): boolean => {
  const selected = Array.isArray(value) ? value.map(String) : [String(value)];
  return selected.length === 0 || shipmentFilterMatchers[columnId](row, selected);
};

const shipmentColumnFilterFn: FilterFn<ShipmentRow> = (row, columnId, filterValue) =>
  matchesShipmentFilter(columnId, row.original, filterValue);
shipmentColumnFilterFn.autoRemove = (val: unknown) => !val || (Array.isArray(val) && !val.length);

const formatBaseOrgText = (value: { base: string; organisation: string }) =>
  `${value.base} ${value.organisation}`;

const formatBoxesText = (value: number) =>
  value === 1 ? "1 box" : value > 1 ? i18next.t("valueBoxes", "{{value}} boxes", { value }) : "";

function ShipmentsOverviewView() {
  const { t } = useTranslation();
  const { isLoading: isGlobalStateLoading } = useLoadAndSetGlobalPreferences();
  const authorize = useAuthorization();
  const showWeightAndValue = authorize({ minBeta: 7 });
  const baseId = useAtomValue(selectedBaseIdAtom);
  const navigate = useNavigate();
  const [direction, setDirection] = useAtom(shipmentsDirectionAtom);
  const filterDisclosure = useDisclosure();

  // fetch shipments data
  const { loading, error, data } = useQuery(ALL_SHIPMENTS_QUERY, {
    // returns cache first, but syncs with server in background
    fetchPolicy: "cache-and-network",
    variables: { baseId },
    skip: isGlobalStateLoading || baseId === "0",
  });

  // transform shipments data for UI
  const rowData: ShipmentRow[] = useMemo(
    () =>
      data?.shipments
        .filter(
          (shipment) =>
            (shipment.sourceBase.id === baseId || shipment.targetBase.id === baseId) &&
            shipment.direction !== "Indeterminate",
        )
        .map((element) => {
          // Map GraphQL direction to UI direction
          const uiDirection = element.direction === "Outgoing" ? "Sending" : "Receiving";

          const shipmentRow: ShipmentRow = {
            id: element.id,
            labelIdentifier: element.labelIdentifier,
            direction: uiDirection,
            sourceBaseOrg: {
              id: element.sourceBase.id,
              base: element.sourceBase.name,
              organisation: element.sourceBase.organisation.name,
            },
            targetBaseOrg: {
              id: element.targetBase.id,
              base: element.targetBase.name,
              organisation: element.targetBase.organisation.name,
            },
            state: element.state,
            boxes: 0,
            estimatedWeight: null,
            estimatedMonetaryValue: null,
            weightUnit: null,
            currency: element.sourceBase.monetaryCurrencyCode,
            lastUpdated: undefined,
            href: element.id,
          };

          // counting of boxes from details
          const activeDetails = element.details.filter(
            (detail) => detail.removedOn == null && detail.lostOn == null,
          );
          const uniqueBoxIds = activeDetails.reduce((accumulator, detail) => {
            const boxId = detail.box.labelIdentifier;
            accumulator[boxId] = (accumulator[boxId] || 0) + 1;
            return accumulator;
          }, {});
          shipmentRow.boxes = Object.keys(uniqueBoxIds).length;

          const hasWeight = activeDetails.some((detail) => detail.box.weight != null);
          if (hasWeight) {
            shipmentRow.estimatedWeight = activeDetails.reduce(
              (total, detail) => total + (detail.box.weight ?? 0),
              0,
            );
            shipmentRow.weightUnit =
              activeDetails.find((detail) => detail.box.weightDisplayUnit?.symbol)?.box
                .weightDisplayUnit?.symbol ?? null;
          }

          const hasMonetaryValue = activeDetails.some((detail) => detail.box.monetaryValue != null);
          if (hasMonetaryValue) {
            shipmentRow.estimatedMonetaryValue = activeDetails.reduce(
              (total, detail) => total + (detail.box.monetaryValue ?? 0),
              0,
            );
          }

          // calculate last updated
          const shipmentUpdateDateTimes = [
            element.startedOn,
            element.sentOn,
            element.receivingStartedOn,
            element.completedOn,
            element.canceledOn,
          ].concat(
            // append all DateTimes in the ShipmentDetails
            element.details
              .reduce(
                (accumulator, detail) =>
                  accumulator
                    .concat(detail.createdOn)
                    .concat(detail.removedOn || "")
                    .concat(detail.lostOn || ""),
                [] as string[],
              )
              .filter((date) => Boolean(date)),
          );

          // get max date for last updates
          shipmentRow.lastUpdated = new Date(
            Math.max(...shipmentUpdateDateTimes.map((date) => new Date(date!).getTime())),
          );

          return shipmentRow;
        }) ?? [],
    [data, baseId],
  );

  const nonCompletedStates = ["Completed", "Canceled", "Lost"];

  // Derive unique source/target base options from all data for the filter panel
  const sourceBaseOptions = useMemo(
    () => createOptions(rowData, "sourceBaseOrg", (v) => `${v.base} (${v.organisation})`),
    [rowData],
  );

  const targetBaseOptions = useMemo(
    () => createOptions(rowData, "targetBaseOrg", (v) => `${v.base} (${v.organisation})`),
    [rowData],
  );

  // Define columns — source/target headers depend on current direction
  const columns = useMemo<ColumnDef<ShipmentRow, any>[]>(
    () => [
      {
        // Hidden column used as a filter dimension controlled by the direction tabs
        header: "Direction",
        accessorKey: "direction",
        id: "direction",
        filterFn: shipmentColumnFilterFn,
        enableHiding: false,
        meta: { globallySearchable: false },
      },
      {
        header: "Shipment ID",
        accessorKey: "labelIdentifier",
        id: "labelIdentifier",
        enableColumnFilter: false,
      },
      {
        header: direction === "Receiving" ? "Sent from" : "Base",
        accessorKey: "sourceBaseOrg",
        id: "sourceBaseOrg",
        cell: BaseOrgCell,
        filterFn: shipmentColumnFilterFn,
        meta: { getSearchText: formatBaseOrgText },
      },
      {
        header: direction === "Receiving" ? "Base" : "Sent to",
        accessorKey: "targetBaseOrg",
        id: "targetBaseOrg",
        cell: BaseOrgCell,
        filterFn: shipmentColumnFilterFn,
        meta: { getSearchText: formatBaseOrgText },
      },
      {
        header: "Status",
        accessorKey: "state",
        id: "state",
        cell: StateCell,
        filterFn: shipmentColumnFilterFn,
      },
      {
        header: "Last Updated",
        accessorKey: "lastUpdated",
        id: "lastUpdated",
        enableColumnFilter: false,
        cell: DateCell,
        sortingFn: "datetime",
      },
      {
        header: "Contains",
        accessorKey: "boxes",
        id: "boxes",
        cell: BoxesCell,
        enableColumnFilter: false,
        meta: { getSearchText: formatBoxesText },
      },
      ...(showWeightAndValue
        ? [
            {
              header: "Est. weight",
              accessorKey: "estimatedWeight",
              id: "estimatedWeight",
              enableColumnFilter: false,
              meta: {
                getSearchText: (value: number | null, row: ShipmentRow) =>
                  formatWeight(value, row.weightUnit),
              },
              cell: ({ getValue, row }: CellContext<ShipmentRow, number | null>) =>
                formatWeight(getValue(), row.original.weightUnit),
              sortingFn: (rowA: Row<ShipmentRow>, rowB: Row<ShipmentRow>, columnId: string) =>
                (rowA.getValue<number | null>(columnId) ?? -1) -
                (rowB.getValue<number | null>(columnId) ?? -1),
            },
            {
              header: "Est. value",
              accessorKey: "estimatedMonetaryValue",
              id: "estimatedMonetaryValue",
              enableColumnFilter: false,
              meta: {
                getSearchText: (value: number | null, row: ShipmentRow) =>
                  formatMonetaryValue(value, row.currency),
              },
              cell: ({ getValue, row }: CellContext<ShipmentRow, number | null>) =>
                formatMonetaryValue(getValue(), row.original.currency),
              sortingFn: (rowA: Row<ShipmentRow>, rowB: Row<ShipmentRow>, columnId: string) =>
                (rowA.getValue<number | null>(columnId) ?? -1) -
                (rowB.getValue<number | null>(columnId) ?? -1),
            },
          ]
        : []),
    ],
    [direction, showWeightAndValue],
  );

  const table = useReactTable({
    columns,
    data: rowData,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    globalFilterFn,
    getColumnCanGlobalFilter: isGloballySearchable,
    defaultColumn: { sortDescFirst: false, sortUndefined: false },
    initialState: {
      columnVisibility: { direction: false },
      columnFilters: [{ id: "direction", value: [direction] }],
      sorting: [{ id: "lastUpdated", desc: true }],
    },
  });

  const { globalFilter } = table.getState();
  const columnFilters = table.getState().columnFilters;

  const handleDirectionChange = useCallback(() => {
    const newDir = direction === "Receiving" ? "Sending" : "Receiving";
    setDirection(newDir);
    table.getColumn("direction")?.setFilterValue([newDir]);
  }, [direction, setDirection, table]);

  const handleApplyFilters = useCallback(
    (newFilters: ShipmentColumnFilter[]) => {
      // Preserve the direction filter when applying panel filters
      table.setColumnFilters([{ id: "direction", value: [direction] }, ...newFilters]);
    },
    [direction, table],
  );

  const handleRemoveFilter = useCallback(
    (filterId: ShipmentFilterId, valueToRemove?: string) => {
      removeFilter(filterId, valueToRemove, columnFilters, table.setColumnFilters);
    },
    [columnFilters, table],
  );

  const handleClearFilters = useCallback(() => {
    // Clear all panel filters but keep the direction filter
    table.setColumnFilters([{ id: "direction", value: [direction] }]);
  }, [direction, table]);

  // Filters without the hidden direction dimension (shown in FilterChips and passed to ShipmentFilter)
  const visibleFilters = useMemo<ShipmentColumnFilter[]>(
    () => columnFilters.filter((f) => f.id !== "direction") as ShipmentColumnFilter[],
    [columnFilters],
  );

  // Rows filtered by all active panel/column filters and global filter, but NOT by direction.
  // Passed to ShipmentExportButton so the export covers both Sending and Receiving shipments
  // that match the current filter state, with direction determined by the export popover checkboxes.
  // Same columns and search as the main table, minus the direction dimension, so that export and
  // tab counts cover both directions
  const nonDirectionTable = useReactTable({
    columns,
    data: rowData,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    globalFilterFn,
    getColumnCanGlobalFilter: isGloballySearchable,
    state: { columnFilters: visibleFilters, globalFilter },
  });

  const nonDirectionRowModel = nonDirectionTable.getFilteredRowModel();
  const nonDirectionFilteredData = useMemo(
    () => nonDirectionRowModel.rows.map((row) => row.original),
    [nonDirectionRowModel],
  );

  // Tab counts reflect all active column/search filters but exclude completed/canceled/lost states
  const receivingCount = nonDirectionFilteredData.filter(
    (row) => row.direction === "Receiving" && !nonCompletedStates.includes(row.state!),
  ).length;
  const sendingCount = nonDirectionFilteredData.filter(
    (row) => row.direction === "Sending" && !nonCompletedStates.includes(row.state!),
  ).length;

  // error and loading handling
  let shipmentsTable: JSX.Element;
  if (error) {
    shipmentsTable = (
      <Alert status="error" data-testid="ErrorAlert">
        <AlertIcon />
        {t(
          "couldNotFetchShipmentDataPleaseTry",
          "Could not fetch shipment data! Please try reloading the page.",
        )}
      </Alert>
    );
  } else if (loading || isGlobalStateLoading) {
    shipmentsTable = <TableSkeleton />;
  } else {
    shipmentsTable = (
      <TableContainer>
        <Table>
          <FilteringSortingTableHeader table={table} hideColumnFilters={true} />
          <Tbody>
            {table.getRowModel().rows.map((row) => (
              <Tr
                key={row.id}
                onClick={() => navigate(row.original.href)}
                _hover={{ bg: "gray.100" }}
                cursor="pointer"
              >
                {row.getVisibleCells().map((cell) => (
                  <Td key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</Td>
                ))}
              </Tr>
            ))}
          </Tbody>
        </Table>
      </TableContainer>
    );
  }

  return (
    <>
      <Heading fontWeight="bold" mb={4} as="h2">
        {t("manageShipments", "Manage Shipments")}
      </Heading>
      <HStack my={4} spacing={4} justifyContent="space-between" flexWrap="wrap">
        <Stack direction="row" spacing={4}>
          <Link to="create">
            <Button leftIcon={<AddIcon />} borderRadius="0">
              {t("createShipment", "Create Shipment")}
            </Button>
          </Link>
          <ShipmentExportButton filteredRowData={nonDirectionFilteredData} />
        </Stack>
        <Spacer />
        <HStack spacing={2}>
          <ColumnSelector
            availableColumns={table.getAllLeafColumns().filter((column) => column.getCanHide())}
          />
          <GlobalFilter
            globalFilter={table.getState().globalFilter ?? ""}
            setGlobalFilter={table.setGlobalFilter}
          />
          <FilterPanel
            isOpen={filterDisclosure.isOpen}
            onOpen={filterDisclosure.onOpen}
            onClose={filterDisclosure.onClose}
          >
            <ShipmentFilter
              isOpen={filterDisclosure.isOpen}
              onClose={filterDisclosure.onClose}
              columnFilters={visibleFilters}
              onApplyFilters={handleApplyFilters}
              sourceBaseOptions={sourceBaseOptions}
              targetBaseOptions={targetBaseOptions}
            />
          </FilterPanel>
        </HStack>
      </HStack>
      <Tabs
        index={direction === "Receiving" ? 0 : 1}
        variant="enclosed-colored"
        onChange={handleDirectionChange}
      >
        <TabList>
          <Tab
            flex={1}
            color={direction === "Receiving" ? "blue.500" : "inherit"}
            fontWeight={direction === "Receiving" ? "bold" : "inherit"}
            textTransform="uppercase"
          >
            <ReceivingIcon mr={2} />{" "}
            {t("receivingCount", "Receiving ({{receivingCount}})", { receivingCount })}
          </Tab>
          <Tab
            flex={1}
            color={direction === "Sending" ? "blue.500" : "inherit"}
            fontWeight={direction === "Sending" ? "bold" : "inherit"}
            textTransform="uppercase"
          >
            <SendingIcon mr={2} />{" "}
            {t("sendingCount", "Sending ({{sendingCount}})", { sendingCount })}
          </Tab>
        </TabList>
      </Tabs>
      <ShipmentFilterChips
        filters={visibleFilters}
        sourceBaseOptions={sourceBaseOptions}
        targetBaseOptions={targetBaseOptions}
        onRemoveFilter={handleRemoveFilter}
        onClearAllFilters={handleClearFilters}
      />
      <br />
      {shipmentsTable}
    </>
  );
}

export default ShipmentsOverviewView;
