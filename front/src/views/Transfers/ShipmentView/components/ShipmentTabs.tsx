import { TabList, TabPanels, Tabs, TabPanel, Tab, Center } from "@chakra-ui/react";
import ShipmentHistory, { IGroupedRecordEntry } from "components/Timeline/Timeline";
import _ from "lodash";
import ShipmentContent, { IShipmentContent } from "./ShipmentContent";
import { User } from "../../../../../../graphql/types";
import { Box, ShipmentDetail, ShipmentState } from "queries/types";
import { useTranslation } from "react-i18next";

export enum ShipmentActionEvent {
  ShipmentStarted = "Shipment Started",
  ShipmentCanceled = "Shipment Canceled",
  ShipmentSent = "Shipment Sent",
  ShipmentStartReceiving = "Shipment Being Received",
  ShipmentCompleted = "Shipment Completed",
  BoxAdded = "Box Added",
  BoxRemoved = "Box Removed",
  BoxLost = "Box Marked Not Delivered",
  BoxReceived = "Box Received",
}

export interface IShipmentHistory {
  box?: string | undefined;
  action: ShipmentActionEvent;
  createdOn: Date;
  createdBy: User;
}

export interface IGroupedHistoryEntry {
  date: string;
  entries: (IShipmentHistory | null | undefined)[];
}

export interface IShipmentTabsProps {
  shipmentState: ShipmentState | undefined;
  details: ShipmentDetail[];
  histories: IGroupedRecordEntry[];
  currency: string | null;
  isLoadingMutation: boolean | undefined;
  canUpdateShipment: boolean;
  showRemoveIcon: boolean;
  onRemoveBox: (id: string) => void;
  onBulkRemoveBox: (ids: string[]) => void;
  onUpdateBox: (
    labelIdentifier: string,
    weight: number | null,
    monetaryValue: number | null,
  ) => void;
  /** Accordion item indices to expand, forwarded from the parent. */
  expandedIndices?: number[];
}

function ShipmentTabs({
  showRemoveIcon,
  details,
  histories,
  currency,
  isLoadingMutation,
  canUpdateShipment,
  onRemoveBox,
  onBulkRemoveBox,
  onUpdateBox,
  shipmentState,
  expandedIndices,
}: IShipmentTabsProps) {
  const { t } = useTranslation();
  const boxGroupedByProductGender = _.values(
    _(details)
      .groupBy((detail) => `${detail?.sourceProduct?.name}_${detail?.sourceProduct?.gender}`)
      .mapValues((group) => ({
        product: group[0]?.sourceProduct,
        totalItems: _.sumBy(group, (detail) => detail?.sourceQuantity || 0),
        totalBoxes: group.length,
        totalLosts: group.filter((detail) => detail?.lostOn !== null).length,
        boxes: group.map(
          (detail) =>
            ({
              ...detail.box,
              size: detail.sourceSize,
              numberOfItems: detail.sourceQuantity,
              product: group[0]?.sourceProduct,
            }) as Box,
        ),
      }))
      .orderBy((value) => value.totalLosts, "asc")
      .mapKeys(
        (value) =>
          `${value.product?.sizeRange?.label}_${value.product?.gender}_${value.product?.name}_(${value.totalItems}x)_${value.totalBoxes}_Boxes`,
      )
      .value(),
  )! as IShipmentContent[];

  return (
    <Tabs w="100%" isFitted variant="enclosed-colored">
      <TabList>
        <Tab>{t("content", "Content")}</Tab>
        <Tab>{t("history2", "History")}</Tab>
      </TabList>
      <TabPanels>
        <TabPanel p={0}>
          {(details?.length || 0) === 0 && (
            <Center p={8}>
              {t(
                "noBoxesHaveBeenAssignedToThisShipmentYet",
                "No boxes have been assigned to this shipment yet!",
              )}
            </Center>
          )}
          <ShipmentContent
            shipmentState={shipmentState}
            isLoadingMutation={isLoadingMutation}
            currency={currency}
            canUpdateShipment={canUpdateShipment}
            items={boxGroupedByProductGender}
            onRemoveBox={onRemoveBox}
            onBulkRemoveBox={onBulkRemoveBox}
            onUpdateBox={onUpdateBox}
            showRemoveIcon={showRemoveIcon}
            expandedIndices={expandedIndices}
          />
        </TabPanel>
        <TabPanel>
          <ShipmentHistory records={histories} />
        </TabPanel>
      </TabPanels>
    </Tabs>
  );
}

export default ShipmentTabs;
