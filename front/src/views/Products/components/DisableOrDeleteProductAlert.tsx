import { Text } from "@chakra-ui/react";
import { useTranslation, Trans } from "react-i18next";

function DisableOrDeleteProductAlert({
  productName,
  instockItemsCount,
  transferItemsCount,
  disableOrDelete = "disable",
}: {
  productName: string;
  instockItemsCount: number;
  transferItemsCount: number;
  disableOrDelete: "disable" | "delete";
}) {
  const { t } = useTranslation();
  return (
    <>
      <Trans i18nKey="youAreAttemptingToDisableOrDeleteThe">
        You are attempting to {{ disableOrDelete }} the product {{ productName }} with{" "}
        {{ instockItemsCount }}{" "}
        <Text fontWeight="600" color="#659A7E" display="inline">
          InStock
        </Text>
      </Trans>
      {!!transferItemsCount && (
        <>
          <Trans i18nKey="andWithTransferItemsCount">
            , and with {{ transferItemsCount }}{" "}
            <Text fontWeight="600" color="#659A7E" display="inline">
              MarkedForShipment
            </Text>
            ,{" "}
            <Text fontWeight="600" color="#659A7E" display="inline">
              InTransit
            </Text>
            , or{" "}
            <Text fontWeight="600" color="#659A7E" display="inline">
              Receiving
            </Text>
          </Trans>
        </>
      )}{" "}
      <Trans i18nKey="itemsInOneOrMoreLocationsToContinueYou">
        items in one or more locations. To continue, you must first reclassify all{" "}
        <Text fontWeight="600" color="#659A7E" display="inline">
          InStock
        </Text>{" "}
        boxes as a different product
      </Trans>
      {!!transferItemsCount && t("andCompleteYourShipments", " and complete your shipments")}.
    </>
  );
}

export default DisableOrDeleteProductAlert;
