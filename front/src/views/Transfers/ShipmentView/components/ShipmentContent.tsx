import {
  Accordion,
  Text,
  AccordionButton,
  AccordionIcon,
  AccordionItem,
  AccordionPanel,
  Box,
  Spacer,
  Stack,
  Flex,
} from "@chakra-ui/react";
import _ from "lodash";
import { useCallback, useMemo, useState } from "react";
import { CellContext, ColumnDef } from "@tanstack/react-table";
import { AiFillMinusCircle } from "react-icons/ai";
import ShipmentTable from "./ShipmentTable";
import {
  IShipmentBoxRow,
  RemoveBoxCell,
  WeightCell,
  MonetaryValueCell,
} from "./ShipmentTableCells";
import { Product } from "../../../../../../graphql/types";
import { Box as BoxType, ShipmentState } from "queries/types";
import { useAuthorization } from "hooks/useAuthorization";
import { useTranslation } from "react-i18next";

export interface IShipmentContent {
  product: Product;
  totalItems: number;
  totalLosts: number;
  totalBoxes: number;
  boxes: BoxType[];
}

interface IShipmentContentProps {
  shipmentState: ShipmentState | undefined;
  items: IShipmentContent[];
  showRemoveIcon: boolean;
  isLoadingMutation: boolean | undefined;
  canUpdateShipment: boolean;
  currency: string | null;
  onRemoveBox: (id: string) => void;
  onBulkRemoveBox: (ids: string[]) => void;
  onUpdateBox: (
    labelIdentifier: string,
    weight: number | null,
    monetaryValue: number | null,
  ) => void;
  /** When provided, these accordion item indices are expanded (controlled mode). */
  expandedIndices?: number[];
}

function ShipmentContent({
  shipmentState,
  items,
  onRemoveBox,
  onBulkRemoveBox,
  onUpdateBox,
  isLoadingMutation,
  currency,
  showRemoveIcon,
  canUpdateShipment,
  expandedIndices,
}: IShipmentContentProps) {
  const { t } = useTranslation();
  const authorize = useAuthorization();
  const showWeightAndValue = authorize({ minBeta: 7 });
  // Track which items are expanded internally so the user can still toggle freely.
  const [manualExpanded, setManualExpanded] = useState<number[]>([]);

  // Merge externally-requested expansions with items the user has manually opened.
  // Once the user toggles anything, respect their selection so items opened via `expandedIndices`
  // can also be collapsed again.
  const resolvedExpanded = useMemo(() => {
    if (expandedIndices === undefined) return manualExpanded;
    if (manualExpanded.length > 0) return manualExpanded;
    return expandedIndices;
  }, [expandedIndices, manualExpanded]);

  const boxesToTableTransformer = useCallback(
    (boxes: BoxType[]): IShipmentBoxRow[] =>
      _.map(boxes, (box) => ({
        id: box?.product?.id,
        labelIdentifier: box.labelIdentifier,
        shipmentState,
        isLost: box.state === "NotDelivered",
        product: `${box?.size?.label} ${
          (box?.product?.gender && box?.product?.gender) !== "none" ? box?.product?.gender : ""
        } ${box?.product?.name || "Unassigned"}`,
        items: box?.numberOfItems || 0,
        weight: box?.weight ?? null,
        monetaryValue: box?.monetaryValue ?? null,
        weightUnit: box?.weightDisplayUnit?.symbol ?? null,
      })),
    [shipmentState],
  );

  const renderCell = ({ getValue, row }: CellContext<IShipmentBoxRow, unknown>) => {
    const value = getValue() as string | number;
    const style =
      row.original.isLost && row.original.shipmentState === "Completed"
        ? { textDecoration: "line-through", textDecorationColor: "red", color: "red" }
        : {};
    return <div style={style}>{value}</div>;
  };

  // Define columns
  const columns = useMemo<ColumnDef<IShipmentBoxRow>[]>(
    () => [
      {
        id: "labelIdentifier",
        header: "BOX #",
        accessorKey: "labelIdentifier",
        cell: renderCell,
      },
      {
        id: "product",
        header: "PRODUCT",
        accessorKey: "product",
        cell: renderCell,
      },
      ...(showWeightAndValue
        ? [
            {
              id: "weight",
              header: "WEIGHT",
              accessorKey: "weight",
              cell: ({ row }: CellContext<IShipmentBoxRow, unknown>) => (
                <WeightCell
                  row={row}
                  canEdit={canUpdateShipment}
                  onSave={(labelIdentifier, weight) =>
                    onUpdateBox(labelIdentifier, weight, row.original.monetaryValue)
                  }
                />
              ),
            },
            {
              id: "monetaryValue",
              header: "MONETARY VALUE",
              accessorKey: "monetaryValue",
              cell: ({ row }: CellContext<IShipmentBoxRow, unknown>) => (
                <MonetaryValueCell
                  row={row}
                  canEdit={canUpdateShipment}
                  currency={currency}
                  onSave={(labelIdentifier, monetaryValue) =>
                    onUpdateBox(labelIdentifier, row.original.weight, monetaryValue)
                  }
                />
              ),
            },
          ]
        : []),
      {
        id: "items",
        header: "ITEMS",
        accessorKey: "items",
        cell: renderCell,
      },
      ...(showRemoveIcon
        ? [
            {
              id: "id",
              header: "",
              cell: ({ row }: CellContext<IShipmentBoxRow, unknown>) => (
                <RemoveBoxCell
                  row={row}
                  onRemoveIconClick={onRemoveBox}
                  isLoadingMutation={isLoadingMutation}
                />
              ),
            },
          ]
        : []),
    ],
    [
      showRemoveIcon,
      onRemoveBox,
      isLoadingMutation,
      onUpdateBox,
      canUpdateShipment,
      showWeightAndValue,
      currency,
    ],
  );

  return (
    <Accordion
      allowMultiple
      index={resolvedExpanded}
      onChange={(expanded) => setManualExpanded(expanded as number[])}
      w="full"
    >
      {items.map((item, index) => (
        <AccordionItem key={item?.product?.id || index} alignItems="center">
          {({ isExpanded }) => (
            <>
              <Stack bg={isExpanded ? "#F4E6A0" : ""} p="1" direction="row" alignItems="center">
                {showRemoveIcon && (
                  <Box alignContent="center" alignItems="center" padding={1}>
                    <AiFillMinusCircle
                      size={20}
                      style={{
                        cursor: isExpanded ? "not-allowed" : "pointer",
                        color: isExpanded ? "gray" : "red",
                        fill: isExpanded ? "gray" : "red",
                      }}
                      onClick={
                        !isExpanded && !isLoadingMutation
                          ? () => onBulkRemoveBox(item.boxes.map((b) => b?.labelIdentifier ?? ""))
                          : undefined
                      }
                    />
                  </Box>
                )}
                <Box alignItems="center">
                  <h2>
                    <Box>
                      <Text data-testid="shipment-grouped-item-name">
                        {" "}
                        {item?.product?.name}{" "}
                        {item?.product?.gender && item?.product?.gender !== "none"
                          ? item?.product?.gender
                          : ""}{" "}
                        ({item.totalItems}
                        {t("x", "x)")}
                      </Text>
                    </Box>
                  </h2>
                </Box>
                <Spacer />
                <Flex direction="row" alignItems="center">
                  <Text>{item.totalBoxes}</Text>
                  <Spacer />
                  <Box pl={1}>
                    {t("box", "box")}
                    {item.totalBoxes > 1 && t("es", "es")}
                  </Box>
                  {item.totalLosts > 0 && shipmentState === "Completed" && (
                    <Box pl={1} color="red.500">
                      (-{item.totalLosts})
                    </Box>
                  )}
                </Flex>
                <AccordionButton
                  data-testid={`shipment-accordion-button-${item?.product?.id}`}
                  _expanded={{ bg: "#F4E6A0" }}
                  maxWidth={5}
                  _hover={{ bgColor: "transparent" }}
                >
                  <AccordionIcon
                    mr={1}
                    _focus={{
                      boxShadow: "none",
                    }}
                  />
                </AccordionButton>
              </Stack>
              <AccordionPanel p={0}>
                <ShipmentTable columns={columns} data={boxesToTableTransformer(item.boxes)} />
              </AccordionPanel>
            </>
          )}
        </AccordionItem>
      ))}
    </Accordion>
  );
}

export default ShipmentContent;
