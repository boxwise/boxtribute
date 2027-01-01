import { useCallback, useState } from "react";
import { gql, useApolloClient } from "@apollo/client";
import { useErrorHandling } from "./useErrorHandling";
import { useNotification } from "./useNotification";
import { FilterBoxInput } from "queries/types";
import i18next from "@boxtribute/shared-components/utils/i18n";

export const ASSIGN_TAGS_TO_BOXES = gql`
  mutation AssignTagsToBoxes(
    $labelIdentifiers: [String!]
    $filters: FilterBoxInput
    $tagIds: [Int!]!
  ) {
    assignTagsToBoxes(
      updateInput: { labelIdentifiers: $labelIdentifiers, filters: $filters, tagIds: $tagIds }
    ) {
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
      }
    }
  }
`;

export enum IAssignTagsResultKind {
  SUCCESS = "success",
  FAIL = "fail",
  NETWORK_FAIL = "networkFail",
  BAD_USER_INPUT = "badUserInput",
  PARTIAL_FAIL = "partialFail",
}

export interface IAssignTagsResult {
  kind: IAssignTagsResultKind;
  requestedLabelIdentifiers: string[];
  successfulLabelIdentifiers?: string[];
  failedLabelIdentifiers?: string[];
  error?: any;
}

export const useAssignTags = () => {
  const { triggerError } = useErrorHandling();
  const { createToast } = useNotification();
  const [isLoading, setIsLoading] = useState(false);
  const apolloClient = useApolloClient();

  const assignTags = useCallback(
    async (
      labelIdentifiers: string[],
      tagIds: number[],
      showToastMessage: boolean = true,
      filters?: FilterBoxInput,
    ): Promise<IAssignTagsResult> => {
      setIsLoading(true);

      // Boxes specified by filters are resolved by the backend
      if (!filters && labelIdentifiers.length === 0) {
        setIsLoading(false);
        return {
          kind: IAssignTagsResultKind.BAD_USER_INPUT,
          requestedLabelIdentifiers: labelIdentifiers,
        };
      }

      try {
        const { data, errors } = await apolloClient.mutate({
          mutation: ASSIGN_TAGS_TO_BOXES,
          variables: { ...(filters ? { filters } : { labelIdentifiers }), tagIds },
        });

        setIsLoading(false);

        if ((errors?.length || 0) > 0) {
          if (showToastMessage)
            triggerError({
              message: i18next.t("couldNotAssignTagsToBoxesTryAgain", {
                defaultValue_one: "Could not assign tags to box. Try again?",
                defaultValue_other: "Could not assign tags to boxes. Try again?",
                count: labelIdentifiers.length,
              }),
            });
          return {
            kind: IAssignTagsResultKind.FAIL,
            requestedLabelIdentifiers: labelIdentifiers,
            error: errors?.[0],
          };
        }

        const assignedBoxes = data?.assignTagsToBoxes?.updatedBoxes ?? [];
        const failedLabelIdentifiers = data?.assignTagsToBoxes?.invalidBoxLabelIdentifiers ?? [];
        const successfulLabelIdentifiers: string[] = assignedBoxes.map(
          (box: any) => box.labelIdentifier,
        );

        if (showToastMessage && successfulLabelIdentifiers.length > 0) {
          createToast({
            message: i18next.t("countBoxesWereSuccessfullyAssignedTags", {
              defaultValue_one: "A Box was successfully assigned tags.",
              defaultValue_other: "{{count}} Boxes were successfully assigned tags.",
              count: successfulLabelIdentifiers.length,
            }),
          });
        }

        if (failedLabelIdentifiers.length) {
          return {
            kind: IAssignTagsResultKind.PARTIAL_FAIL,
            requestedLabelIdentifiers: labelIdentifiers,
            successfulLabelIdentifiers,
            failedLabelIdentifiers,
          };
        }

        return {
          kind: IAssignTagsResultKind.SUCCESS,
          requestedLabelIdentifiers: labelIdentifiers,
          successfulLabelIdentifiers,
        };
      } catch (err) {
        setIsLoading(false);
        if (showToastMessage)
          triggerError({
            message: i18next.t("networkIssueCouldNotAssignTagsToBoxesTry", {
              defaultValue_one: "Network issue: could not assign tags to box. Try again?",
              defaultValue_other: "Network issue: could not assign tags to boxes. Try again?",
              count: labelIdentifiers.length,
            }),
          });
        return {
          kind: IAssignTagsResultKind.NETWORK_FAIL,
          requestedLabelIdentifiers: labelIdentifiers,
          error: err,
        };
      }
    },
    [apolloClient, createToast, triggerError],
  );

  return {
    assignTags,
    isLoading,
  };
};
