import { Box, Wrap, WrapItem } from "@chakra-ui/react";
import { ShipmentState } from "queries/types";
import { useTranslation } from "react-i18next";

export interface IShipmentColoredStatusProps {
  state: ShipmentState;
}

function ShipmentColoredStatus({ state }: IShipmentColoredStatusProps) {
  const { t } = useTranslation();
  let stateColor;
  switch (state) {
    case "Preparing":
      stateColor = "blue.500";
      break;
    case "Receiving":
      stateColor = "blue.500";
      break;
    case "Canceled":
      stateColor = "red.500";
      break;
    case "Lost":
      stateColor = "red.500";
      break;
    case "Sent":
      stateColor = "green.500";
      break;
    case "Completed":
      stateColor = "black";
      break;
    default:
      stateColor = "black";
      break;
  }
  return (
    <Box fontSize={16} fontWeight="semibold">
      <Wrap>
        <WrapItem>{t("status", "Status:")}</WrapItem>
        <WrapItem color={stateColor}>{state?.toUpperCase()}</WrapItem>
      </Wrap>
    </Box>
  );
}

export default ShipmentColoredStatus;
