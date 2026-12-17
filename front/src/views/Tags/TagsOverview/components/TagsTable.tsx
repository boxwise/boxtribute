import {
  ColumnDef,
  FilterFn,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { Table, Tr, Tbody, Td, Spacer, Flex, HStack, Box } from "@chakra-ui/react";
import { IUseTableConfigReturnType } from "hooks/useTableConfig";
import { FilteringSortingTableHeader } from "components/Table/v8/TableHeader";
import ColumnSelector from "components/Table/v8/ColumnSelector";
import { GlobalFilter } from "components/Table/GlobalFilter";
import { formatDateText } from "components/Table/Cells";
import { TagRow } from "./transformers";
import IndeterminateCheckbox from "views/Boxes/components/Checkbox";
import { TagsActions } from "views/Tags/TagsOverview/components/TagsActions";
import { useTagsActions } from "views/Tags/hooks/useTagsActions";
import { useMemo } from "react";

type TagsTableProps = {
  tableConfig: IUseTableConfigReturnType;
  tableData: TagRow[];
  columns: ColumnDef<TagRow, any>[];
  onRowClick: (tagId: string) => void;
};

// Matches against displayed text so that date cells are searchable as rendered
const globalFilterFn: FilterFn<TagRow> = (row, columnId, filterValue) => {
  const value = row.getValue<unknown>(columnId);
  const text = value instanceof Date ? formatDateText(value) : String(value ?? "");
  return text.toLowerCase().includes(String(filterValue).toLowerCase());
};

const selectionColumn: ColumnDef<TagRow, any> = {
  id: "selection",
  enableSorting: false,
  enableColumnFilter: false,
  enableHiding: false,
  header: ({ table }) => (
    <IndeterminateCheckbox
      checked={table.getIsAllRowsSelected()}
      indeterminate={table.getIsSomeRowsSelected()}
      onChange={table.getToggleAllRowsSelectedHandler()}
    />
  ),
  cell: ({ row }) => (
    <IndeterminateCheckbox
      checked={row.getIsSelected()}
      indeterminate={row.getIsSomeSelected()}
      onChange={row.getToggleSelectedHandler()}
    />
  ),
};

export function TagsTable({ tableConfig, tableData, columns, onRowClick }: TagsTableProps) {
  const columnsWithSelection = useMemo(() => [selectionColumn, ...columns], [columns]);

  const table = useReactTable({
    columns: columnsWithSelection,
    data: tableData,
    getRowId: (row) => row.id,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    globalFilterFn,
    getColumnCanGlobalFilter: (column) => column.id !== "selection",
    // v7 sorted ascending first on every column
    defaultColumn: { sortDescFirst: false, sortUndefined: false },
    initialState: {
      columnVisibility: Object.fromEntries(
        (tableConfig.getHiddenColumns() ?? []).map((columnId) => [columnId, false]),
      ),
      sorting: tableConfig.getSortBy().map(({ id, desc }) => ({ id, desc: !!desc })),
      columnFilters: tableConfig.getColumnFilters(),
      globalFilter: tableConfig.getGlobalFilter(),
    },
  });

  const selectedRows = table.getSelectedRowModel().flatRows;
  const { onDeleteTags, actionsAreLoading } = useTagsActions(selectedRows);

  return (
    <Flex direction="column" height="100%">
      <Flex alignItems="center" flexWrap="wrap" key="columnSelector" flex="none">
        <TagsActions
          selectedTags={selectedRows}
          onDeleteTags={onDeleteTags}
          actionsAreLoading={actionsAreLoading}
        />
        <Spacer />
        <HStack spacing={2} mb={2}>
          <ColumnSelector
            availableColumns={table.getAllLeafColumns().filter((column) => column.getCanHide())}
          />
          <GlobalFilter
            globalFilter={table.getState().globalFilter}
            setGlobalFilter={table.setGlobalFilter}
          />
        </HStack>
      </Flex>
      <Box overflowX="auto">
        <Table key="tags-table">
          <FilteringSortingTableHeader table={table} hideColumnFilters={true} />
          <Tbody>
            {table.getRowModel().rows.map((row) => (
              <Tr key={row.id} onClick={() => onRowClick(row.original.id)} cursor="pointer">
                {row.getVisibleCells().map((cell) => (
                  <Td key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</Td>
                ))}
              </Tr>
            ))}
          </Tbody>
        </Table>
      </Box>
    </Flex>
  );
}
