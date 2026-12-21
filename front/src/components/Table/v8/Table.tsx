import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  InitialTableState,
  useReactTable,
} from "@tanstack/react-table";
import { Table, TableContainer, Tbody, Td, Tr } from "@chakra-ui/react";
import { FilteringSortingTableHeader } from "./TableHeader";

interface IFilteringSortingTableProps<T> {
  columns: ColumnDef<T, any>[];
  tableData: T[];
  initialState?: Partial<InitialTableState>;
  testId?: string;
  onRowClick?: (row: T) => void;
}

export function FilteringSortingTable<T>({
  columns,
  tableData,
  initialState = {},
  testId,
  onRowClick,
}: IFilteringSortingTableProps<T>) {
  const table = useReactTable({
    columns,
    data: tableData,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    // v7 sorted ascending first on every column
    defaultColumn: { sortDescFirst: false, sortUndefined: false },
    initialState,
  });

  return (
    <TableContainer data-testid={testId}>
      <Table>
        <FilteringSortingTableHeader table={table} />
        <Tbody>
          {table.getRowModel().rows.map((row) => (
            <Tr
              key={row.id}
              cursor={onRowClick ? "pointer" : undefined}
              _hover={onRowClick ? { bg: "gray.50" } : undefined}
              onClick={onRowClick ? () => onRowClick(row.original) : undefined}
            >
              {row.getVisibleCells().map((cell) => (
                <Td key={cell.id} isNumeric={cell.column.columnDef.meta?.isNumeric}>
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </Td>
              ))}
            </Tr>
          ))}
        </Tbody>
      </Table>
    </TableContainer>
  );
}
