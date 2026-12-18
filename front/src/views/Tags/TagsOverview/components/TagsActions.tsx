import { Button, ButtonGroup } from "@chakra-ui/react";
import { Link } from "react-router-dom";
import { Row } from "@tanstack/react-table";
import { AddIcon } from "@chakra-ui/icons";
import { TagRow } from "./transformers";
import { RemoveTagsButton } from "./RemoveTagsButton";
import { useTranslation } from "react-i18next";

type TagsActionsProps = {
  selectedTags: Row<TagRow>[];
  onDeleteTags: () => void;
  actionsAreLoading: boolean;
};

export function TagsActions({ selectedTags, onDeleteTags, actionsAreLoading }: TagsActionsProps) {
  const { t } = useTranslation();
  return (
    <ButtonGroup mb={2}>
      <Link to="create">
        <Button borderRadius="0" leftIcon={<AddIcon />} iconSpacing={2}>
          {t("createTag", "Create Tag")}
        </Button>
      </Link>
      {selectedTags.length > 0 && (
        <RemoveTagsButton
          labelIdentifier="Delete Tags"
          onDeleteTags={onDeleteTags}
          actionsAreLoading={actionsAreLoading}
          selectedTags={selectedTags}
          key="remove-tags"
        />
      )}
    </ButtonGroup>
  );
}
