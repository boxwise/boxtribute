import { useCallback, useEffect, useMemo } from "react";
import { useMutation, useQuery, NetworkStatus } from "@apollo/client";
import { graphql } from "gql.tada";
import {
  Alert,
  AlertDescription,
  AlertIcon,
  AlertTitle,
  Box,
  Button,
  Flex,
  Link,
  useDisclosure,
  VStack,
} from "@chakra-ui/react";
import { useNavigate, useParams } from "react-router-dom";
import { HISTORY_FIELDS_FRAGMENT, LOCATION_BASIC_FIELDS_FRAGMENT } from "queries/fragments";
import { BOXES_QUERY_ELEMENT_FIELD_FRAGMENT } from "views/Boxes/BoxesView";
import { useErrorHandling } from "hooks/useErrorHandling";
import { useNotification } from "hooks/useNotification";
import { useHasPermission } from "hooks/hooks";
import { useAuthorization } from "hooks/useAuthorization";
import {
  IAssignBoxToShipmentResult,
  IAssignBoxToShipmentResultKind,
  useAssignBoxesToShipment,
} from "hooks/useAssignBoxesToShipment";
import { IBoxBasicFields } from "types/graphql-local-only";
import { IDropdownOption } from "components/Form/SelectField";
import {
  BOX_BY_LABEL_IDENTIFIER_AND_ALL_SHIPMENTS_QUERY,
  BOX_BY_LABEL_IDENTIFIER_QUERY,
} from "queries/queries";
import { BoxViewSkeleton } from "components/Skeletons";

import { BoxReconciliationOverlay } from "components/BoxReconciliationOverlay/BoxReconciliationOverlay";
import { boxReconciliationOverlayVar } from "queries/cache";
import HistoryOverlay from "components/HistoryOverlay/HistoryOverlay";
import { ITimelineEntry } from "components/Timeline/Timeline";
import _ from "lodash";
import { formatDateKey, prepareBoxHistoryEntryText } from "utils/helpers";
import { locationToDropdownOptionTransformer } from "utils/transformers";
import BoxDetails from "./components/BoxDetails";
import TakeItemsFromBoxOverlay from "./components/TakeItemsFromBoxOverlay";
import AddItemsToBoxOverlay from "./components/AddItemsToBoxOverlay";
import { useAtomValue } from "jotai";
import { selectedBaseIdAtom } from "stores/globalPreferenceStore";
import { BoxState } from "queries/types";
import { useTranslation, Trans } from "react-i18next";

export const UPDATE_NUMBER_OF_ITEMS_IN_BOX_MUTATION = graphql(
  `
    mutation UpdateNumberOfItems($boxLabelIdentifier: String!, $numberOfItems: Int!) {
      updateBox(
        updateInput: { labelIdentifier: $boxLabelIdentifier, numberOfItems: $numberOfItems }
      ) {
        labelIdentifier
        lastModifiedOn
        lastModifiedBy {
          id
          name
        }
        history {
          ...HistoryFields
        }
        numberOfItems
      }
    }
  `,
  [HISTORY_FIELDS_FRAGMENT],
);

export const UPDATE_STATE_IN_BOX_MUTATION = graphql(
  `
    mutation UpdateState($boxLabelIdentifier: String!, $newState: BoxState!) {
      updateBox(updateInput: { labelIdentifier: $boxLabelIdentifier, state: $newState }) {
        labelIdentifier
        lastModifiedOn
        lastModifiedBy {
          id
          name
        }
        history {
          ...HistoryFields
        }
        state
      }
    }
  `,
  [HISTORY_FIELDS_FRAGMENT],
);

export const UPDATE_BOX_MUTATION = graphql(
  `
    mutation UpdateLocationOfBox($boxLabelIdentifier: String!, $newLocationId: Int!) {
      updateBox(updateInput: { labelIdentifier: $boxLabelIdentifier, locationId: $newLocationId }) {
        labelIdentifier
        lastModifiedOn
        lastModifiedBy {
          id
          name
        }
        history {
          ...HistoryFields
        }
        state
        location {
          __typename
          ...LocationBasicFields
          base {
            locations {
              ...LocationBasicFields
            }
          }
        }
      }
    }
  `,
  [HISTORY_FIELDS_FRAGMENT, LOCATION_BASIC_FIELDS_FRAGMENT],
);

export const CREATE_QR_CODE_MUTATION = graphql(
  `
    mutation CreateQrCode($boxLabelIdentifier: String!) {
      createQrCode(boxLabelIdentifier: $boxLabelIdentifier) {
        code
        box {
          ... on Box {
            labelIdentifier
            qrCode {
              code
            }
            history {
              ...HistoryFields
            }
          }
        }
      }
    }
  `,
  [HISTORY_FIELDS_FRAGMENT],
);

export const CREATE_BOX_FROM_BOX_MUTATION = graphql(
  `
    mutation CreateBoxFromBox(
      $sourceBoxLabelIdentifier: String!
      $numberOfItems: Int!
      $locationId: Int!
    ) {
      createBoxFromBox(
        creationInput: {
          sourceBoxLabelIdentifier: $sourceBoxLabelIdentifier
          numberOfItems: $numberOfItems
          locationId: $locationId
        }
      ) {
        __typename
        ... on Box {
          ...BoxesQueryElementField
          sourceBox {
            labelIdentifier
            lastModifiedOn
            lastModifiedBy {
              id
              name
            }
            history {
              ...HistoryFields
            }
            numberOfItems
          }
        }
        ... on InsufficientPermissionError {
          name
        }
        ... on ResourceDoesNotExistError {
          name
        }
        ... on UnauthorizedForBaseError {
          name
        }
        ... on DeletedLocationError {
          name
        }
        ... on DeletedBoxError {
          labelIdentifier
        }
        ... on InvalidBoxStateError {
          state
        }
        ... on InvalidNumberOfItemsError {
          invalidNumberOfItems: numberOfItems
        }
      }
    }
  `,
  [BOXES_QUERY_ELEMENT_FIELD_FRAGMENT, HISTORY_FIELDS_FRAGMENT],
);

export interface IChangeNumberOfItemsBoxData {
  numberOfItems: number;
}

function BTBox() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { triggerError } = useErrorHandling();
  const { createToast } = useNotification();
  const labelIdentifier = useParams<{ labelIdentifier: string }>().labelIdentifier!;
  const baseId = useAtomValue(selectedBaseIdAtom);
  const { isOpen: isHistoryOpen, onOpen: onHistoryOpen, onClose: onHistoryClose } = useDisclosure();
  const {
    assignBoxesToShipment,
    unassignBoxesFromShipments,
    isLoading: isAssignBoxesToShipmentLoading,
  } = useAssignBoxesToShipment();
  const hasShipmentPermission = useHasPermission("view_shipments");

  const allData = useQuery(
    hasShipmentPermission
      ? BOX_BY_LABEL_IDENTIFIER_AND_ALL_SHIPMENTS_QUERY
      : BOX_BY_LABEL_IDENTIFIER_QUERY,
    {
      variables: {
        labelIdentifier,
      },
      notifyOnNetworkStatusChange: true,
    },
  );

  // map over each box HistoryEntry to compile its timeline records
  const boxLogs: ITimelineEntry[] = allData.data?.box?.history?.flatMap((histories) =>
    _.compact([
      histories?.user && {
        action: prepareBoxHistoryEntryText(`${histories.user.name} ${histories.changes}`),
        createdBy: histories.user,
        createdOn: new Date(histories.changeDate || new Date()),
      },
    ]),
  ) as ITimelineEntry[];

  const allLogs = _.orderBy(
    _.sortBy(_.concat([...(boxLogs || [])]), "createdOn"),
    ["createdOn"],
    ["asc", "desc"],
  );
  const groupedHistoryEntries: _.Dictionary<ITimelineEntry[]> = _.groupBy(
    allLogs,
    (log) => `${formatDateKey(log?.createdOn)}`,
  );

  // sort each array of history entries in descending order
  const sortedGroupedHistoryEntries = _(groupedHistoryEntries)
    .toPairs()
    .map(([date, entries]) => ({
      date,
      entries: _.orderBy(entries, (entry) => new Date(entry?.createdOn), "desc"),
    }))
    .orderBy((group) => new Date(group.entries[0]?.createdOn), "desc")
    .value();

  const [updateNumberOfItemsMutation, updateNumberOfItemsMutationStatus] = useMutation(
    UPDATE_NUMBER_OF_ITEMS_IN_BOX_MUTATION,
  );

  const [updateStateMutation, updateStateMutationStatus] = useMutation(
    UPDATE_STATE_IN_BOX_MUTATION,
  );

  const [updateBoxLocation, updateBoxLocationMutationStatus] = useMutation(UPDATE_BOX_MUTATION);

  const [createQrCodeMutation, createQrCodeMutationStatus] = useMutation(CREATE_QR_CODE_MUTATION);

  const [createBoxFromBoxMutation, createBoxFromBoxMutationStatus] = useMutation(
    CREATE_BOX_FROM_BOX_MUTATION,
  );

  const { isOpen: isPlusOpen, onOpen: onPlusOpen, onClose: onPlusClose } = useDisclosure();
  const { isOpen: isMinusOpen, onOpen: onMinusOpen, onClose: onMinusClose } = useDisclosure();

  const boxData = allData.data?.box;

  const boxInTransit = boxData?.state
    ? ["Receiving", "MarkedForShipment", "InTransit"].includes(boxData.state)
    : false;

  useEffect(() => {
    const shipmentId = boxData?.shipmentDetail?.shipment.id;
    // open reconciliation overlay if the box state is receiving and if we're on the receiving side
    if (
      shipmentId &&
      boxData?.state === "Receiving" &&
      boxData?.shipmentDetail?.shipment.targetBase.id === baseId
    ) {
      boxReconciliationOverlayVar({
        labelIdentifier: boxData.labelIdentifier,
        isOpen: true,
        shipmentId,
      });
    } else if (shipmentId && boxData?.state === "InTransit") {
      navigate(`/bases/${baseId}/transfers/shipments/${shipmentId}`);
    }
  }, [boxData, navigate, baseId]);

  const loading =
    allData.networkStatus !== NetworkStatus.ready ||
    isAssignBoxesToShipmentLoading ||
    updateStateMutationStatus.loading ||
    updateBoxLocationMutationStatus.loading ||
    updateNumberOfItemsMutationStatus.loading ||
    createBoxFromBoxMutationStatus.loading;

  const error = allData.error;

  const onStateChange = useCallback(
    async (newState: BoxState) => {
      updateStateMutation({
        variables: {
          boxLabelIdentifier: labelIdentifier,
          newState,
        },
      })
        .then((mutationResult) => {
          if (mutationResult?.errors) {
            triggerError({
              message: t(
                "errorCouldNotUpdateTheBoxStatusToNew",
                "Error: Could not update the box status to {{newState}}",
                { newState },
              ),
            });
          } else {
            createToast({
              title: t("boxLabelIdentifier", "Box {{labelIdentifier}}", { labelIdentifier }),
              type: "success",
              message: t(
                "successfullyUpdatedTheBoxStatusToNew",
                "Successfully updated the box status to {{newState}}",
                { newState },
              ),
            });
          }
        })
        .catch(() => {
          triggerError({
            message: t(
              "couldNotUpdateTheBoxStatusToNewState",
              "Could not update the box status to {{newState}}.",
              { newState },
            ),
          });
        });
    },
    [updateStateMutation, triggerError, createToast, labelIdentifier, t],
  );

  const onSubmitTakeItemsFromBox = useCallback(
    async (boxFormValues: IChangeNumberOfItemsBoxData) => {
      if (
        boxFormValues.numberOfItems &&
        boxFormValues.numberOfItems > 0 &&
        boxData?.numberOfItems
      ) {
        if (boxFormValues.numberOfItems > boxData?.numberOfItems) {
          triggerError({
            message: t(
              "couldNotRemoveMoreThanValItems",
              "Could not remove more than {{val}} items",
              { val: boxData?.numberOfItems },
            ),
          });
        } else {
          updateNumberOfItemsMutation({
            variables: {
              boxLabelIdentifier: labelIdentifier,
              numberOfItems: (boxData?.numberOfItems || 0) - (boxFormValues?.numberOfItems || 0),
            },
          })
            .then((mutationResult) => {
              if (mutationResult?.errors) {
                triggerError({
                  message: t(
                    "errorCouldNotRemoveItemFromTheBox",
                    "Error: Could not remove item from the box",
                  ),
                });
              } else {
                createToast({
                  title: t("boxLabelIdentifier", "Box {{labelIdentifier}}", {
                    labelIdentifier: boxData.labelIdentifier,
                  }),
                  type: "success",
                  message: t(
                    "successfullyRemovedValItemsFromBox",
                    "Successfully removed {{val}} items from box",
                    { val: boxFormValues?.numberOfItems },
                  ),
                });
                onMinusClose();
              }
            })
            .catch(() => {
              triggerError({
                message: t("couldNotRemoveItemsFromTheBox", "Could not remove items from the box."),
              });
            });
        }
      }
    },
    [
      updateNumberOfItemsMutation,
      triggerError,
      onMinusClose,
      createToast,
      boxData,
      labelIdentifier,
      t,
    ],
  );

  const onSubmitAddItemstoBox = useCallback(
    async (boxFormValues: IChangeNumberOfItemsBoxData) => {
      if (
        boxFormValues.numberOfItems &&
        boxFormValues.numberOfItems > 0 &&
        (boxData?.numberOfItems || boxData?.numberOfItems === 0)
      ) {
        // The number of items must be less than the maximum MySQL signed integer value
        if ((boxData.numberOfItems || 0) + boxFormValues.numberOfItems > 2147483647) {
          triggerError({
            message: t("theNumberShouldBeSmaller", "The number should be smaller"),
          });
        } else {
          updateNumberOfItemsMutation({
            variables: {
              boxLabelIdentifier: labelIdentifier,
              numberOfItems: (boxData?.numberOfItems || 0) + (boxFormValues?.numberOfItems || 0),
            },
          })
            .then((mutationResult) => {
              if (mutationResult?.errors) {
                triggerError({
                  message: t(
                    "errorCouldNotAddItemsToTheBox",
                    "Error: Could not add items to the box",
                  ),
                });
              } else {
                createToast({
                  title: t("boxLabelIdentifier", "Box {{labelIdentifier}}", {
                    labelIdentifier: boxData.labelIdentifier,
                  }),
                  type: "success",
                  message: t(
                    "successfullyAddedValItemsToBox",
                    "Successfully added {{val}} items to box",
                    { val: boxFormValues?.numberOfItems },
                  ),
                });
                onPlusClose();
              }
            })
            .catch(() => {
              triggerError({
                message: t("couldNotAddItemsToTheBox", "Could not add items to the box."),
              });
            });
        }
      }
    },
    [
      labelIdentifier,
      boxData,
      triggerError,
      createToast,
      onPlusClose,
      updateNumberOfItemsMutation,
      t,
    ],
  );

  const onSubmitCreateBoxFromBox = useCallback(
    async (boxFormValues: { numberOfItems: number; locationId: string }) => {
      if (
        boxFormValues.numberOfItems &&
        boxFormValues.numberOfItems > 0 &&
        boxFormValues.locationId &&
        boxData?.numberOfItems
      ) {
        if (boxFormValues.numberOfItems > boxData?.numberOfItems) {
          triggerError({
            message: t(
              "couldNotRemoveMoreThanValItems",
              "Could not remove more than {{val}} items",
              { val: boxData?.numberOfItems },
            ),
          });
        } else {
          createBoxFromBoxMutation({
            variables: {
              sourceBoxLabelIdentifier: labelIdentifier,
              numberOfItems: boxFormValues.numberOfItems,
              locationId: parseInt(boxFormValues.locationId, 10),
            },
          })
            .then((mutationResult) => {
              if (mutationResult?.errors) {
                triggerError({
                  message: t("couldNotCreateBoxFromBox", "Could not create box from box"),
                });
              } else {
                const result = mutationResult?.data?.createBoxFromBox;
                if (result?.__typename === "Box") {
                  createToast({
                    title: t("boxLabelIdentifier", "Box {{labelIdentifier}}", {
                      labelIdentifier: result.labelIdentifier,
                    }),
                    type: "success",
                    message: (
                      <>
                        {t("successfullyCreatedIn", "Successfully created in")}{" "}
                        {result.location?.name}
                        <Trans i18nKey="viewBox">
                          .{" "}
                          <Link href={`./${result.labelIdentifier}`} textDecoration="underline">
                            View box
                          </Link>
                        </Trans>
                      </>
                    ),
                  });
                  onMinusClose();
                } else {
                  let errorMessage = t("couldNotCreateBoxFromBox", "Could not create box from box");
                  if (result) {
                    if (result.__typename === "DeletedLocationError" && "name" in result) {
                      errorMessage = t(
                        "locationNameHasBeenDeleted",
                        "Location {{name}} has been deleted",
                        { name: result.name },
                      );
                    } else if (
                      result.__typename === "UnauthorizedForBaseError" ||
                      result.__typename === "InsufficientPermissionError"
                    ) {
                      errorMessage = t(
                        "youDontHaveThePermissionToCreateThisBox",
                        "You don't have the permission to create this box",
                      );
                    } else if (
                      result.__typename === "ResourceDoesNotExistError" &&
                      "name" in result
                    ) {
                      errorMessage = t("nameDoesNotExist", "{{name}} does not exist", {
                        name: result.name,
                      });
                    } else if (
                      result.__typename === "DeletedBoxError" &&
                      "labelIdentifier" in result
                    ) {
                      errorMessage = t(
                        "boxLabelIdentifierHasBeenDeleted",
                        "Box {{labelIdentifier}} has been deleted",
                        { labelIdentifier: result.labelIdentifier },
                      );
                    } else if (result.__typename === "InvalidBoxStateError" && "state" in result) {
                      errorMessage = t(
                        "boxIsInAnInvalidStateForThisOperation",
                        "Box is in an invalid state ({{state}}) for this operation",
                        { state: result.state },
                      );
                    } else if (
                      result.__typename === "InvalidNumberOfItemsError" &&
                      "invalidNumberOfItems" in result
                    ) {
                      errorMessage = t(
                        "invalidNumberOfItemsInvalidNumberOfItems",
                        "Invalid number of items ({{invalidNumberOfItems}}) for this operation",
                        { invalidNumberOfItems: result.invalidNumberOfItems },
                      );
                    }
                  }
                  triggerError({
                    message: errorMessage,
                  });
                }
              }
            })
            .catch(() => {
              triggerError({
                message: t("couldNotCreateBoxFromBox2", "Could not create box from box."),
              });
            });
        }
      }
    },
    [
      labelIdentifier,
      boxData,
      triggerError,
      createToast,
      onMinusClose,
      createBoxFromBoxMutation,
      t,
    ],
  );

  const onMoveBoxToLocationClick = useCallback(
    async (locationId: string) => {
      updateBoxLocation({
        variables: {
          boxLabelIdentifier: labelIdentifier,
          newLocationId: parseInt(locationId, 10),
        },
      })
        .then((mutationResult) => {
          if (mutationResult?.errors) {
            triggerError({
              message: t("errorBoxCouldNotBeMoved", "Error: Box could not be moved!"),
            });
          } else {
            createToast({
              title: t("boxLabelIdentifier", "Box {{labelIdentifier}}", { labelIdentifier }),
              type: "success",
              message: t("successfullyMovedTheBox", "Successfully moved the box"),
            });
          }
        })
        .catch(() => {
          triggerError({
            message: t("boxCouldNotBeMoved", "Box could not be moved!"),
          });
        });
    },
    [updateBoxLocation, triggerError, createToast, labelIdentifier, t],
  );

  const onCreateQrCodeClick = useCallback(async () => {
    // Check if box, location, or product is deleted
    if (boxData?.deletedOn) {
      triggerError({
        message: t("cannotCreateQrCodeBoxIsDeleted", "Cannot create QR code: Box is deleted"),
      });
      return;
    }
    if (boxData?.product?.deletedOn) {
      triggerError({
        message: t(
          "cannotCreateQrCodeBoxProductIsDeleted",
          "Cannot create QR code: Box product is deleted",
        ),
      });
      return;
    }

    if (boxData?.location && "deletedOn" in boxData.location && boxData.location.deletedOn) {
      triggerError({
        message: t(
          "cannotCreateQrCodeBoxLocationIsDeleted",
          "Cannot create QR code: Box location is deleted",
        ),
      });
      return;
    }

    createQrCodeMutation({
      variables: {
        boxLabelIdentifier: labelIdentifier,
      },
    })
      .then((mutationResult) => {
        if (mutationResult?.errors) {
          triggerError({
            message: t("errorCouldNotCreateQrCode", "Error: Could not create QR code"),
          });
        } else {
          createToast({
            title: t("boxLabelIdentifier", "Box {{labelIdentifier}}", { labelIdentifier }),
            type: "success",
            message: t(
              "aQrCodeLabelWasSuccessfullyCreatedToShow",
              "A QR code label was successfully created. To show a printable PDF, please click the QR code icon next to the box number.",
            ),
          });
        }
      })
      .catch(() => {
        triggerError({
          message: t("couldNotCreateQrCode", "Could not create QR code"),
        });
      });
  }, [createQrCodeMutation, triggerError, createToast, labelIdentifier, boxData, t]);

  type requestType = "assign" | "unassign" | "reassign";

  const handleAssignBoxToShipmentError = useCallback(
    (shipmentId: string, kind: IAssignBoxToShipmentResultKind, type: requestType) => {
      if (kind === IAssignBoxToShipmentResultKind.WRONG_SHIPMENT_STATE) {
        triggerError({
          message: t(
            "theShipmentIsNotInThePreparingState",
            "The shipment is not in the Preparing state.",
          ),
          status: "error",
        });
      } else if (kind === IAssignBoxToShipmentResultKind.NOT_AUTHORIZED) {
        triggerError({
          message: t(
            "youDontHaveThePermissionsToTypeBoxesTo",
            "You don't have the permissions to {{type}} boxes to this shipment.",
            { type },
          ),
          status: "error",
        });
      } else {
        triggerError({
          message: t(
            "couldNotTypeTheBoxFromTheShipmentIdTry",
            "Could not {{type}} the box from the shipment {{shipmentId}}. Try again?",
            { type, shipmentId },
          ),
          status: "error",
        });
      }
    },
    [triggerError, t],
  );

  const onAssignBoxesToShipment = useCallback(
    async (shipmentId: string) => {
      const currentShipmentId = boxData?.shipmentDetail?.shipment.id;

      if (!currentShipmentId) {
        const assignedBoxResult = (await assignBoxesToShipment(
          shipmentId,
          [boxData as IBoxBasicFields],
          false,
          false,
        )) as IAssignBoxToShipmentResult;

        if (
          (assignedBoxResult?.error?.length || 0) > 0 ||
          assignedBoxResult.kind !== IAssignBoxToShipmentResultKind.SUCCESS
        ) {
          handleAssignBoxToShipmentError(shipmentId, assignedBoxResult.kind, "assign");
        } else {
          createToast({
            message: t(
              "boxHasBeenSuccessfullyAssignedToThe",
              "Box has been successfully assigned to the shipment {{shipmentId}}.",
              { shipmentId },
            ),
            status: "success",
          });
          allData.refetch();
        }
      }
    },
    [allData, assignBoxesToShipment, boxData, createToast, handleAssignBoxToShipmentError, t],
  );

  const onUnassignBoxesToShipment = useCallback(
    async (shipmentId: string) => {
      const currentShipmentId = boxData?.shipmentDetail?.shipment.id;

      const unassigmentResult = (await unassignBoxesFromShipments(
        [boxData as IBoxBasicFields],
        false,
      )) as IAssignBoxToShipmentResult;
      if (
        (unassigmentResult?.error?.length || 0) > 0 ||
        !currentShipmentId ||
        unassigmentResult.kind !== IAssignBoxToShipmentResultKind.SUCCESS
      ) {
        handleAssignBoxToShipmentError(shipmentId, unassigmentResult.kind, "unassign");
      } else {
        createToast({
          message: t(
            "boxHasBeenSuccessfullyUnassignedFromThe",
            "Box has been successfully unassigned from the shipment {{shipmentId}}",
            { shipmentId },
          ),
          status: "success",
        });
        allData.refetch();
      }
    },
    [allData, unassignBoxesFromShipments, boxData, createToast, handleAssignBoxToShipmentError, t],
  );

  const shipmentOptions: IDropdownOption[] = useMemo(() => {
    const shipmentsQueryResult = hasShipmentPermission ? (allData.data as any)?.shipments : [];
    return (
      shipmentsQueryResult
        ?.filter((shipment) => shipment.state === "Preparing" && shipment.sourceBase.id === baseId)
        ?.map((shipment) => ({
          label: `${shipment.targetBase.name} - ${shipment.targetBase.organisation.name}`,
          subTitle: shipment.labelIdentifier,
          value: shipment.id,
        })) ?? []
    );
  }, [baseId, allData.data, hasShipmentPermission]);

  const locationOptions: IDropdownOption[] = useMemo(() => {
    const locations = boxData?.location?.base?.locations ?? [];
    return locationToDropdownOptionTransformer(locations);
  }, [boxData?.location?.base?.locations]);

  const authorize = useAuthorization();
  const hasEditBoxPermission = authorize({ requiredAbps: ["manage_inventory"] });

  if (error) {
    return (
      <Alert status="error" data-testid="ErrorAlert">
        <AlertIcon />
        {t(
          "couldNotFetchBoxDataPleaseTryReloading",
          "Could not fetch Box Data! Please try reloading the page.",
        )}
      </Alert>
    );
  }
  if (allData.loading) {
    return <BoxViewSkeleton data-testid="loader" />;
  }
  const alertMessageForLegacyLocation = t(
    "toEditThisBoxPleaseMoveItToAnInstock",
    "To edit this box, please move it to an InStock\n    warehouse location. Boxtribute no longer supports LOST and SCRAP locations.",
  );

  const alertMessageForBoxWithLostScrapState = t(
    "toEditOrMoveThisBoxRemoveTheValStatus",
    "To edit or move this box, remove the {{val}} status.",
    { val: boxData?.state === "Lost" ? t("lost", "Lost") : t("scrap", "Scrap") },
  );

  const location =
    boxData?.state === "Receiving" ? boxData?.shipmentDetail?.sourceLocation : boxData?.location;

  // TODO: should we ignore all this type checking?
  const boxInLegacyLocation =
    (location &&
      "__typename" in location &&
      location.__typename === "ClassicLocation" &&
      location?.defaultBoxState === "Lost") ||
    (location &&
      "__typename" in location &&
      location.__typename === "ClassicLocation" &&
      location?.defaultBoxState === "Scrap");

  return (
    <VStack spacing={4} align="stretch">
      {boxData?.deletedOn && (
        <Alert
          status="warning"
          variant="top-accent"
          w={["100%", "80%", "100%", "80%"]}
          alignSelf="center"
        >
          <AlertIcon />
          <Box>
            <AlertTitle>
              {t("thisBoxWasDeletedOnVal", "This box was deleted on {{val}}", {
                val: new Date(boxData.deletedOn).toLocaleString("en-GB", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                }),
              })}
            </AlertTitle>
            <AlertDescription>
              {t(
                "detailsDisplayedShowHistorical",
                "Details displayed show historical information of the box prior to deletion. New actions cannot be performed on the box.",
              )}
            </AlertDescription>
          </Box>
        </Alert>
      )}
      {(boxInLegacyLocation || boxData?.state === "Lost" || boxData?.state === "Scrap") &&
        !boxData?.deletedOn && (
          <Alert
            status="info"
            variant="top-accent"
            w={["100%", "80%", "100%", "80%"]}
            alignSelf="center"
          >
            <AlertIcon />
            <Box>
              <AlertTitle>{t("note", "Note")}</AlertTitle>
              <AlertDescription>
                {boxInLegacyLocation
                  ? alertMessageForLegacyLocation
                  : alertMessageForBoxWithLostScrapState}
              </AlertDescription>
            </Box>
          </Alert>
        )}
      {boxData && !boxData.qrCode && !boxData?.deletedOn && hasEditBoxPermission && (
        <Alert
          status="warning"
          variant="top-accent"
          w={["100%", "80%", "100%", "80%"]}
          alignSelf="center"
          data-testid="no-qr-code-alert"
        >
          <AlertIcon />
          <Flex
            direction={["column", "row"]}
            justify={["center", "space-between"]}
            align={["stretch", "center"]}
            width="100%"
            gap={[2, 0]}
          >
            <Box>
              <AlertTitle>{t("missingLabel", "Missing Label")}</AlertTitle>
              <AlertDescription>
                {t(
                  "thisBoxDoesNotYetHaveAQrCodeLabel",
                  "This box does not yet have a QR code label associated with it.",
                )}
              </AlertDescription>
            </Box>
            <Button
              colorScheme="orange"
              size="sm"
              onClick={onCreateQrCodeClick}
              isLoading={createQrCodeMutationStatus.loading}
              data-testid="create-label-button"
              minW={["auto", "120px"]}
            >
              {t("createLabel", "Create label")}
            </Button>
          </Flex>
        </Alert>
      )}
      <BoxDetails
        boxData={boxData!}
        boxInTransit={boxInTransit}
        onPlusOpen={onPlusOpen}
        onHistoryOpen={onHistoryOpen}
        onMinusOpen={onMinusOpen}
        onMoveToLocationClick={onMoveBoxToLocationClick}
        onStateChange={onStateChange}
        onAssignBoxesToShipment={onAssignBoxesToShipment}
        onUnassignBoxesToShipment={onUnassignBoxesToShipment}
        isLoading={loading}
        shipmentOptions={shipmentOptions}
      />
      <AddItemsToBoxOverlay
        isLoading={loading}
        isOpen={isPlusOpen}
        onClose={onPlusClose}
        onSubmitAddItemstoBox={onSubmitAddItemstoBox}
      />
      <TakeItemsFromBoxOverlay
        isLoading={loading}
        isOpen={isMinusOpen}
        onClose={onMinusClose}
        onSubmitTakeItemsFromBox={onSubmitTakeItemsFromBox}
        onSubmitCreateBoxFromBox={onSubmitCreateBoxFromBox}
        locationOptions={locationOptions}
      />
      <BoxReconciliationOverlay
        closeOnEsc={false}
        closeOnOverlayClick={false}
        redirectToShipmentView
      />
      <HistoryOverlay
        isOpen={isHistoryOpen}
        onClose={onHistoryClose}
        data={sortedGroupedHistoryEntries}
      />
    </VStack>
  );
}

export default BTBox;
