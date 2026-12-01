import { VStack, chakra } from "@chakra-ui/react";
import { AreYouSureDialog } from "components/AreYouSure";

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
  const count = `${selectedCount} ${selectedCount === 1 ? "beneficiary" : "beneficiaries"}`;
  const isDeactivate = mode === "deactivate";

  const body = isDeactivate ? (
    <VStack align="start" spacing={4}>
      <chakra.span>
        Are you sure you want to <b style={{ color: "red" }}>DEACTIVATE</b> {count}? This action can
        be undone in the &quot;Deactivated&quot; tab.
      </chakra.span>
      <chakra.span>
        When deactivating family heads, their family members are deactivated, too.
      </chakra.span>
    </VStack>
  ) : (
    <chakra.span>
      Do you want to re-activate {count}? Note that you can&apos;t activate family members without
      an active family head.
    </chakra.span>
  );

  return (
    <AreYouSureDialog
      title={isDeactivate ? "Deactivate Beneficiaries" : "Activate Beneficiaries"}
      body={body}
      leftButtonText="Nevermind"
      leftButtonProps={{ colorScheme: "gray" }}
      rightButtonText={isDeactivate ? "Yes, Deactivate" : "Yes, Activate"}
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
