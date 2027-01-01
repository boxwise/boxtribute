import { useMutation } from "@apollo/client";
import { graphql } from "../../../graphql/graphql";
import { useCallback, useState } from "react";
import { useErrorHandling } from "./useErrorHandling";
import { useNotification } from "./useNotification";
import { FilterBoxInput } from "queries/types";
import i18next from "@boxtribute/shared-components/utils/i18n";

export const UNASSIGN_TAGS_FROM_BOXES = graphql(`
  mutation UnassignTagsFromBoxes(
    $labelIdentifiers: [String!]
    $filters: FilterBoxInput
    $tagIds: [Int!]!
  ) {
    unassignTagsFromBoxes(
      updateInput: { labelIdentifiers: $labelIdentifiers, filters: $filters, tagIds: $tagIds }
    ) {
      __typename
      ... on BoxesTagsOperationResult {
        updatedBoxes {
          labelIdentifier
          tags {
            id
          }
          lastModifiedOn
          lastModifiedBy {
            id
            name
          }
        }
        invalidBoxLabelIdentifiers
        tagErrorInfo {
          id
          error {
            __typename
          }
        }
      }
      ... on InsufficientPermissionError {
        name
      }
    }
  }
`);

export const useUnassignTags = () => {
  const { triggerError } = useErrorHandling();
  const { createToast } = useNotification();
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [unassignTagsMutation] = useMutation(UNASSIGN_TAGS_FROM_BOXES);

  const unassignTags = useCallback(
    (
      labelIdentifiers: string[],
      tagIds: number[],
      showToasts: boolean = true,
      filters?: FilterBoxInput,
    ) => {
      setIsLoading(true);

      return unassignTagsMutation({
        variables: {
          ...(filters ? { filters } : { labelIdentifiers }),
          tagIds,
        },
      })
        .then(({ data, errors }) => {
          const result = data?.unassignTagsFromBoxes;

          if (result?.__typename === "InsufficientPermissionError") {
            setIsLoading(false);
            if (showToasts) {
              triggerError({
                message: i18next.t(
                  "youDontHaveThePermissionsToUnassignTags",
                  "You don't have the permissions to unassign tags from these boxes.",
                ),
              });
            }
            return false;
          }

          const boxesResult = result && "updatedBoxes" in result ? result : undefined;
          const successfulBoxes = boxesResult?.updatedBoxes;
          const tagErrorInfoArray = boxesResult?.tagErrorInfo;

          setIsLoading(false);

          // unassign fails since one ore more tags causes an error
          if (tagErrorInfoArray && tagErrorInfoArray.length > 0 && showToasts) {
            triggerError({
              message: i18next.t("couldNotUnassignMultipleTagsFromBoxesTry", {
                defaultValue_one: "Could not unassign one tag from boxes. Try again?",
                defaultValue_other: "Could not unassign multiple tags from boxes. Try again?",
                count: tagErrorInfoArray.length,
              }),
            });
          }

          // unexpected graphQL error
          if (errors?.length && showToasts) {
            triggerError({
              message: i18next.t(
                "couldNotUnassignTagsFromBoxesTryAgain",
                "Could not unassign tags from boxes. Try again?",
              ),
            });
          }

          if (showToasts && successfulBoxes && successfulBoxes.length > 0) {
            createToast({
              message: i18next.t("countBoxesWereSuccessfullyUnassignedTags", {
                defaultValue_one: "A Box was successfully unassigned tags.",
                defaultValue_other: "{{count}} Boxes were successfully unassigned tags.",
                count: successfulBoxes.length,
              }),
            });
          }

          return !errors?.length && !tagErrorInfoArray?.length;
        })
        .catch((err) => {
          setIsLoading(false);
          if (showToasts) {
            triggerError({
              message:
                err +
                i18next.t(
                  "couldNotUnassignTagsFromBoxesTryAgain",
                  "Could not unassign tags from boxes. Try again?",
                ),
            });
          }
          return false;
        });
    },
    [unassignTagsMutation, triggerError, createToast],
  );

  return {
    unassignTags,
    isLoading,
  };
};
