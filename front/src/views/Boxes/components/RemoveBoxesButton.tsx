import { useState } from "react";
import { Row } from "@tanstack/react-table";
import { Button } from "@chakra-ui/react";
import { BoxRow } from "./types";
import { BiTrash } from "react-icons/bi";

import { useNotification } from "hooks/useNotification";
import RemoveBoxesOverlay from "./RemoveBoxesOverlay";
import { useTranslation } from "react-i18next";

interface RemoveBoxesButtonProps {
  onDeleteBoxes: () => void;
  actionsAreLoading: boolean;
  selectedBoxes: Row<BoxRow>[];
  selectedCount?: number;
  labelIdentifier: string;
}

const RemoveBoxesButton = ({
  onDeleteBoxes,
  actionsAreLoading,
  selectedBoxes,
  selectedCount,
  labelIdentifier,
}: RemoveBoxesButtonProps) => {
  const { t } = useTranslation();
  const { createToast } = useNotification();

  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const handleOpenDialog = () => {
    if (selectedBoxes.length === 0)
      createToast({
        type: "warning",
        message: t("pleaseSelectABoxToDelete", "Please select a box to delete"),
      });

    if (!actionsAreLoading && selectedBoxes.length !== 0) setIsDialogOpen(true);
  };

  const handleConfirmRemove = () => {
    onDeleteBoxes();
    setIsDialogOpen(false);
  };

  return (
    <>
      <Button
        padding={1}
        variant="ghost"
        onClick={handleOpenDialog}
        leftIcon={<BiTrash />}
        iconSpacing={2}
        isDisabled={actionsAreLoading}
        data-testid="delete-boxes-button"
      >
        {labelIdentifier}
      </Button>
      <RemoveBoxesOverlay
        isLoading={actionsAreLoading}
        isOpen={isDialogOpen}
        selectedBoxes={selectedBoxes}
        selectedCount={selectedCount}
        onClose={() => {
          setIsDialogOpen(false);
        }}
        onRemove={handleConfirmRemove}
      />
    </>
  );
};

export default RemoveBoxesButton;
