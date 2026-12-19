import { useCallback } from "react";
import { useApolloClient, useMutation } from "@apollo/client";
import { graphql } from "../../../../../graphql/graphql";
import { useNotification } from "hooks/useNotification";
import { NO_PERMISSION_MESSAGE } from "../beneficiaryMutations";
import { IAdjustCreditFormData, toAdjustCreditInput } from "../components/adjustCreditFormUtils";
import i18next from "@boxtribute/shared-components/utils/i18n";

export const ADJUST_CREDIT_FOR_BENEFICIARIES = graphql(`
  mutation AdjustCreditForBeneficiaries($updateInput: BeneficiariesAdjustCreditInput!) {
    adjustCreditForBeneficiaries(updateInput: $updateInput) {
      __typename
      ... on BeneficiariesResult {
        updatedBeneficiaries {
          id
        }
      }
    }
  }
`);

const GENERIC_ERROR_MESSAGE = "The action failed. Please try again.";

const successMessage = (currencyName: string, count: number) =>
  i18next.t("successfullyGaveCurrencyNameToCount", {
    defaultValue_one: "Successfully gave {{currencyName}} to one family",
    defaultValue_other: "Successfully gave {{currencyName}} to {{count}} families",
    count: count,
    currencyName,
  });

/**
 * Gives credit to families. `invalidBeneficiaryIds` of the result are ignored.
 *
 * @returns a function that resolves to `true` if the credit was given. Otherwise, the user has been
 * informed about the failure.
 */
export function useAdjustCredit(baseId: string, currencyName: string) {
  const { cache } = useApolloClient();
  const { createToast } = useNotification();
  const [adjustCredit, { loading }] = useMutation(ADJUST_CREDIT_FOR_BENEFICIARIES);

  const give = useCallback(
    async (values: IAdjustCreditFormData, familyHeadIds: number[] | null) => {
      try {
        const { data } = await adjustCredit({
          variables: { updateInput: toAdjustCreditInput(values, Number(baseId), familyHeadIds) },
        });
        const result = data?.adjustCreditForBeneficiaries;
        if (result?.__typename !== "BeneficiariesResult") {
          createToast({
            type: "error",
            message:
              result?.__typename === "InsufficientPermissionError" ||
              result?.__typename === "UnauthorizedForBaseError"
                ? NO_PERMISSION_MESSAGE
                : GENERIC_ERROR_MESSAGE,
          });
          return false;
        }
        // Balances have changed. Mounted queries are refetched by their views, which must not be
        // reloaded by evicting their data (the form of the beneficiary would lose its state).
        cache.evict({ id: "ROOT_QUERY", fieldName: "beneficiaryRows", broadcast: false });
        createToast({
          type: "info",
          message: successMessage(currencyName, result.updatedBeneficiaries.length),
        });
        return true;
      } catch {
        createToast({ type: "error", message: GENERIC_ERROR_MESSAGE });
        return false;
      }
    },
    [adjustCredit, baseId, cache, createToast, currencyName],
  );

  return { give, isLoading: loading };
}
