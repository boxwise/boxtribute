import { ListItem, Text, UnorderedList } from "@chakra-ui/react";
import { IBoxBasicFields } from "types/graphql-local-only";
import { useTranslation } from "react-i18next";

export interface INotInStockAlertTextProps {
  notInStockBoxes: IBoxBasicFields[];
}

export function NotInStockAlertText({ notInStockBoxes }: INotInStockAlertTextProps) {
  const { t } = useTranslation();
  return (
    <Text>
      {t(
        "aBoxMustBeInTheInstockStateToBeAssigned",
        "A box must be in the InStock state to be assigned to a shipment.",
      )}
      <br />
      {notInStockBoxes.length === 1 ? (
        <>
          <Text as="b">
            {t("boxLabelIdentifier", "Box {{labelIdentifier}}", {
              labelIdentifier: notInStockBoxes[0].labelIdentifier,
            })}
          </Text>{" "}
          {t("isNotInstock", "is not InStock.")}
        </>
      ) : (
        <>
          <Text as="b">
            {t("lengthBoxes", "{{length}} Boxes", { length: notInStockBoxes.length })}
          </Text>{" "}
          {t("areNotInstock", "are not InStock.")}
        </>
      )}
    </Text>
  );
}

export interface IFailedBoxesFromAssingToShipmentAlertProps {
  failedBoxes: IBoxBasicFields[];
}

export function FailedBoxesFromAssingToShipmentAlert({
  failedBoxes,
}: IFailedBoxesFromAssingToShipmentAlertProps) {
  const { t } = useTranslation();
  return (
    <Text as="div">
      {t(
        "theFollowingBoxesWereNotAssignedToThe",
        "The following boxes were not assigned to the shipment:",
      )}
      <UnorderedList>
        {failedBoxes.map((box) => (
          <ListItem key={box.labelIdentifier} fontWeight="bold">
            {box.labelIdentifier}
          </ListItem>
        ))}
      </UnorderedList>
    </Text>
  );
}

export interface IFailedBoxesFromMoveBoxesAlertProps {
  failedBoxes: string[];
}

export function FailedBoxesFromMoveBoxesAlert({
  failedBoxes,
}: IFailedBoxesFromMoveBoxesAlertProps) {
  const { t } = useTranslation();
  return (
    <Text as="div">
      {t("theFollowingBoxesWereNotMoved", "The following boxes were not moved:")}
      <UnorderedList>
        {failedBoxes.map((labelIdentifier) => (
          <ListItem key={labelIdentifier} fontWeight="bold">
            {labelIdentifier}
          </ListItem>
        ))}
      </UnorderedList>
    </Text>
  );
}

export function FailedBoxesFromAssignTagsAlert({
  failedBoxes,
}: IFailedBoxesFromMoveBoxesAlertProps) {
  const { t } = useTranslation();
  return (
    <Text as="div">
      {t("theFollowingBoxesWereNotAssignedTags", "The following boxes were not assigned tags:")}
      <UnorderedList>
        {failedBoxes.map((labelIdentifier) => (
          <ListItem key={labelIdentifier} fontWeight="bold">
            {labelIdentifier}
          </ListItem>
        ))}
      </UnorderedList>
    </Text>
  );
}
