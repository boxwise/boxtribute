import { Modal, ModalBody, ModalCloseButton, ModalContent, ModalOverlay } from "@chakra-ui/react";
import AdjustCreditForm from "./AdjustCreditForm";
import {
  EMPTY_ADJUST_CREDIT_FORM_VALUES,
  IAdjustCreditFormData,
  IGiveCreditRecipient,
} from "./adjustCreditFormUtils";
import { useAdjustCredit } from "../hooks/useAdjustCredit";
import { useTranslation } from "react-i18next";

interface IGiveCreditModalProps {
  baseId: string;
  currencyName: string;
  /** The families that are given credit */
  recipients: IGiveCreditRecipient[];
  isOpen: boolean;
  onClose: () => void;
  /** Is called after credit was given, before the modal is closed */
  onDone?: () => void;
}

/** Gives credit to the given families on top of the current page */
function GiveCreditModal({
  baseId,
  currencyName,
  recipients,
  isOpen,
  onClose,
  onDone,
}: IGiveCreditModalProps) {
  const { t } = useTranslation();
  const { give, isLoading } = useAdjustCredit(baseId, currencyName);

  const handleSubmit = async (values: IAdjustCreditFormData) => {
    const isDone = await give(
      values,
      recipients.map(({ id }) => id),
    );
    if (isDone) {
      onDone?.();
      onClose();
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="xl" scrollBehavior="inside">
      <ModalOverlay />
      <ModalContent borderRadius={0}>
        <ModalCloseButton />
        <ModalBody p={6}>
          <AdjustCreditForm
            title={t("giveCurrencyName", "Give {{currencyName}}", { currencyName })}
            currencyName={currencyName}
            families={recipients}
            initialValues={EMPTY_ADJUST_CREDIT_FORM_VALUES}
            isLoading={isLoading}
            hasOutline={false}
            onSubmit={handleSubmit}
          />
        </ModalBody>
      </ModalContent>
    </Modal>
  );
}

export default GiveCreditModal;
