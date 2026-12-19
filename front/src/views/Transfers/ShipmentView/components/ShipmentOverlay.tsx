import { VStack, Text, chakra, HStack, Wrap } from "@chakra-ui/react";
import { AreYouSureDialog } from "components/AreYouSure";
import { ShipmentState } from "queries/types";
import { AiFillWarning } from "react-icons/ai";
import { useTranslation, Trans } from "react-i18next";

export interface IShipmentOverlayData {
  id: string;
  state: ShipmentState;
  sourceOrg: string;
  targetOrg: string;
}

interface IShipmentsOverlayProps {
  isLoading: boolean;
  isOpen: boolean;
  shipmentOverlayData: IShipmentOverlayData | undefined;
  onClose: () => void;
  onLost: () => void;
  onCancel: (id: string) => void;
  onRemainingBoxesUndelivered: () => void;
}

function ShipmentOverlay({
  isLoading,
  isOpen,
  shipmentOverlayData: data,
  onClose,
  onLost,
  onCancel,
  onRemainingBoxesUndelivered,
}: IShipmentsOverlayProps) {
  const { t } = useTranslation();
  let title = "";
  let body;
  const leftButtonText = "Nevermind";
  const leftButtonProps = {};
  const onLeftButtonClick = () => onClose();
  let rightButtonText = "Nevermind";
  let rightButtonProps = {};
  let onRightButtonClick = () => onClose();

  if (data?.state === "Preparing") {
    title = t("cancelWholeShipment", "Cancel Whole Shipment?");
    body = (
      <VStack align="start" spacing={8}>
        <chakra.span>
          <Text>
            {t(
              "thisWillArchiveThisShipmentAndWillReturn",
              "This will archive this shipment and will return all boxes to their original locations.",
            )}
          </Text>
        </chakra.span>
        <chakra.br />
        <chakra.span>
          {t("neither", "Neither")} <Text as="b">{data.sourceOrg}</Text> {t("nor", "nor")}{" "}
          <Text as="b">{data.targetOrg}</Text>{" "}
          {t(
            "willBeAbleToMakeFurtherChangesToThe",
            "will be able to make further changes to the shipment.",
          )}
        </chakra.span>
      </VStack>
    );
    rightButtonText = t("yesCancel", "Yes, Cancel");
    rightButtonProps = {
      colorScheme: "red",
    };
    onRightButtonClick = () => onCancel(data.id);
  } else if (data?.state === "Receiving") {
    title = t("remainingBoxesNotDelivered2", "Remaining Boxes Not Delivered?");
    body = (
      <VStack align="start" spacing={8}>
        <chakra.span>
          <Text>
            <Trans i18nKey="thisWillMarkTheRemainingBoxesAs">
              This will mark the remaining boxes as{" "}
              <Text as="b" color="red">
                NotDelivered
              </Text>{" "}
              and will complete the shipment.
            </Trans>
          </Text>
        </chakra.span>
        <chakra.br />
        <chakra.span>
          <HStack>
            <Wrap align="baseline">
              <AiFillWarning
                alignmentBaseline="middle"
                size={20}
                style={{ cursor: "pointer", color: "orange", fill: "orange" }}
              />
              <Text as="b">{t("warning", "WARNING:")}</Text>
              {t("neither", "Neither")}
              <Text as="b">{data.sourceOrg}</Text> {t("nor", "nor")}{" "}
              <Text as="b">{data.targetOrg}</Text>{" "}
              {t(
                "willBeAbleToMakeFurtherChangesToThe",
                "will be able to make further changes to the shipment.",
              )}
            </Wrap>
          </HStack>
        </chakra.span>
      </VStack>
    );
    rightButtonText = t("confirmComplete", "Confirm & Complete");
    rightButtonProps = {
      colorScheme: "red",
    };
    onRightButtonClick = () => onRemainingBoxesUndelivered();
  } else if (data?.state === "Sent") {
    title = t("cannotLocateShipment3", "Cannot Locate Shipment?");
    body = (
      <VStack align="start" spacing={8}>
        <chakra.span>
          <Text>
            {t("confirmingThisWillMarkTheShipmentAs", "Confirming this will mark the shipment as")}{" "}
            <chakra.span color="red.500" fontWeight="semibold">
              {t("lost", "Lost")}
            </chakra.span>{" "}
            {t("andAllBoxesAs", "and all boxes as")}{" "}
            <chakra.span color="red.500" fontWeight="semibold">
              {t("notdelivered", "NotDelivered")}
            </chakra.span>
            {t("effectivelyCancellingTheShipment", ", effectively cancelling the shipment.")}
          </Text>
        </chakra.span>
        <chakra.br />
        <chakra.span>
          <HStack>
            <Wrap align="baseline">
              <AiFillWarning
                alignmentBaseline="middle"
                size={20}
                style={{ cursor: "pointer", color: "orange", fill: "orange" }}
              />
              <Text as="b">
                {t("warningThisActionCannotBeUndone", "WARNING: This action cannot be undone")}
              </Text>
              <chakra.br />
              <Text>
                {t("neither", "Neither")} <Text as="b">{data.sourceOrg}</Text> {t("nor", "nor")}{" "}
                <Text as="b">{data.targetOrg}</Text>{" "}
                {t(
                  "willBeAbleToMakeFurtherChangesToThe",
                  "will be able to make further changes to the shipment.",
                )}
              </Text>
            </Wrap>
          </HStack>
        </chakra.span>
      </VStack>
    );
    rightButtonText = "Confirm";
    rightButtonProps = {
      colorScheme: "red",
    };
    onRightButtonClick = () => onLost();
  }

  return (
    <AreYouSureDialog
      body={body}
      title={title}
      onClose={onClose}
      isLoading={isLoading}
      isOpen={isOpen}
      leftButtonText={leftButtonText}
      leftButtonProps={leftButtonProps}
      rightButtonText={rightButtonText}
      rightButtonProps={rightButtonProps}
      onLeftButtonClick={onLeftButtonClick}
      onRightButtonClick={onRightButtonClick}
    />
  );
}

export default ShipmentOverlay;
