import { useCallback } from "react";
import { useMutation } from "@apollo/client";

import { graphql } from "../../../graphql/graphql";
import { useNotification } from "./useNotification";
import { useErrorHandling } from "./useErrorHandling";
import i18next from "@boxtribute/shared-components/utils/i18n";

export const DISABLE_STANDARD_PRODUCT_MUTATION = graphql(
  `
    mutation DisableStandardProduct($instantiationId: ID!) {
      disableStandardProduct(instantiationId: $instantiationId) {
        __typename
        ... on Product {
          id
          type
          standardProduct {
            id
          }
          deletedOn
        }
        ... on UnauthorizedForBaseError {
          name
          organisationName
        }
        ... on BoxesStillAssignedToProductError {
          labelIdentifiers
        }
      }
    }
  `,
  [],
);

export const DELETE_PRODUCT_MUTATION = graphql(
  `
    mutation DeleteProduct($productId: ID!) {
      deleteProduct(id: $productId) {
        __typename
        ... on Product {
          id
          type
          standardProduct {
            id
          }
          deletedOn
        }
        ... on UnauthorizedForBaseError {
          name
          organisationName
        }
        ... on BoxesStillAssignedToProductError {
          labelIdentifiers
        }
      }
    }
  `,
  [],
);

export const useDisableOrDeleteProducts = () => {
  const { createToast } = useNotification();
  const { triggerError } = useErrorHandling();

  const [disableStandardProductMutation, { loading: disableStandardProductMutationLoading }] =
    useMutation(DISABLE_STANDARD_PRODUCT_MUTATION);
  const [deleteProductMutation, { loading: deleteProductMutationLoading }] =
    useMutation(DELETE_PRODUCT_MUTATION);

  const handleDisableOrDeleteProduct = useCallback(
    (
      disableOrDelete: "disable" | "delete",
      message: JSX.Element,
      customProductOrinstantiationId?: string,
      instockItemsCount?: number,
      transferItemsCount?: number,
    ) => {
      const displayMessageToUser = (
        typename: string,
        organisationName: string,
        labelIdentifiers: string[],
      ) => {
        switch (typename) {
          case "Product":
            createToast({
              message:
                disableOrDelete === "disable"
                  ? i18next.t(
                      "theAssortStandardProductWasSuccessfully",
                      "The ASSORT standard product was successfully disabled.",
                    )
                  : i18next.t(
                      "theProductWasSuccessfullyDeleted",
                      "The product was successfully deleted.",
                    ),
            });
            break;
          case "InsufficientPermissionError":
            triggerError({
              message:
                disableOrDelete === "disable"
                  ? i18next.t(
                      "youDontHavePermissionToDisableThisAssort",
                      "You don't have permission to disable this ASSORT standard product!",
                    )
                  : i18next.t(
                      "youDontHavePermissionToDeleteThisProduct",
                      "You don't have permission to delete this product!",
                    ),
            });
            break;
          case "UnauthorizedForBaseError":
            triggerError({
              message: i18next.t(
                "thisProductBelongsToOrganization",
                "This product belongs to organization {{organisationName}}.",
                { organisationName },
              ),
            });
            break;
          case "BoxesStillAssignedToProductError":
            triggerError({
              message: i18next.t(
                "thisProductIsStillAssignedToTheFollowing",
                "This product is still assigned to the following boxes: {{labelIdentifiers}}.",
                { labelIdentifiers: labelIdentifiers.join(", ") },
              ),
            });
            break;
          default:
            triggerError({
              message:
                disableOrDelete === "disable"
                  ? i18next.t(
                      "couldNotDisableThisAssortStandardProduct",
                      "Could not disable this ASSORT standard product! Try again?",
                    )
                  : i18next.t(
                      "couldNotDeleteThisProductTryAgain",
                      "Could not delete this product! Try again?",
                    ),
            });
            break;
        }
      };

      if (
        (instockItemsCount !== undefined && instockItemsCount > 0) ||
        (transferItemsCount !== undefined && transferItemsCount > 0)
      ) {
        createToast({
          title: i18next.t("valProductWithActiveStock", "{{val}} Product with Active Stock", {
            val:
              disableOrDelete === "disable"
                ? i18next.t("disabling", "Disabling")
                : i18next.t("deleting", "Deleting"),
          }),
          message,
          type: "error",
          duration: 10000,
        });
      } else if (customProductOrinstantiationId && disableOrDelete === "disable") {
        disableStandardProductMutation({
          variables: {
            instantiationId: customProductOrinstantiationId,
          },
        })
          .then(({ data }) => {
            const result = data?.disableStandardProduct;
            if (!result) return;

            displayMessageToUser(
              result.__typename,
              (result.__typename === "UnauthorizedForBaseError" && result.organisationName) || "",
              (result.__typename === "BoxesStillAssignedToProductError" &&
                result.labelIdentifiers) || [""],
            );
          })
          .catch(() => {
            // Handle network or other errors
            triggerError({
              message: i18next.t(
                "couldNotDisableThisAssortStandardProduct",
                "Could not disable this ASSORT standard product! Try again?",
              ),
            });
          });
      } else if (customProductOrinstantiationId && disableOrDelete === "delete") {
        deleteProductMutation({
          variables: {
            productId: customProductOrinstantiationId,
          },
        })
          .then(({ data }) => {
            const result = data?.deleteProduct;
            if (!result) return;

            displayMessageToUser(
              result.__typename,
              (result.__typename === "UnauthorizedForBaseError" && result.organisationName) || "",
              (result.__typename === "BoxesStillAssignedToProductError" &&
                result.labelIdentifiers) || [""],
            );
          })
          .catch(() => {
            // Handle network or other errors
            triggerError({
              message: i18next.t(
                "couldNotDeleteThisProductTryAgain",
                "Could not delete this product! Try again?",
              ),
            });
          });
      } else {
        triggerError({
          message:
            disableOrDelete === "disable"
              ? i18next.t(
                  "noInstantiationidProvidedForDisabling",
                  "No instantiationId provided for disabling product.",
                )
              : i18next.t(
                  "noProductIdProvidedForDeletingProduct",
                  "No product ID provided for deleting product.",
                ),
          userMessage: i18next.t("somethingWentWrong2", "Something went wrong."),
        });
      }
    },
    [createToast, deleteProductMutation, disableStandardProductMutation, triggerError],
  );

  return {
    disableStandardProductMutationLoading,
    deleteProductMutationLoading,
    handleDisableOrDeleteProduct,
  };
};
