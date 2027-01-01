import { VStack, chakra } from "@chakra-ui/react";
import { AreYouSureDialog } from "components/AreYouSure";
import { Row } from "@tanstack/react-table";
import { BoxRow } from "./types";
import { FaTrashAlt } from "react-icons/fa";
import { useTranslation, Trans } from "react-i18next";

interface IRemoveBoxesOverlayProps {
  isLoading: boolean;
  isOpen: boolean;
  selectedBoxes: Row<BoxRow>[];
  /** Number of boxes to be deleted, if it differs from the selected rows (select-all) */
  selectedCount?: number;
  onClose: () => void;
  onRemove: () => void;
}

function RemoveBoxesOverlay({
  isLoading,
  isOpen,
  selectedBoxes,
  selectedCount = selectedBoxes.length,
  onClose,
  onRemove,
}: IRemoveBoxesOverlayProps) {
  const { t } = useTranslation();
  const title = selectedCount > 1 ? t("deleteBoxes", "Delete Boxes") : t("deleteBox", "Delete Box");
  const body = (
    <VStack align="start" spacing={8}>
      <chakra.span>
        <Trans i18nKey="areYouSureYouWantToDeleteSelectedCount">
          Are you sure you want to <b style={{ color: "red" }}>DELETE</b> {{ selectedCount }} box
        </Trans>
        {selectedCount > 1 ? t("es", "es") : ""}?
      </chakra.span>
      <chakra.span>
        <Trans i18nKey="noteThisActionCannotBeUndone">
          <b>Note:</b> This action cannot be undone.
        </Trans>
      </chakra.span>
    </VStack>
  );
  const leftButtonText = "Nevermind";
  const leftButtonProps = {
    colorScheme: "gray",
  };
  const onLeftButtonClick = () => onClose();
  const rightButtonText = t("yesDelete", "Yes, Delete");
  const rightButtonProps = {
    colorScheme: "red",
    leftIcon: <FaTrashAlt />,
  };
  const onRightButtonClick = () => onRemove();

  return (
    <AreYouSureDialog
      title={title}
      body={body}
      leftButtonText={leftButtonText}
      leftButtonProps={leftButtonProps}
      rightButtonText={rightButtonText}
      rightButtonProps={rightButtonProps}
      isLoading={isLoading}
      isOpen={isOpen}
      onClose={onClose}
      onLeftButtonClick={onLeftButtonClick}
      onRightButtonClick={onRightButtonClick}
    />
  );
}

export default RemoveBoxesOverlay;
