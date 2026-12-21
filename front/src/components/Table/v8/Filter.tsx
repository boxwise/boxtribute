import { Column, FilterFn, RowData, Table } from "@tanstack/react-table";
import { useMemo } from "react";
import { computeSelectOptions, SelectColumnFilterUI } from "../Filter";

declare module "@tanstack/react-table" {
  // eslint-disable-next-line no-unused-vars
  interface ColumnMeta<TData extends RowData, TValue> {
    /** Filter UI rendered in the column header (see FilteringSortingTableHeader). */
    Filter?: (props: { column: Column<TData, TValue>; table: Table<TData> }) => React.ReactNode;
    /** Right-aligns the header and cells of the column. */
    isNumeric?: boolean;
  }
}

export function SelectColumnFilter({
  column,
  table,
}: {
  column: Column<any, any>;
  table: Table<any>;
}) {
  const { id } = column;
  const preFilteredRows = table.getPreFilteredRowModel().flatRows;
  const options = useMemo(
    () => computeSelectOptions(preFilteredRows, id, (row, columnId) => row.getValue(columnId)),
    [id, preFilteredRows],
  );
  const header = column.columnDef.header;

  return (
    <SelectColumnFilterUI
      options={options}
      render={() => (typeof header === "string" ? header : id)}
      filterValue={column.getFilterValue()}
      setFilter={column.setFilterValue}
      id={id}
    />
  );
}

export const includesSomeObjectFilterFn: FilterFn<any> = (row, columnId, filterValue) => {
  const rowValue = row.getValue<any>(columnId);
  return Boolean(rowValue && filterValue.some((filterId) => rowValue.id === filterId));
};
includesSomeObjectFilterFn.autoRemove = (val) => !val || !val.length;

export const includesOneOfMultipleStringsFilterFn: FilterFn<any> = (row, columnId, filterValue) => {
  const rowValue = row.getValue<any>(columnId);
  return Boolean(
    typeof rowValue === "string" &&
    rowValue.length &&
    Array.isArray(filterValue) &&
    filterValue.some((val) => val === rowValue),
  );
};
includesOneOfMultipleStringsFilterFn.autoRemove = (val) => !val || !val.length;
