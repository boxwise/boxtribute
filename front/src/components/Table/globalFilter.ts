import type { Column, FilterFn, RowData } from "@tanstack/react-table";
import { formatDateText } from "components/Table/Cells";

declare module "@tanstack/react-table" {
  // eslint-disable-next-line no-unused-vars
  interface ColumnMeta<TData extends RowData, TValue> {
    /** Text the cell displays; the global filter matches against it. */
    getSearchText?: (value: TValue, row: TData) => string;
    /** Set to false to exclude the column from the global filter. */
    globallySearchable?: boolean;
  }
}

// Matches the displayed text of each cell, so search results agree with what the user sees
export const globalFilterFn: FilterFn<any> = (row, columnId, filterValue) => {
  const meta = row.getAllCells().find((cell) => cell.column.id === columnId)?.column.columnDef.meta;
  const value = row.getValue<unknown>(columnId);
  let text: string;
  if (meta?.getSearchText) text = meta.getSearchText(value, row.original);
  else if (value instanceof Date) text = formatDateText(value);
  else text = String(value ?? "");
  return text.toLowerCase().includes(String(filterValue).toLowerCase());
};
globalFilterFn.autoRemove = (val) => !val;

export const isGloballySearchable = (column: Column<any, unknown>): boolean =>
  column.columnDef.meta?.globallySearchable !== false;
