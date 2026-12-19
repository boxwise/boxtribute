import { VStack, chakra } from "@chakra-ui/react";
import { AreYouSureDialog } from "components/AreYouSure";
import { Row } from "@tanstack/react-table";
import { FaTrashAlt } from "react-icons/fa";
import { TagRow } from "./transformers";
import { useTranslation, Trans } from "react-i18next";

interface IRemoveTagsOverlayProps {
  isLoading: boolean;
  isOpen: boolean;
  selectedTags: Row<TagRow>[];
  onClose: () => void;
  onRemove: () => void;
}

export function RemoveTagsOverlay({
  isLoading,
  isOpen,
  selectedTags,
  onClose,
  onRemove,
}: IRemoveTagsOverlayProps) {
  const { t } = useTranslation();
  const title =
    selectedTags.length > 1 ? t("deleteTags", "Delete Tags") : t("deleteTag", "Delete Tag");
  const tagsWithApplication = selectedTags.filter(
    (tagRow) => tagRow.original.totalTaggedItemsCount > 0,
  );
  const body = (
    <VStack align="start" spacing={8}>
      <chakra.span>
        <Trans i18nKey="areYouSureYouWantToDeleteLengthTag">
          Are you sure you want to <b style={{ color: "red" }}>DELETE</b>{" "}
          {{ length: selectedTags.length }} tag
        </Trans>
        {selectedTags.length > 1 ? "s" : ""}?
      </chakra.span>
      <chakra.span>
        <Trans i18nKey="noteThisActionCannotBeUndone">
          <b>Note:</b> This action cannot be undone.
        </Trans>{" "}
        {tagsWithApplication.length > 0 && t("thisWillAlso", "This will also:")}
        <ul style={{ marginTop: "8px", marginLeft: "20px", listStyleType: "disc" }}>
          {tagsWithApplication.map((tagRow) => (
            <li key={tagRow.original.id}>
              {t(
                "removeTheTagNameFromTotalTaggedItems",
                'Remove the tag "{{name}}" from {{totalTaggedItemsCount}} items.',
                {
                  name: tagRow.original.name,
                  totalTaggedItemsCount: tagRow.original.totalTaggedItemsCount,
                },
              )}
            </li>
          ))}
        </ul>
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
