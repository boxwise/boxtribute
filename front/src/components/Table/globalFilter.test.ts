import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  ColumnDef,
  getCoreRowModel,
  getFilteredRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { globalFilterFn, isGloballySearchable } from "./globalFilter";

type Row = { name: string; createdOn: Date; boxes: number; secret: string };

const columns: ColumnDef<Row, any>[] = [
  { id: "name", accessorKey: "name" },
  { id: "createdOn", accessorKey: "createdOn" },
  {
    id: "boxes",
    accessorKey: "boxes",
    meta: { getSearchText: (value: number) => (value === 1 ? "1 box" : `${value} boxes`) },
  },
  { id: "secret", accessorKey: "secret", meta: { globallySearchable: false } },
];

const data: Row[] = [
  { name: "Hoodie", createdOn: new Date("2023-01-15T10:00:00Z"), boxes: 2, secret: "abc" },
  { name: "Diapers", createdOn: new Date("2024-06-01T10:00:00Z"), boxes: 1, secret: "xyz" },
];

const renderFilteredNames = (globalFilter: string) => {
  const { result } = renderHook(() =>
    useReactTable({
      columns,
      data,
      globalFilterFn,
      getColumnCanGlobalFilter: isGloballySearchable,
      getCoreRowModel: getCoreRowModel(),
      getFilteredRowModel: getFilteredRowModel(),
      initialState: { globalFilter },
    }),
  );
  return result.current.getFilteredRowModel().rows.map((row) => row.original.name);
};

describe("globalFilterFn", () => {
  it("matches the formatted text of date cells", () => {
    expect(renderFilteredNames("jun 2024")).toEqual(["Diapers"]);
  });

  it("matches the text from getSearchText instead of the raw value", () => {
    expect(renderFilteredNames("2 boxes")).toEqual(["Hoodie"]);
    expect(renderFilteredNames("1 box")).toEqual(["Diapers"]);
  });

  it("ignores columns excluded from the global filter", () => {
    expect(renderFilteredNames("xyz")).toEqual([]);
    expect(
      isGloballySearchable({ columnDef: { meta: { globallySearchable: false } } } as any),
    ).toBe(false);
  });

  it("updates the matches when the filter changes", () => {
    const { result } = renderHook(() =>
      useReactTable({
        columns,
        data,
        globalFilterFn,
        getColumnCanGlobalFilter: isGloballySearchable,
        getCoreRowModel: getCoreRowModel(),
        getFilteredRowModel: getFilteredRowModel(),
      }),
    );
    act(() => result.current.setGlobalFilter("hood"));
    expect(result.current.getFilteredRowModel().rows.map((row) => row.original.name)).toEqual([
      "Hoodie",
    ]);
  });
});
