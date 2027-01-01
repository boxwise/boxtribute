import {
  Button,
  Flex,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  Spacer,
} from "@chakra-ui/react";
import { useForm, useWatch } from "react-hook-form";
import { IChangeNumberOfItemsBoxData } from "../BoxView";
import { NumberField } from "@boxtribute/shared-components";
import { useTranslation } from "react-i18next";

interface IPropsAddItemsToBoxOverlay {
  isOpen: boolean;
  onClose: () => void;
  isLoading: boolean;
  onSubmitAddItemstoBox: (data: IChangeNumberOfItemsBoxData) => void;
}

function AddItemsToBoxOverlay({
  isOpen,
  onClose,
  onSubmitAddItemstoBox,
  isLoading,
}: IPropsAddItemsToBoxOverlay) {
  const { t } = useTranslation();
  const {
    control,
    handleSubmit,
    formState: { isSubmitting, errors },
  } = useForm<IChangeNumberOfItemsBoxData>({
    defaultValues: {
      numberOfItems: 1,
    },
  });
  const numberOfItems = useWatch({ control, name: "numberOfItems" });

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <ModalOverlay />
      <ModalContent borderRadius="0">
        <ModalHeader>{t("addItemsToTheBox", "Add Items to the Box")}</ModalHeader>
        <ModalCloseButton />
        <ModalBody>
          <form onSubmit={handleSubmit(onSubmitAddItemstoBox)}>
            <Flex py={1} px={1} alignItems="center" gap={1}>
              <NumberField
                fieldId="numberOfItems"
                fieldLabel={t("numberOfItems2", "Number Of Items")}
                errors={errors}
                control={control}
                showLabel={false}
                showError={false}
                testId="increase-number-items"
              />
              <Spacer />

              <Button
                px={6}
                borderRadius="0"
                type="submit"
                isLoading={isSubmitting || isLoading}
                isDisabled={!numberOfItems || numberOfItems <= 0}
              >
                {t("submit", "Submit")}
              </Button>
            </Flex>
          </form>
        </ModalBody>
        <ModalFooter />
      </ModalContent>
    </Modal>
  );
}

export default AddItemsToBoxOverlay;
