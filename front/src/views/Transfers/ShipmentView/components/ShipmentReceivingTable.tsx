import {
  Box,
  Box as BoxWrapper,
  chakra,
  Flex,
  IconButton,
  Spacer,
  Table,
  TableContainer,
  Text,
  Tbody,
  Td,
  Th,
  Thead,
  Tr,
  useBreakpointValue,
  Wrap,
  WrapItem,
} from "@chakra-ui/react";
import { BsFillChatDotsFill, BsFillCheckCircleFill } from "react-icons/bs";

import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { TriangleDownIcon, TriangleUpIcon, ArrowUpDownIcon } from "@chakra-ui/icons";
import { useTranslation } from "react-i18next";

export interface IShipmentReceivingRow {
  id: string | undefined;
  labelIdentifier: string;
  product: string | undefined;
  comment: string | null | undefined;
  gender: string | null | undefined;
  size: string | null | undefined;
  items: number;
  autoMatchingTargetProduct: object | null | undefined;
}

interface IShipmentReceivingTablePros {
  columns: ColumnDef<IShipmentReceivingRow>[];
  data: IShipmentReceivingRow[];
  onReconciliationBox: (id: string) => void;
}

function ShipmentReceivingTable({
  columns,
  data: tableData,
  onReconciliationBox,
}: IShipmentReceivingTablePros) {
  const { t } = useTranslation();
  const table = useReactTable({
    columns,
    data: tableData,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    defaultColumn: { sortDescFirst: false, sortUndefined: false },
  });

  const maxTableWidth = useBreakpointValue({ base: "full", md: "100%" });

  return (
    <BoxWrapper overflowX="hidden" border={1} borderColor="black" borderWidth="1px">
      <TableContainer maxW={maxTableWidth}>
        <Table variant="simple" size="sm" borderColor="black">
          <Thead borderColor="black" borderWidth="1px">
            {table.getHeaderGroups().map((headerGroup) => (
              <Tr key={headerGroup.id}>
                <Th
                  style={{
                    borderBottom: "1px solid black",
                  }}
                  colSpan={3}
                >
                  <Flex direction="row" alignContent="space-between" justifyContent="space-between">
                    {headerGroup.headers.map((header) => {
                      const sorted = header.column.getIsSorted();
                      const title = flexRender(header.column.columnDef.header, header.getContext());
                      return (
                        <Flex alignItems="center" key={header.id}>
                          {title}
                          <Spacer />
                          <chakra.span pl="1">
                            <IconButton
                              size="xs"
                              background="inherit"
                              aria-label={t(
                                "toggleSortbyForTitle",
                                "Toggle SortBy for '{{title}}'",
                                { title },
                              )}
                              icon={
                                sorted === "desc" ? (
                                  <TriangleDownIcon
                                    aria-label={t("sortedDescending", "sorted descending")}
                                  />
                                ) : sorted === "asc" ? (
                                  <TriangleUpIcon
                                    aria-label={t("sortedAscending", "sorted ascending")}
                                  />
                                ) : (
                                  <ArrowUpDownIcon />
                                )
                              }
                              onClick={header.column.getToggleSortingHandler()}
                            />
                          </chakra.span>
                        </Flex>
                      );
                    })}
                  </Flex>
                </Th>
              </Tr>
            ))}
          </Thead>
          <Tbody>
            {table.getRowModel().rows.map((row) => {
              const cells = row.getVisibleCells();
              return (
                <Tr
                  key={row.id}
                  style={{
                    border: "1px solid black",
                    // chakra ui default green.50
                    backgroundColor: row.original.autoMatchingTargetProduct ? "#F0FFF4" : "inherit",
                  }}
                  onClick={() => onReconciliationBox(row.original.labelIdentifier)}
                >
                  <Td
                    colSpan={3}
                    style={{
                      fontSize: "sm",
                      border: "1px solid black",
                    }}
                  >
                    <Box>
                      <Flex alignContent="space-around">
                        <Box
                          p={1}
                          width={["100px", "200px", "250px"]}
                          fontWeight={cells[0].column.getIsSorted() ? "bold" : "normal"}
                        >
                          <Wrap>
                            <WrapItem>{row.original.labelIdentifier}</WrapItem>
                            <WrapItem>
                              {row.original.comment && <BsFillChatDotsFill color="#696969" />}
                            </WrapItem>
                          </Wrap>
                        </Box>
                        <Box fontWeight={cells[1].column.getIsSorted() ? "bold" : "normal"}>
                          <Wrap spacing={2}>
                            <WrapItem>
                              <Text fontSize={16}>{row.original.product}</Text>
                            </WrapItem>
                            <WrapItem>
                              <Text fontSize={12}>
                                ({row.original.items}
                                {t("x", "x)")}
                              </Text>
                            </WrapItem>
                            {row.original.autoMatchingTargetProduct && (
                              <WrapItem>
                                <BsFillCheckCircleFill color="#659A7E" size={18} />
                              </WrapItem>
                            )}
                          </Wrap>
                        </Box>
                      </Flex>
                      <Flex alignContent="space-around">
                        <Box p={1} color="gray.500">
                          {t("size3", "SIZE: {{size}}", { size: row.original.size })}
                        </Box>
                        <Spacer />
                        <Box
                          p={1}
                          color="gray.500"
                          fontWeight={cells[2].column.getIsSorted() ? "bold" : "normal"}
                        >
                          {row.original.gender === "none" ? "" : row.original.gender}
                        </Box>
                      </Flex>
                    </Box>
                  </Td>
                </Tr>
              );
            })}
          </Tbody>
        </Table>
      </TableContainer>
    </BoxWrapper>
  );
}

export default ShipmentReceivingTable;
