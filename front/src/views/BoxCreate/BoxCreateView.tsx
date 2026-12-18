import { useEffect } from "react";
import { useLazyQuery, useMutation, useQuery } from "@apollo/client";
import { graphql } from "../../../../graphql/graphql";
import { Center } from "@chakra-ui/react";
import { useErrorHandling } from "hooks/useErrorHandling";
import { useNotification } from "hooks/useNotification";
import APILoadingIndicator from "components/APILoadingIndicator";
import { useNavigate, useParams } from "react-router-dom";
import { TAG_OPTIONS_FRAGMENT, PRODUCT_FIELDS_FRAGMENT } from "queries/fragments";
import { CHECK_IF_QR_EXISTS_IN_DB } from "queries/queries";
import { BoxCreate, ICreateBoxFormData } from "./components/BoxCreate";
import { AlertWithoutAction } from "components/Alerts";
import { selectedBaseAtom, selectedBaseIdAtom } from "stores/globalPreferenceStore";
import { useAtom, useAtomValue } from "jotai";
import { BOXES_QUERY_ELEMENT_FIELD_FRAGMENT } from "views/Boxes/BoxesView";
import { boxCreateFormCacheAtom } from "stores/globalCacheStore";
import { useAuth0 } from "@auth0/auth0-react";
import { useTranslation } from "react-i18next";

// TODO: Create fragment or query for ALL_PRODUCTS_AND_LOCATIONS_FOR_BASE_QUERY
export const ALL_PRODUCTS_AND_LOCATIONS_FOR_BASE_QUERY = graphql(
  `
    query AllProductsAndLocationsForBase($baseId: ID!) {
      base(id: $baseId) {
        id
        monetaryCurrencyCode
        tags(resourceType: Box) {
          ...TagOptions
        }

        # TODO create location Fragment
        locations {
          ... on ClassicLocation {
            defaultBoxState
          }
          id
          seq
          name
        }

        products {
          ...ProductFields
        }
      }
    }
  `,
  [TAG_OPTIONS_FRAGMENT, PRODUCT_FIELDS_FRAGMENT],
);

export const CREATE_BOX_MUTATION = graphql(
  `
    mutation CreateBox(
      $locationId: Int!
      $productId: Int!
      $sizeId: Int!
      $numberOfItems: Int!
      $weight: Float
      $monetaryValue: Float
      $comment: String
      $tagIds: [Int!]
      $newTagNames: [String!]
      $qrCode: String
    ) {
      createBox(
        creationInput: {
          locationId: $locationId
          productId: $productId
          numberOfItems: $numberOfItems
          sizeId: $sizeId
          qrCode: $qrCode
          weight: $weight
          monetaryValue: $monetaryValue
          comment: $comment
          tagIds: $tagIds
          newTagNames: $newTagNames
        }
      ) {
        ...BoxesQueryElementField
        # update Qr-Code in cache to be associated to this Box
        qrCode {
          code
          box {
            ... on Box {
              labelIdentifier
            }
          }
        }
      }
    }
  `,
  [BOXES_QUERY_ELEMENT_FIELD_FRAGMENT],
);

function BoxCreateView() {
  const { t } = useTranslation();
  // Basics
  const navigate = useNavigate();
  const { triggerError } = useErrorHandling();
  const { createToast } = useNotification();
  const selectedBase = useAtomValue(selectedBaseAtom);
  const baseId = useAtomValue(selectedBaseIdAtom);
  const baseName = selectedBase?.name;

  // Box-creation form cache
  const { user } = useAuth0();
  const [boxCreateFormCache, setBoxCreateFormCache] = useAtom(boxCreateFormCacheAtom);
  // Only use the cache when it belongs to the currently logged-in user and the current base.
  // Validated against loaded options below (after allProducts/allLocations are derived).
  const cacheMatchesContext =
    boxCreateFormCache.userSub &&
    boxCreateFormCache.userSub === user?.sub &&
    boxCreateFormCache.baseId === baseId;

  // variables in URL
  const qrCode = useParams<{ qrCode: string }>().qrCode!;

  // Query the QR-Code
  const [
    runCheckIfQRExistsInDB,
    { loading: qrCodeExistsLoading, error: qrCodeExistsError, data: qrCodeExistsData },
  ] = useLazyQuery(CHECK_IF_QR_EXISTS_IN_DB, {
    variables: { qrCode },
  });

  // Check the QR Code if there is a qrCode param (user read a box QR-Code)
  useEffect(() => {
    if (qrCode) runCheckIfQRExistsInDB();

    if (qrCode && qrCodeExistsData?.qrExists === false) {
      createToast({
        title: t("error", "Error"),
        type: "error",
        message: t("theQrcodeIsNotFromBoxtribute", "The QR-Code is not from Boxtribute!"),
      });
    }
    // TODO: Add check if Qr-Code is associated to a Box
  }, [qrCode, createToast, runCheckIfQRExistsInDB, qrCodeExistsData?.qrExists, t]);

  // Query Data for the Form
  const allFormOptions = useQuery(ALL_PRODUCTS_AND_LOCATIONS_FOR_BASE_QUERY, {
    variables: { baseId },
  });

  // Mutation after form submission
  const [createBoxMutation, createBoxMutationState] = useMutation(CREATE_BOX_MUTATION);

  // Prep data for Form
  const allTags = allFormOptions.data?.base?.tags;
  const allProducts = allFormOptions.data?.base?.products;
  // These are all the locations that are retrieved from the query which then filtered out the Scrap and Lost according to the defaultBoxState
  const allLocations = allFormOptions.data?.base?.locations
    .filter((location) => location?.defaultBoxState !== "Lost")
    .map((location) => ({
      ...location,
      name: location.name ?? "",
    }))
    .sort((a, b) => Number(a?.seq) - Number(b?.seq));

  // Validate the cached form data against the options loaded for the current base.
  const validCachedFormData = (() => {
    if (!cacheMatchesContext || !allProducts || !allLocations) return undefined;
    const { productId, sizeId, locationId, tagIds } = boxCreateFormCache;

    const cachedProduct = productId ? allProducts.find((p) => p.id === productId) : undefined;
    if (productId && !cachedProduct) return undefined;

    const cachedSize =
      sizeId && cachedProduct
        ? cachedProduct.sizeRange?.sizes?.find((s) => s.id === sizeId)
        : undefined;
    if (sizeId && !cachedSize) return undefined;

    const cachedLocation = locationId ? allLocations.find((l) => l.id === locationId) : undefined;
    if (locationId && !cachedLocation) return undefined;

    const validCachedTags = tagIds
      ?.map((id) => allTags?.find((t) => t.value === id))
      .filter((t): t is NonNullable<typeof t> => t != null);

    return {
      productId: cachedProduct
        ? {
            label: `${`${cachedProduct.name}`}${cachedProduct.gender !== "none" ? ` (${cachedProduct.gender})` : ""}`,
            value: cachedProduct.id,
          }
        : undefined,
      sizeId: cachedSize ? { label: cachedSize.label, value: cachedSize.id } : undefined,
      locationId: cachedLocation
        ? { label: cachedLocation.name, value: cachedLocation.id }
        : undefined,
      tags: validCachedTags,
      numberOfItems: boxCreateFormCache.numberOfItems,
    };
  })();

  // check data for form
  useEffect(() => {
    if (!allFormOptions.loading) {
      if (allLocations === undefined) {
        triggerError({
          message: t("noLocationsAreAvailable", "No locations are available!"),
        });
      }
      if (allProducts === undefined) {
        triggerError({
          message: t("noProductsAreAvailable", "No products are available!"),
        });
      }
    }
  }, [triggerError, allFormOptions.loading, allLocations, allProducts, t]);

  // Handle Submission
  const onSubmitBoxCreateForm = (createBoxData: ICreateBoxFormData) => {
    submitBoxCreation(createBoxData, false);
  };

  // Handle Submission for Create Another
  const onSubmitBoxCreateFormAndCreateAnother = (createBoxData: ICreateBoxFormData) => {
    submitBoxCreation(createBoxData, true);
  };

  const submitBoxCreation = (createBoxData: ICreateBoxFormData, createAnother: boolean) => {
    const tagIds = createBoxData?.tags
      ? createBoxData?.tags?.filter((tag) => !tag.__isNew__).map((tag) => parseInt(tag.value, 10))
      : [];

    const newTagNames = createBoxData?.tags
      ? createBoxData?.tags?.filter((tag) => tag.__isNew__).map((tag) => tag.label)
      : [];

    createBoxMutation({
      variables: {
        locationId: parseInt(createBoxData.locationId.value, 10),
        productId: parseInt(createBoxData.productId.value, 10),
        sizeId: parseInt(createBoxData.sizeId.value, 10),
        numberOfItems: createBoxData.numberOfItems,
        comment: createBoxData?.comment,
        weight: createBoxData.weight,
        monetaryValue: createBoxData.monetaryValue,
        tagIds,
        newTagNames,
        qrCode,
      },
      refetchQueries:
        // update tag options if new tag(s) created
        newTagNames.length > 0
          ? [
              {
                query: ALL_PRODUCTS_AND_LOCATIONS_FOR_BASE_QUERY,
                variables: { baseId },
              },
            ]
          : undefined,
    })
      .then((mutationResult) => {
        if (mutationResult.errors) {
          const errorCode = mutationResult.errors[0]?.extensions?.code;
          if (errorCode === "BAD_USER_INPUT") {
            triggerError({
              message: t(
                "theQrCodeIsAlreadyUsedForAnotherBox",
                "The QR code is already used for another box.",
              ),
            });
          } else if (errorCode === "INTERNAL_SERVER_ERROR") {
            // Box label-identifier generation failed
            triggerError({
              message: t(
                "couldNotCreateBoxPleaseTryAgain",
                "Could not create box. Please try again.",
              ),
            });
          } else {
            triggerError({
              message: t("errorWhileTryingToCreateBox", "Error while trying to create Box"),
            });
          }
        } else {
          // Persist the submitted field values so the next box creation is pre-filled.
          setBoxCreateFormCache({
            userSub: user?.sub,
            baseId,
            productId: createBoxData.productId.value,
            sizeId: createBoxData.sizeId.value,
            locationId: createBoxData.locationId.value,
            tagIds: createBoxData.tags?.filter((t) => !t.__isNew__).map((t) => t.value),
            numberOfItems: createBoxData.numberOfItems,
          });

          createToast({
            title: t("boxVal", "Box {{val}}", {
              val: mutationResult.data?.createBox?.labelIdentifier,
            }),
            type: "success",
            message: t(
              "successfullyCreatedWithValVal2XInVal3",
              "Successfully created with {{val}} ({{val2}}x) in {{val3}}.",
              {
                val: allFormOptions.data?.base?.products.find(
                  (p) => p.id === createBoxData.productId.value,
                )?.name,
                val2: createBoxData?.numberOfItems,
                val3: allFormOptions.data?.base?.locations.find(
                  (l) => l.id === createBoxData.locationId.value,
                )?.name,
              },
            ),
          });

          if (createAnother) {
            navigate(`/bases/${baseId}/boxes/create`);
          } else {
            navigate(`/bases/${baseId}/boxes/${mutationResult.data?.createBox?.labelIdentifier}`);
          }
        }
      })
      .catch((err) => {
        triggerError({
          message: t("yourChangesCouldNotBeSaved", "Your changes could not be saved!"),
          statusCode: err.code,
        });
      });
  };

  // Handle Loading State
  if ((qrCode && qrCodeExistsLoading) || allFormOptions.loading || createBoxMutationState.loading)
    return <APILoadingIndicator />;

  if (
    (qrCode && (!qrCodeExistsData?.qrExists || qrCodeExistsError)) ||
    allFormOptions.error ||
    !allFormOptions.data?.base
  )
    return (
      <AlertWithoutAction
        alertText={t(
          "couldNotFetchQrLocationAndProductData",
          "Could not fetch QR, Location and Product data! Please try reloading the page.",
        )}
      />
    );

  return (
    <Center flexDirection="column" gap={4}>
      {allLocations !== undefined && allLocations.length < 1 && (
        <AlertWithoutAction
          alertText={t(
            "baseNameNeedsACoordinatorToCreateAn",
            "{{baseName}} needs a coordinator to create an <InStock> warehouse location before boxes can be created!",
            { baseName },
          )}
        />
      )}
      {allProducts !== undefined && allProducts.length < 1 && (
        <AlertWithoutAction
          alertText={t(
            "baseNameNeedsACoordinatorToActivate",
            "{{baseName}} needs a coordinator to activate products types before boxes can be created!",
            { baseName },
          )}
        />
      )}
      <BoxCreate
        allLocations={allLocations || []}
        productAndSizesData={allProducts || []}
        onSubmitBoxCreateForm={onSubmitBoxCreateForm}
        onSubmitBoxCreateFormAndCreateAnother={onSubmitBoxCreateFormAndCreateAnother}
        allTags={allTags}
        currency={allFormOptions.data?.base?.monetaryCurrencyCode}
        disableSubmission={
          (allLocations !== undefined && allLocations.length < 1) ||
          (allProducts !== undefined && allProducts.length < 1)
        }
        initialValues={validCachedFormData}
      />
    </Center>
  );
}

export default BoxCreateView;
