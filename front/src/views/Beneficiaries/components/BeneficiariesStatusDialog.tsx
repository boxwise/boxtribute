import { VStack, chakra } from "@chakra-ui/react";
import { AreYouSureDialog } from "components/AreYouSure";
import { useTranslation, Trans } from "react-i18next";

interface IBeneficiariesStatusDialogProps {
  mode: "deactivate" | "activate";
  isOpen: boolean;
  isLoading: boolean;
  selectedCount: number;
  onClose: () => void;
  onConfirm: () => void;
}

/** Confirmation of deactivating or re-activating beneficiaries */
function BeneficiariesStatusDialog({
  mode,
  isOpen,
  isLoading,
  selectedCount,
  onClose,
  onConfirm,
}: IBeneficiariesStatusDialogProps) {
  const { t } = useTranslation();
  const count = t("countBeneficiaries", {
    defaultValue_one: "{{count}} beneficiary",
    defaultValue_other: "{{count}} beneficiaries",
    count: selectedCount,
  });
  const isDeactivate = mode === "deactivate";
  const verb = isDeactivate ? "Deactivate" : "Reactivate";

  const body = isDeactivate ? (
    <VStack align="start" spacing={4}>
      <chakra.span>
        <Trans i18nKey="areYouSureYouWantToDeactivateCountThis" values={{ count }}>
          Are you sure you want to <b style={{ color: "red" }}>DEACTIVATE</b> {{ count }}? This
          action can be undone in the &quot;Deactivated&quot; tab.
        </Trans>
      </chakra.span>
      <chakra.span>
        {t(
          "whenDeactivatingFamilyHeadsTheirFamily",
          "When deactivating family heads, their family members are deactivated, too.",
        )}
      </chakra.span>
    </VStack>
  ) : (
    <chakra.span>
      {t(
        "doYouWantToReactivateCountNoteThatYou",
        "Do you want to reactivate {{count}}? Note that you can't reactivate family members without an active family head.",
        { count: selectedCount },
      )}
    </chakra.span>
  );

  return (
    <AreYouSureDialog
      title={t("verbBeneficiaries", "{{verb}} Beneficiaries", { verb })}
      body={body}
      leftButtonText="Nevermind"
      leftButtonProps={{ colorScheme: "gray" }}
      rightButtonText={t("yesVerb", "Yes, {{verb}}", { verb })}
      rightButtonProps={{ colorScheme: isDeactivate ? "red" : "blue" }}
      isLoading={isLoading}
      isOpen={isOpen}
      onClose={onClose}
      onLeftButtonClick={onClose}
      onRightButtonClick={onConfirm}
    />
  );
}

export default BeneficiariesStatusDialog;
