import { ReactNode, useMemo, useState } from "react";
import { Box, Table, TableContainer, Tbody, Td, Th, Thead, Tr } from "@chakra-ui/react";
import { TriangleDownIcon, TriangleUpIcon } from "@chakra-ui/icons";
import { useTranslation } from "react-i18next";

export type SortValue = string | number | null | undefined;

export interface ISortableColumn<T> {
  id: string;
  header: string;
  render: (row: T) => ReactNode;
  /** The column is not sortable if not provided */
  sortValue?: (row: T) => SortValue;
  isNumeric?: boolean;
}

interface ISortableTableProps<T> {
  columns: ISortableColumn<T>[];
  rows: T[];
  getRowId: (row: T, index: number) => string;
  defaultSort: { columnId: string; descending: boolean };
  onRowClick?: (row: T) => void;
  testId?: string;
}

const compare = (a: SortValue, b: SortValue) => {
  if (typeof a === "number" && typeof b === "number") return a - b;
  return String(a).localeCompare(String(b), undefined, { sensitivity: "base", numeric: true });
};

/** Table that is sorted on the client. Empty values are always listed last. */
function SortableTable<T>({
  columns,
  rows,
  getRowId,
  defaultSort,
  onRowClick,
  testId,
}: ISortableTableProps<T>) {
  const { t } = useTranslation();
  const [sort, setSort] = useState(defaultSort);

  const sortedRows = useMemo(() => {
    const sortValue = columns.find((column) => column.id === sort.columnId)?.sortValue;
    if (!sortValue) return rows;
    const isEmpty = (value: SortValue) => value == null || value === "";
    return rows
      .map((row, index) => ({ row, index, value: sortValue(row) }))
      .sort((a, b) => {
        if (isEmpty(a.value) || isEmpty(b.value)) {
          return Number(isEmpty(a.value)) - Number(isEmpty(b.value)) || a.index - b.index;
        }
        return (sort.descending ? -1 : 1) * compare(a.value, b.value) || a.index - b.index;
      })
      .map(({ row }) => row);
  }, [columns, rows, sort]);

  const toggleSort = (columnId: string) =>
    setSort((current) =>
      current.columnId === columnId
        ? { columnId, descending: !current.descending }
        : { columnId, descending: false },
    );

  return (
    <TableContainer data-testid={testId}>
      <Table size="sm" variant="simple">
        <Thead>
          <Tr>
            {columns.map((column) => {
              const isSorted = sort.columnId === column.id;
              return (
                <Th
                  key={column.id}
                  isNumeric={column.isNumeric}
                  aria-sort={isSorted ? (sort.descending ? "descending" : "ascending") : undefined}
                  cursor={column.sortValue ? "pointer" : "default"}
                  userSelect="none"
                  onClick={column.sortValue ? () => toggleSort(column.id) : undefined}
                >
                  {column.header}
                  {isSorted && (
                    <Box as="span" ml={1} fontSize="2xs">
                      {sort.descending ? (
                        <TriangleDownIcon aria-label={t("sortedDescending", "sorted descending")} />
                      ) : (
                        <TriangleUpIcon aria-label={t("sortedAscending", "sorted ascending")} />
                      )}
                    </Box>
                  )}
                </Th>
              );
            })}
          </Tr>
        </Thead>
        <Tbody>
          {sortedRows.map((row, index) => (
            <Tr
              key={getRowId(row, index)}
              cursor={onRowClick ? "pointer" : "default"}
              _hover={onRowClick ? { bg: "gray.50" } : undefined}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
            >
              {columns.map((column) => (
                <Td key={column.id} isNumeric={column.isNumeric}>
                  {column.render(row)}
                </Td>
              ))}
            </Tr>
          ))}
        </Tbody>
      </Table>
    </TableContainer>
  );
}

export default SortableTable;
