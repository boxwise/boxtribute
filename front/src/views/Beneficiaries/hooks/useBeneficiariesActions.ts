import { useCallback, useState } from "react";
import { useApolloClient } from "@apollo/client";
import { Row } from "@tanstack/react-table";
import { graphql } from "../../../../../graphql/graphql";
import { useNotification } from "hooks/useNotification";
import { PAGE_SIZE } from "views/Boxes/boxesViewUrlState";
import { BeneficiaryRow } from "../components/types";
import { FilterBeneficiaryInput } from "../components/transformers";
import { IGiveCreditRecipient } from "../components/adjustCreditFormUtils";
import i18next from "@boxtribute/shared-components/utils/i18n";

export const BENEFICIARY_IDS_QUERY = graphql(`
  query BeneficiaryIds($baseId: Int!, $filters: FilterBeneficiaryInput) {
    beneficiaryIds(baseId: $baseId, filters: $filters) {
      __typename
      ... on BeneficiaryIds {
        ids
      }
    }
  }
`);

export const FAMILY_HEADS_FOR_CREDIT_QUERY = graphql(`
  query FamilyHeadsForCredit($baseId: ID!, $filters: FilterBeneficiaryInput) {
    base(id: $baseId) {
      id
      familyHeads(filterInput: $filters) {
        id
        firstName
        lastName
        groupIdentifier
      }
    }
  }
`);

export const ASSIGN_TAGS_TO_BENEFICIARIES = graphql(`
  mutation AssignTagsToBeneficiaries($ids: [Int!]!, $tagIds: [Int!]!) {
    assignTagsToBeneficiaries(updateInput: { ids: $ids, tagIds: $tagIds }) {
      __typename
      ... on BeneficiariesTagsOperationResult {
        updatedBeneficiaries {
          id
        }
        invalidBeneficiaryIds
        tagErrorInfo {
          id
        }
      }
    }
  }
`);

export const UNASSIGN_TAGS_FROM_BENEFICIARIES = graphql(`
  mutation UnassignTagsFromBeneficiaries($ids: [Int!]!, $tagIds: [Int!]!) {
    unassignTagsFromBeneficiaries(updateInput: { ids: $ids, tagIds: $tagIds }) {
      __typename
      ... on BeneficiariesTagsOperationResult {
        updatedBeneficiaries {
          id
        }
        invalidBeneficiaryIds
        tagErrorInfo {
          id
        }
      }
    }
  }
`);

export const REGISTER_SERVICES_FOR_BENEFICIARIES = graphql(`
  mutation RegisterServicesForBeneficiaries($ids: [Int!]!, $serviceIds: [Int!]!) {
    registerServicesForBeneficiaries(updateInput: { ids: $ids, serviceIds: $serviceIds }) {
      __typename
      ... on BeneficiariesServicesOperationResult {
        updatedBeneficiaries {
          id
        }
        invalidBeneficiaryIds
        serviceErrorInfo {
          id
        }
      }
    }
  }
`);

export const MERGE_BENEFICIARIES_INTO_FAMILY = graphql(`
  mutation MergeBeneficiariesIntoFamily($ids: [Int!]!) {
    mergeBeneficiariesIntoFamily(ids: $ids) {
      __typename
      ... on BeneficiariesResult {
        updatedBeneficiaries {
          id
        }
        invalidBeneficiaryIds
      }
    }
  }
`);

export const DETACH_BENEFICIARIES_FROM_FAMILY = graphql(`
  mutation DetachBeneficiariesFromFamily($ids: [Int!]!) {
    detachBeneficiariesFromFamily(ids: $ids) {
      __typename
      ... on BeneficiariesResult {
        updatedBeneficiaries {
          id
        }
        invalidBeneficiaryIds
      }
    }
  }
`);

export const DEACTIVATE_BENEFICIARIES = graphql(`
  mutation DeactivateBeneficiaries($ids: [Int!]!) {
    deactivateBeneficiaries(ids: $ids) {
      __typename
      ... on BeneficiariesResult {
        updatedBeneficiaries {
          id
        }
        invalidBeneficiaryIds
      }
    }
  }
`);

export const REACTIVATE_BENEFICIARIES = graphql(`
  mutation ReactivateBeneficiaries($ids: [Int!]!) {
    reactivateBeneficiaries(ids: $ids) {
      __typename
      ... on BeneficiariesResult {
        updatedBeneficiaries {
          id
        }
        invalidBeneficiaryIds
      }
    }
  }
`);

const GENERIC_ERROR_MESSAGE = "The action failed. Please try again.";
const NO_PERMISSION_MESSAGE = "You don't have permission to execute this action.";

/** Messages for the error types of the result unions of the mutations */
const ERROR_MESSAGES: Record<string, string> = {
  InsufficientPermissionError: NO_PERMISSION_MESSAGE,
  UnauthorizedForBaseError: NO_PERMISSION_MESSAGE,
  get BeneficiaryBaseMismatchError() {
    return i18next.t("invalidSelectionForBeneficiaries", "Invalid selection for beneficiaries.");
  },
  get SingleBeneficiaryForMergeError() {
    return i18next.t(
      "selectAtLeastOneValidBeneficiaryForMerge",
      "Select at least one valid beneficiary for merge.",
    );
  },
};

/** The fields of the result unions of the mutations that the actions are interested in */
interface IActionResult {
  __typename: string;
  updatedBeneficiaries?: unknown[];
  invalidBeneficiaryIds?: number[];
  tagErrorInfo?: unknown[] | null;
  serviceErrorInfo?: unknown[] | null;
}

interface IActionOptions {
  /** Completes "A beneficiary was successfully ...", e.g. "deactivated" */
  doneText: string;
  /** Completes "x beneficiaries could not be ...". If not set, invalid beneficiaries are ignored */
  warnAboutInvalid?: string;
}

const beneficiaries = (count: number) =>
  i18next.t("countBeneficiaries", {
    defaultValue_one: "{{count}} beneficiary",
    defaultValue_other: "{{count}} beneficiaries",
    count: count,
  });

interface ISelection {
  /** All beneficiaries matching the filters of the view are selected, not only the loaded ones */
  isSelectAll: boolean;
  /** Total number of beneficiaries matching the filters of the view */
  totalCount: number;
  /** Rows selected on the current page. With select-all, these are all rows of the page. */
  selectedRows: Row<BeneficiaryRow>[];
}

/**
 * Actions of the beneficiaries view. They are applied to the selected beneficiaries. If select-all
 * is active and the beneficiaries do not fit on the current page, their IDs are requested first.
 *
 * @param filters Filters of the view, including the deactivated state of the tab
 * @param onDone is called after an action was executed successfully, to reload the beneficiaries
 * and to reset the selection
 */
export function useBeneficiariesActions({
  baseId,
  filters,
  selection: { isSelectAll, totalCount, selectedRows },
  onDone,
}: {
  baseId: string;
  filters: FilterBeneficiaryInput;
  selection: ISelection;
  onDone: () => void;
}) {
  const client = useApolloClient();
  const { createToast } = useNotification();
  const [actionsAreLoading, setActionsAreLoading] = useState(false);
  const [giveCreditRecipients, setGiveCreditRecipients] = useState<IGiveCreditRecipient[] | null>(
    null,
  );

  /** `null` if the IDs could not be determined */
  const resolveIds = useCallback(async (): Promise<number[] | null> => {
    if (!isSelectAll || totalCount <= PAGE_SIZE) {
      return selectedRows.map((row) => Number(row.original.id));
    }
    try {
      const { data } = await client.query({
        query: BENEFICIARY_IDS_QUERY,
        variables: { baseId: Number(baseId), filters },
        fetchPolicy: "no-cache",
      });
      if (data?.beneficiaryIds.__typename !== "BeneficiaryIds") {
        throw new Error("Could not fetch the IDs of the beneficiaries");
      }
      return data.beneficiaryIds.ids;
    } catch (error) {
      createToast({ type: "error", message: GENERIC_ERROR_MESSAGE });
      return null;
    }
  }, [client, createToast, baseId, filters, isSelectAll, totalCount, selectedRows]);

  const execute = useCallback(
    async (
      mutate: (ids: number[]) => Promise<IActionResult | null | undefined>,
      { doneText, warnAboutInvalid }: IActionOptions,
    ) => {
      setActionsAreLoading(true);
      try {
        const ids = await resolveIds();
        // Nothing to do, or the IDs could not be determined (the user has been informed)
        if (!ids?.length) return;

        let result: IActionResult | null | undefined;
        try {
          result = await mutate(ids);
        } catch (error) {
          createToast({ type: "error", message: GENERIC_ERROR_MESSAGE });
          return;
        }
        if (!result) {
          createToast({ type: "error", message: GENERIC_ERROR_MESSAGE });
          return;
        }
        if (result.__typename in ERROR_MESSAGES) {
          createToast({ type: "error", message: ERROR_MESSAGES[result.__typename] });
          return;
        }

        const updatedCount = result.updatedBeneficiaries?.length ?? 0;
        const invalidCount = result.invalidBeneficiaryIds?.length ?? 0;
        if (updatedCount > 0) {
          createToast({
            type: "info",
            message:
              updatedCount === 1
                ? i18next.t(
                    "aBeneficiaryWasSuccessfullyDoneText",
                    "A beneficiary was successfully {{doneText}}",
                    { doneText },
                  )
                : i18next.t(
                    "updatedCountBeneficiariesWere",
                    "{{updatedCount}} beneficiaries were successfully {{doneText}}",
                    { updatedCount, doneText },
                  ),
          });
        }
        if (warnAboutInvalid && invalidCount > 0) {
          createToast({
            type: "warning",
            message: i18next.t(
              "beneficiariesCouldNotBeWarnAboutInvalid",
              "{{beneficiaries}} could not be {{warnAboutInvalid}}",
              { beneficiaries: beneficiaries(invalidCount), warnAboutInvalid },
            ),
          });
        }
        if (result.tagErrorInfo?.length) {
          createToast({
            type: "warning",
            message: i18next.t("invalidTagsSpecified", "Invalid tags specified"),
          });
        }
        if (result.serviceErrorInfo?.length) {
          createToast({
            type: "warning",
            message: i18next.t("invalidServicesSpecified", "Invalid services specified"),
          });
        }
        onDone();
      } finally {
        setActionsAreLoading(false);
      }
    },
    [resolveIds, createToast, onDone],
  );

  const onAssignTags = useCallback(
    (tagIds: string[]) =>
      execute(
        async (ids) =>
          (
            await client.mutate({
              mutation: ASSIGN_TAGS_TO_BENEFICIARIES,
              variables: { ids, tagIds: tagIds.map(Number) },
              fetchPolicy: "no-cache",
            })
          ).data?.assignTagsToBeneficiaries,
        { doneText: "assigned tags" },
      ),
    [client, execute],
  );

  const onUnassignTags = useCallback(
    (tagIds: string[]) =>
      execute(
        async (ids) =>
          (
            await client.mutate({
              mutation: UNASSIGN_TAGS_FROM_BENEFICIARIES,
              variables: { ids, tagIds: tagIds.map(Number) },
              fetchPolicy: "no-cache",
            })
          ).data?.unassignTagsFromBeneficiaries,
        { doneText: "unassigned tags" },
      ),
    [client, execute],
  );

  const onRegisterServices = useCallback(
    (serviceIds: string[]) =>
      execute(
        async (ids) =>
          (
            await client.mutate({
              mutation: REGISTER_SERVICES_FOR_BENEFICIARIES,
              variables: { ids, serviceIds: serviceIds.map(Number) },
              fetchPolicy: "no-cache",
            })
          ).data?.registerServicesForBeneficiaries,
        { doneText: i18next.t("signedUpForServices", "signed up for services") },
      ),
    [client, execute],
  );

  const onMerge = useCallback(
    () =>
      execute(
        async (ids) =>
          (
            await client.mutate({
              mutation: MERGE_BENEFICIARIES_INTO_FAMILY,
              variables: { ids },
              fetchPolicy: "no-cache",
            })
          ).data?.mergeBeneficiariesIntoFamily,
        { doneText: i18next.t("mergedIntoAFamily", "merged into a family") },
      ),
    [client, execute],
  );

  const onDetach = useCallback(
    () =>
      execute(
        async (ids) =>
          (
            await client.mutate({
              mutation: DETACH_BENEFICIARIES_FROM_FAMILY,
              variables: { ids },
              fetchPolicy: "no-cache",
            })
          ).data?.detachBeneficiariesFromFamily,
        { doneText: i18next.t("detachedFromTheirFamily", "detached from their family") },
      ),
    [client, execute],
  );

  const onDeactivate = useCallback(
    () =>
      execute(
        async (ids) =>
          (
            await client.mutate({
              mutation: DEACTIVATE_BENEFICIARIES,
              variables: { ids },
              fetchPolicy: "no-cache",
            })
          ).data?.deactivateBeneficiaries,
        { doneText: "deactivated", warnAboutInvalid: "deactivated" },
      ),
    [client, execute],
  );

  const onReactivate = useCallback(
    () =>
      execute(
        async (ids) =>
          (
            await client.mutate({
              mutation: REACTIVATE_BENEFICIARIES,
              variables: { ids },
              fetchPolicy: "no-cache",
            })
          ).data?.reactivateBeneficiaries,
        { doneText: "activated", warnAboutInvalid: "activated" },
      ),
    [client, execute],
  );

  /** Credit is given to the families of the selected beneficiaries, i.e. their family heads */
  const resolveFamilies = useCallback(async (): Promise<IGiveCreditRecipient[] | null> => {
    const loadedRows = !isSelectAll || totalCount <= PAGE_SIZE;
    const headIds = new Set(
      selectedRows.map(({ original }) => Number(original.familyHeadId ?? original.id)),
    );
    const knownHeads = new Map(
      selectedRows
        .filter(({ original }) => original.isFamilyHead)
        .map(({ original: row }) => [
          Number(row.id),
          `${row.groupIdentifier} ${row.firstName} ${row.lastName}`,
        ]),
    );
    if (loadedRows && [...headIds].every((id) => knownHeads.has(id))) {
      return [...headIds].map((id) => ({ id, label: knownHeads.get(id)! }));
    }

    // Family heads that are not selected (or selected beneficiaries that are not loaded) are
    // requested, so that the families are named after their heads
    try {
      const { data } = await client.query({
        query: FAMILY_HEADS_FOR_CREDIT_QUERY,
        variables: { baseId, filters: loadedRows ? { deactivated: false } : filters },
        fetchPolicy: "no-cache",
      });
      if (!data?.base) throw new Error("Could not fetch the families of the beneficiaries");
      const heads = (data.base.familyHeads ?? []).map(
        ({ id, firstName, lastName, groupIdentifier }) => ({
          id: Number(id),
          label: `${groupIdentifier} ${firstName} ${lastName}`,
        }),
      );
      return loadedRows ? heads.filter(({ id }) => headIds.has(id)) : heads;
    } catch (error) {
      createToast({ type: "error", message: GENERIC_ERROR_MESSAGE });
      return null;
    }
  }, [client, createToast, baseId, filters, isSelectAll, totalCount, selectedRows]);

  const onGiveCredit = useCallback(async () => {
    setActionsAreLoading(true);
    try {
      const families = await resolveFamilies();
      if (families?.length) setGiveCreditRecipients(families);
    } finally {
      setActionsAreLoading(false);
    }
  }, [resolveFamilies]);

  const onCloseGiveCredit = useCallback(() => setGiveCreditRecipients(null), []);

  return {
    actionsAreLoading,
    onAssignTags,
    onUnassignTags,
    onRegisterServices,
    onMerge,
    onDetach,
    onDeactivate,
    onReactivate,
    onGiveCredit,
    giveCreditRecipients,
    onCloseGiveCredit,
    onCreditGiven: onDone,
  };
}
