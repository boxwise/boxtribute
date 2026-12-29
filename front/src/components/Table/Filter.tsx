import {
  IconButton,
  Popover,
  PopoverArrow,
  PopoverBody,
  PopoverContent,
  PopoverTrigger as OrigPopoverTrigger,
  Portal,
} from "@chakra-ui/react";
import { Select } from "chakra-react-select";
import { Column, FilterFn, RowData, Table } from "@tanstack/react-table";
import { FC, ReactNode, useMemo } from "react";
import { MdFilterList, MdFilterListAlt } from "react-icons/md";
import { useTranslation } from "react-i18next";

// Fix for https://github.com/chakra-ui/chakra-ui/issues/5896
export const PopoverTrigger: FC<{ children: ReactNode }> = OrigPopoverTrigger;

export interface ISelectOption {
  label: string;
  value: string | object;
}

// Utility Function to show Objects in filter in a more readible way
function ObjectToString(object: object) {
  return Object.values(object).join(" - ");
}

export function computeSelectOptions(
  rows: any[],
  id: string,
  getValue: (row: any, columnId: string) => any,
): ISelectOption[] {
  const groupedOptionLabels = new Set<string | number>();
  const optionValues = {};
  rows.forEach((row) => {
    const value = getValue(row, id);
    // If the data passed to the table is more complex than a string we need to pass IDs as value
    if (Array.isArray(value)) {
      // E.g. TagsCell on BoxesView contains a list of tags
      value.forEach((element: { name: string }) => {
        const objectToString = ObjectToString(element);
        groupedOptionLabels.add(objectToString);
        optionValues[objectToString] = element;
      });
    } else if (typeof value === "object" && value !== null) {
      const objectToString = ObjectToString(value);
      groupedOptionLabels.add(objectToString);
      if (id === "product") {
        // Show gender info for BoxesView product filter
        optionValues[objectToString] = {
          id: value.id,
          name: `${value.name} (${getValue(row, "gender")?.name})`,
        };
      } else {
        optionValues[objectToString] = value;
      }
    } else if (value !== undefined) {
      groupedOptionLabels.add(value);
      optionValues[value] = value;
    }
  });

  return Array.from(groupedOptionLabels.values())
    .map(
      (label) =>
        ({
          label: optionValues[label].name ?? label,
          value: optionValues[label].id ?? optionValues[label],
        }) as ISelectOption,
    )
    .sort((a, b) => a.label.localeCompare(b.label));
}

export function SelectColumnFilterUI({
  options,
  render,
  filterValue,
  setFilter,
  id,
}: {
  options: ISelectOption[];
  render: (type: "Header" | "Footer" | string, props?: object) => React.ReactNode;
  filterValue: any;
  setFilter: any;
  id: string;
}) {
  const { t } = useTranslation();
  // Render a multi-select box
  return (
    <Popover isLazy={true}>
      <PopoverTrigger>
        <IconButton
          size="xs"
          background="inherit"
          icon={filterValue ? <MdFilterListAlt /> : <MdFilterList />}
          aria-label={t("filterForRender", "Filter for '{{render}}'", { render: render("Header") })}
          data-testid={`filter-${id}`}
        />
      </PopoverTrigger>
      <Portal>
        <PopoverContent>
          <PopoverArrow />
          <PopoverBody textStyle="h1">
            <Select
              size="sm"
              // filterValue is an array of IDs; display the matching options
              value={options.filter((o) => filterValue?.includes(o.value))}
              placeholder={t("all", "All")}
              onChange={(selectedOptions) => {
                setFilter(
                  selectedOptions.map((selectedOption) => selectedOption.value) || undefined,
                );
              }}
              options={options}
              isMulti
            />
          </PopoverBody>
        </PopoverContent>
      </Portal>
    </Popover>
  );
}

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
