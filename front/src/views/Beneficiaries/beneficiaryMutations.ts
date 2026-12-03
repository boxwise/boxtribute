import { ApolloCache } from "@apollo/client";
import { graphql } from "../../../../graphql/graphql";

export const CREATE_BENEFICIARY_MUTATION = graphql(`
  mutation CreateBeneficiary($creationInput: BeneficiaryCreationInput!) {
    createBeneficiary(creationInput: $creationInput) {
      __typename
      ... on Beneficiary {
        id
      }
    }
  }
`);

export const UPDATE_BENEFICIARY_MUTATION = graphql(`
  mutation UpdateBeneficiary($updateInput: BeneficiaryUpdateInput!) {
    updateBeneficiary(updateInput: $updateInput) {
      __typename
      ... on Beneficiary {
        id
      }
    }
  }
`);

export const GENERIC_ERROR_MESSAGE = "Action failed. Please try again.";
export const NO_PERMISSION_MESSAGE = "You don't have permission to execute this action.";

/** Most errors of the result unions are prevented by the form validation */
export const getBeneficiaryErrorMessage = (typename: string | undefined) =>
  typename === "InsufficientPermissionError" || typename === "UnauthorizedForBaseError"
    ? NO_PERMISSION_MESSAGE
    : GENERIC_ERROR_MESSAGE;

/**
 * Creating or updating a beneficiary changes the beneficiary rows, the beneficiary details, and
 * the family heads of the base. Without `broadcast`, mounted queries are not refetched but the
 * data is requested the next time it is needed.
 */
export const evictBeneficiaryCaches = (
  cache: ApolloCache<unknown>,
  baseId: string,
  { broadcast }: { broadcast: boolean },
) => {
  const options = { broadcast };
  cache.evict({ id: "ROOT_QUERY", fieldName: "beneficiary", ...options });
  cache.evict({ id: "ROOT_QUERY", fieldName: "beneficiaryRows", ...options });
  cache.evict({
    id: cache.identify({ __typename: "Base", id: baseId }),
    fieldName: "familyHeads",
    ...options,
  });
  cache.gc();
};
