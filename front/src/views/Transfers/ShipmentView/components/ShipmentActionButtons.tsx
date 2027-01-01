import { Box, Button, VStack } from "@chakra-ui/react";
import { ReceivingIcon } from "components/Icon/Transfer/ReceivingIcon";
import { SendingIcon } from "components/Icon/Transfer/SendingIcon";
import { BiTrash } from "react-icons/bi";
import { TbMapOff } from "react-icons/tb";
import { ShipmentDetail, ShipmentState } from "queries/types";
import { useTranslation } from "react-i18next";

export interface IShipmentActionButtonsProps {
  isLoadingFromMutation: boolean | undefined;
  shipmentState: ShipmentState | null | undefined;
  shipmentContents: ShipmentDetail[];
  isSender: boolean;
  onCancel: () => void;
  onLost: () => void;
  onSend: () => void;
  onReceive: () => void;
  openShipmentOverlay: () => void;
}

function ShipmentActionButtons({
  isLoadingFromMutation,
  shipmentState,
  shipmentContents,
  isSender,
  onCancel,
  onSend,
  onReceive,
  openShipmentOverlay,
}: IShipmentActionButtonsProps) {
  const { t } = useTranslation();
  const sendButtonProps = {
    leftIcon: <SendingIcon />,
    colorScheme: "green",
    isDisabled: shipmentContents.length === 0,
    isLoading: isLoadingFromMutation,
    variant: "solid",
    onClick: onSend,
    marginTop: 2,
  };

  const cancelButtonProps = {
    colorScheme: "red",
    isDisabled: shipmentContents.length === 0,
    isLoading: isLoadingFromMutation,
    variant: "solid",
    onClick: onCancel,
    marginTop: 2,
  };

  const receiveButtonProps = {
    leftIcon: <ReceivingIcon />,
    colorScheme: "green",
    isDisabled: shipmentContents.length === 0,
    isLoading: isLoadingFromMutation,
    variant: "solid",
    onClick: onReceive,
    size: "md",
    marginTop: 2,
  };

  const lostButtonProps = {
    leftIcon: <TbMapOff />,
    colorScheme: "red",
    isDisabled: shipmentContents.length === 0,
    isLoading: isLoadingFromMutation,
    variant: "outline",
    onClick: openShipmentOverlay,
    size: "md",
    marginTop: 2,
  };

  const remainingBoxesUndeliveredButtonProps = {
    leftIcon: <BiTrash />,
    colorScheme: "red",
    isDisabled: shipmentContents.length === 0,
    isLoading: isLoadingFromMutation,
    variant: "outline",
    onClick: openShipmentOverlay,
    size: "md",
    marginTop: 2,
  };

  if ("Preparing" === shipmentState && isSender) {
    return <Button {...sendButtonProps}>{t("finalizeSend", "Finalize & Send")}</Button>;
  }
  if ("Sent" === shipmentState && isSender) {
    return (
      <Button {...lostButtonProps}>{t("cannotLocateShipment", "Cannot Locate Shipment")}</Button>
    );
  }
  if ("Preparing" === shipmentState && !isSender) {
    return <Button {...cancelButtonProps}>{t("reject", "Reject")}</Button>;
  }
  if ("Receiving" === shipmentState && !isSender) {
    return (
      <Button {...remainingBoxesUndeliveredButtonProps}>
        {t("remainingBoxesNotDelivered", "Remaining Boxes Not Delivered")}
      </Button>
    );
  }
  if ("Sent" === shipmentState && !isSender) {
    return (
      <VStack align="stretch" spacing={1}>
        <Button {...receiveButtonProps}>{t("receiveShipment", "Receive Shipment")}</Button>
        <Button {...lostButtonProps}>{t("cannotLocateShipment", "Cannot Locate Shipment")}</Button>
      </VStack>
    );
  }

  return <Box />;
}

export default ShipmentActionButtons;
