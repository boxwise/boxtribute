import React from "react";
import { Button } from "@chakra-ui/react";
import { Row } from "@tanstack/react-table";

import { BoxRow } from "./types";
import { useNotification } from "hooks/useNotification";
import { RiQrCodeLine } from "react-icons/ri";
import { useTranslation } from "react-i18next";

interface MakeLabelsButtonProps {
  selectedBoxes: Row<BoxRow>[];
}

const MakeLabelsButton: React.FC<MakeLabelsButtonProps> = ({ selectedBoxes }) => {
  const { t } = useTranslation();
  const { createToast } = useNotification();

  const MAKE_LABELS_URL = `${import.meta.env.FRONT_OLD_APP_BASE_URL}/pdf/qr.php?label=`;
  const selectedBoxIds = selectedBoxes.map((box) => box.original.id).join();
  const makeLabels = () => {
    if (selectedBoxes.length === 0) {
      createToast({
        type: "warning",
        message: t("pleaseSelectABoxForMakingLabels", "Please select a box for making labels"),
      });
      return false;
    }
    window.open(MAKE_LABELS_URL + selectedBoxIds, "_blank");
    return true;
  };

  return (
    <>
      <Button
        key="make-labels"
        variant="ghost"
        data-testid="make-labels-button"
        leftIcon={<RiQrCodeLine />}
        iconSpacing={2}
        padding={1}
        onClick={makeLabels}
      >
        {t("makeLabels", "Make Labels")}
      </Button>
    </>
  );
};

export default MakeLabelsButton;
