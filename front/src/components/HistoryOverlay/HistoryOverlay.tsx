import {
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
} from "@chakra-ui/react";
import Timeline, { IGroupedRecordEntry } from "../Timeline/Timeline";
import { useTranslation } from "react-i18next";

interface IHistoryOverlay {
  data: IGroupedRecordEntry[];
  isOpen: boolean;
  onClose: () => void;
}

function HistoryOverlay({ data, isOpen, onClose }: IHistoryOverlay) {
  const { t } = useTranslation();
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      blockScrollOnMount={false}
      size="3xl"
      scrollBehavior="inside"
    >
      <ModalOverlay />
      <ModalContent borderRadius="0">
        <ModalHeader>{t("boxHistory", "Box History")}</ModalHeader>
        <ModalCloseButton />
        <ModalBody>
          <Timeline records={data} />
        </ModalBody>
        <ModalFooter />
      </ModalContent>
    </Modal>
  );
}

export default HistoryOverlay;
