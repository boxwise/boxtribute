import { chakra, VStack } from "@chakra-ui/react";
import { CellContext } from "@tanstack/react-table";
import { useTranslation } from "react-i18next";

export function BaseOrgCell({ getValue }: CellContext<any, any>) {
  const value = getValue();
  return (
    <VStack align="start">
      <chakra.span as="b">{value.base}</chakra.span>
      <chakra.span>{value.organisation}</chakra.span>
    </VStack>
  );
}

export function StateCell({ getValue }: CellContext<any, any>) {
  const value = getValue();
  let color = "inherit";

  // TODO: infer types
  if (value === "Preparing" || value === "Receiving") {
    color = "blue.700";
  } else if (value === "Sent") {
    color = "green.700";
  } else if (value === "Lost" || value === "Canceled") {
    color = "red.700";
  }

  return (
    <chakra.span as="b" color={color}>
      {value}
    </chakra.span>
  );
}

export function BoxesCell({ getValue }: CellContext<any, any>) {
  const { t } = useTranslation();
  const value = getValue();
  return (
    <chakra.span>
      {value
        ? t("countBoxes", {
            defaultValue_one: "1 box",
            defaultValue_other: "{{count}} boxes",
            count: value,
          })
        : ""}
    </chakra.span>
  );
}
