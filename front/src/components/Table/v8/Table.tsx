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

interface IFilteringSortingTableProps {
  columns: ColumnDef<any, any>[];
  tableData: any[];
  initialState?: Partial<InitialTableState>;
}

export function FilteringSortingTable({
  columns,
  tableData,
  initialState = {},
}: IFilteringSortingTableProps) {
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
    <TableContainer>
      <Table>
        <FilteringSortingTableHeader table={table} />
        <Tbody>
          {table.getRowModel().rows.map((row) => (
            <Tr key={row.id}>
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
