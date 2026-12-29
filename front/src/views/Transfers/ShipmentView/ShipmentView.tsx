import { useMutation, useQuery, useApolloClient } from "@apollo/client";
import { graphql } from "../../../../../graphql/graphql";
import { formatDateKey } from "utils/helpers";
import {
  Box,
  Center,
  Heading,
  VStack,
  Flex,
  Spacer,
  Alert,
  AlertIcon,
  Skeleton,
  useDisclosure,
} from "@chakra-ui/react";
import _ from "lodash";
import { useCallback, useMemo, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { useAtomValue } from "jotai";
import { useErrorHandling } from "hooks/useErrorHandling";
import { useNotification } from "hooks/useNotification";
import { AUTOMATCH_TARGET_PRODUCT_FRAGMENT, SHIPMENT_FIELDS_FRAGMENT } from "queries/fragments";
import { ButtonSkeleton, ShipmentCardSkeleton, TabsSkeleton } from "components/Skeletons";
import { BoxReconciliationOverlay } from "components/BoxReconciliationOverlay/BoxReconciliationOverlay";
import { UPDATE_SHIPMENT_WHEN_RECEIVING } from "queries/mutations";
import { UNASSIGN_BOXES_FROM_SHIPMENTS } from "hooks/useAssignBoxesToShipment";
import { boxReconciliationOverlayVar } from "queries/cache";
import { MobileBreadcrumbButton } from "components/BreadcrumbNavigation";
import { ITimelineEntry } from "components/Timeline/Timeline";
import ShipmentCard from "./components/ShipmentCard";
import ShipmentTabs from "./components/ShipmentTabs";
import ShipmentOverlay, { IShipmentOverlayData } from "./components/ShipmentOverlay";
import ShipmentActionButtons from "./components/ShipmentActionButtons";
import ShipmentReceivingContent from "./components/ShipmentReceivingContent";
import ShipmentReceivingCard from "./components/ShipmentReceivingCard";
import { useLoadAndSetGlobalPreferences } from "hooks/useLoadAndSetGlobalPreferences";
import { availableBasesAtom, selectedBaseIdAtom } from "stores/globalPreferenceStore";
import { User } from "../../../../../graphql/types";
import { ShipmentDetail, ShipmentDetailWithAutomatchProduct, ShipmentState } from "queries/types";
import { MOVED_BOXES_QUERY } from "@boxtribute/shared-components/statviz/queries/queries";
import { useTranslation } from "react-i18next";

enum ShipmentActionEvent {
  ShipmentStarted = "Shipment Started",
  ShipmentCanceled = "Shipment Canceled",
  ShipmentSent = "Shipment Sent",
  ShipmentStartReceiving = "Shipment Being Received",
  ShipmentCompleted = "Shipment Completed",
  BoxAdded = "Box Added",
  BoxRemoved = "Box Removed",
  BoxLost = "Box Marked Lost",
  BoxReceived = "Box Received",
}

// graphql query and mutations
export const SHIPMENT_BY_ID_QUERY = graphql(
  `
    query ShipmentById($id: ID!) {
      shipment(id: $id) {
        ...ShipmentFields
        details {
          ...AutomatchTargetProduct
        }
      }
    }
  `,
  [SHIPMENT_FIELDS_FRAGMENT, AUTOMATCH_TARGET_PRODUCT_FRAGMENT],
);

export const SEND_SHIPMENT = graphql(
  `
    mutation SendShipment($id: ID!) {
      sendShipment(id: $id) {
        ...ShipmentFields
      }
    }
  `,
  [SHIPMENT_FIELDS_FRAGMENT],
);

export const CANCEL_SHIPMENT = graphql(
  `
    mutation CancelShipment($id: ID!) {
      cancelShipment(id: $id) {
        ...ShipmentFields
      }
    }
  `,
  [SHIPMENT_FIELDS_FRAGMENT],
);

export const LOST_SHIPMENT = graphql(
  `
    mutation LostShipment($id: ID!) {
      markShipmentAsLost(id: $id) {
        ...ShipmentFields
      }
    }
  `,
  [SHIPMENT_FIELDS_FRAGMENT],
);

export const START_RECEIVING_SHIPMENT = graphql(
  `
    mutation StartReceivingShipment($id: ID!) {
      startReceivingShipment(id: $id) {
        ...ShipmentFields
      }
    }
  `,
  [SHIPMENT_FIELDS_FRAGMENT],
);

export const UPDATE_MARKED_FOR_SHIPMENT_BOX = graphql(`
  mutation UpdateMarkedForShipmentBox(
    $labelIdentifier: String!
    $weight: Float
    $monetaryValue: Float
  ) {
    updateMarkedForShipmentBox(
      updateInput: {
        labelIdentifier: $labelIdentifier
        weight: $weight
        monetaryValue: $monetaryValue
      }
    ) {
      labelIdentifier
      weight
      monetaryValue
      weightDisplayUnit {
        symbol
      }
    }
  }
`);

interface IMissingWeightOrMonetaryValueAlertProps {
  show: boolean;
  onClick: () => void;
}

function MissingWeightOrMonetaryValueAlert({
  show,
  onClick,
}: IMissingWeightOrMonetaryValueAlertProps) {
  const { t } = useTranslation();
  if (!show) return null;
  return (
    <Alert status="warning" onClick={onClick} cursor="pointer">
      <AlertIcon />
      {t("addMissingBoxWeightvalueOptional", "Add missing box weight/value (optional)")}
    </Alert>
  );
}

function ShipmentView() {
  const { t } = useTranslation();
  const apolloClient = useApolloClient();
  const { triggerError } = useErrorHandling();
  const { createToast } = useNotification();
  const availableBases = useAtomValue(availableBasesAtom);
  const selectedBaseId = useAtomValue(selectedBaseIdAtom);

  const {
    isOpen: isShipmentOverlayOpen,
    onClose: onShipmentOverlayClose,
    onOpen: onShipmentOverlayOpen,
  } = useDisclosure();
  // State to show minus button near boxes when remove button is triggered
  const [showRemoveIcon, setShowRemoveIcon] = useState(false);
  const [shipmentState, setShipmentState] = useState<ShipmentState>();
  // State to pass Data from a row to the Overlay
  const [shipmentOverlayData, setShipmentOverlayData] = useState<IShipmentOverlayData>();
  // Accordion indices to expand when the missing weight/value alert is clicked
  const [missingValueExpandedIndices, setMissingValueExpandedIndices] = useState<
    number[] | undefined
  >(undefined);
  const { isLoading: isGlobalStateLoading } = useLoadAndSetGlobalPreferences();

  // variables in URL
  const shipmentId = useParams<{ id: string }>().id!;

  // fetch shipment data
  const { loading, error, data } = useQuery(SHIPMENT_BY_ID_QUERY, {
    variables: {
      id: shipmentId,
    },
    // returns cache first, but syncs with server in background
    fetchPolicy: "cache-and-network",
  });

  useEffect(() => {
    setShipmentState(data?.shipment?.state || undefined);
    return () => {
      setShipmentState(undefined);
    };
  }, [data]);

  // Mutations for shipment actions
  const [removeBoxesFromShipments, removeBoxesFromShipmentsStatus] = useMutation(
    UNASSIGN_BOXES_FROM_SHIPMENTS,
    {
      refetchQueries: [{ query: SHIPMENT_BY_ID_QUERY, variables: { id: shipmentId } }],
      awaitRefetchQueries: true,
    },
  );

  const [cancelShipment, cancelShipmentStatus] = useMutation(CANCEL_SHIPMENT);
  const [lostShipment, lostShipmentStatus] = useMutation(LOST_SHIPMENT, {
    onCompleted: () => refetchMovedBoxes(),
  });
  const [sendShipment, sendShipmentStatus] = useMutation(SEND_SHIPMENT);
  const [startReceivingShipment, startReceivingShipmentStatus] =
    useMutation(START_RECEIVING_SHIPMENT);
  const [updateShipmentWhenReceiving, updateShipmentWhenReceivingStatus] = useMutation(
    UPDATE_SHIPMENT_WHEN_RECEIVING,
  );

  const [updateMarkedForShipmentBox] = useMutation(UPDATE_MARKED_FOR_SHIPMENT_BOX);

  // shipment actions in the modal
  const handleShipment = useCallback(
    (mutation, kind, successMessage = "", failedMessage = "", showSuccessMessage = true) =>
      () => {
        mutation({
          variables: {
            id: shipmentId,
          },
        })
          .then((res) => {
            if (!res?.errors) {
              onShipmentOverlayClose();
              if (showSuccessMessage) {
                createToast({
                  type: "success",
                  message:
                    successMessage !== ""
                      ? successMessage
                      : t(
                          "successfullyKindEdTheShipment",
                          "Successfully {{kind}}ed the shipment.",
                          { kind },
                        ),
                });
              }
            } else {
              triggerError({
                message:
                  failedMessage !== ""
                    ? failedMessage
                    : t("couldNotKindTheShipment", "Could not {{kind}} the shipment.", { kind }),
              });
            }
          })
          .catch(() => {
            triggerError({
              message:
                failedMessage !== ""
                  ? failedMessage
                  : t("couldNotKindTheShipment", "Could not {{kind}} the shipment.", { kind }),
            });
          });
      },
    [onShipmentOverlayClose, createToast, triggerError, shipmentId, t],
  );

  const onCancel = handleShipment(cancelShipment, "cancel");
  const onSend = handleShipment(
    sendShipment,
    "send",
    t("shipmentWasSentSuccessfully", "Shipment was Sent Successfully"),
  );
  const onLost = handleShipment(
    lostShipment,
    "lost",
    t("successfullyMarkedTheShipmentAsLost", "Successfully marked the shipment as Lost."),
    t("couldNotMarkingTheShipmentAsLost", "Could not marking the shipment as Lost."),
  );
  const onReceive = handleShipment(startReceivingShipment, "receive", "", "", false);

  // callback function triggered when a state button is clicked.
  const openShipmentOverlay = useCallback(() => {
    setShipmentOverlayData({
      id: data?.shipment?.id,
      state: data?.shipment?.state,
      sourceOrg: data?.shipment?.sourceBase.organisation.name,
      targetOrg: data?.shipment?.targetBase.organisation.name,
    } as IShipmentOverlayData);
    onShipmentOverlayOpen();
  }, [setShipmentOverlayData, onShipmentOverlayOpen, data]);

  const openBoxReconciliationOverlay = useCallback(
    (labelIdentifier: string) => {
      boxReconciliationOverlayVar({
        labelIdentifier,
        isOpen: true,
        shipmentId,
      });
    },
    [shipmentId],
  );

  const onMinusClick = () => setShowRemoveIcon(!showRemoveIcon);

  const refetchMovedBoxes = useCallback(() => {
    const targetBaseId = data?.shipment?.targetBase?.id;
    if (!targetBaseId) return;
    apolloClient
      .query({
        query: MOVED_BOXES_QUERY,
        variables: { baseId: parseInt(targetBaseId, 10) },
        fetchPolicy: "network-only",
      })
      .catch(() => {
        // Background refetch failure is non-critical; ignore silently.
      });
  }, [apolloClient, data?.shipment?.targetBase?.id]);

  const onRemainingBoxesUndelivered = useCallback(() => {
    const lostBoxLabelIdentifiers = data?.shipment?.details
      .filter((shipmentDetail) => shipmentDetail.box.state === "Receiving")
      .map((shipmentDetail) => shipmentDetail.box.labelIdentifier) as string[];

    updateShipmentWhenReceiving({
      variables: {
        id: shipmentId,
        lostBoxLabelIdentifiers,
      },
    })
      .then((mutationResult) => {
        if (mutationResult?.errors) {
          triggerError({
            message: t(
              "errorCouldNotChangeStateOfRemainingBoxes",
              "Error: Could not change state of remaining boxes.",
            ),
          });
        } else {
          onShipmentOverlayClose();
          createToast({
            title: t("boxLostBoxLabelIdentifiers", "Box {{lostBoxLabelIdentifiers}}", {
              lostBoxLabelIdentifiers,
            }),
            type: "success",
            message: t(
              "changedTheStateOfRemainingBoxesTo",
              "Changed the state of remaining boxes to undelivered",
            ),
          });
          refetchMovedBoxes();
        }
      })
      .catch(() => {
        triggerError({
          message: t(
            "couldNotRemoveTheBoxFromTheShipment",
            "Could not remove the box from the shipment.",
          ),
        });
      });
  }, [
    triggerError,
    createToast,
    updateShipmentWhenReceiving,
    data,
    shipmentId,
    onShipmentOverlayClose,
    refetchMovedBoxes,
    t,
  ]);

  const onRemoveBox = useCallback(
    (boxLabelIdentifier: string) => {
      removeBoxesFromShipments({
        variables: {
          labelIdentifiers: [boxLabelIdentifier],
        },
      })
        .then((mutationResult) => {
          if (mutationResult?.errors) {
            triggerError({
              message: t("errorCouldNotRemoveBox", "Error: Could not remove box."),
            });
          } else {
            createToast({
              title: t("boxLabelIdentifier2", "Box {{boxLabelIdentifier}}", { boxLabelIdentifier }),
              type: "success",
              message: t(
                "successfullyRemovedTheBoxFromTheShipment",
                "Successfully removed the box from the shipment.",
              ),
            });
          }
        })
        .catch(() => {
          triggerError({
            message: t(
              "couldNotRemoveTheBoxFromTheShipment",
              "Could not remove the box from the shipment.",
            ),
          });
        });
    },
    [triggerError, createToast, removeBoxesFromShipments, t],
  );

  const onBulkRemoveBox = useCallback(
    (boxLabelIdentifiers: string[]) => {
      setShowRemoveIcon(false);
      removeBoxesFromShipments({
        variables: {
          labelIdentifiers: boxLabelIdentifiers,
        },
      })
        .then((mutationResult) => {
          if (mutationResult?.errors) {
            triggerError({
              message: t("errorCouldNotRemoveBox", "Error: Could not remove box."),
            });
          } else {
            createToast({
              title: t("boxLabelIdentifiers", "Box {{boxLabelIdentifiers}}", {
                boxLabelIdentifiers,
              }),
              type: "success",
              message: t(
                "successfullyRemovedTheBoxFromTheShipment",
                "Successfully removed the box from the shipment.",
              ),
            });
          }
        })
        .catch(() => {
          triggerError({
            message: t(
              "couldNotRemoveTheBoxFromTheShipment",
              "Could not remove the box from the shipment.",
            ),
          });
        });
    },
    [triggerError, createToast, removeBoxesFromShipments, t],
  );

  const onUpdateBox = useCallback(
    (labelIdentifier: string, weight: number | null, monetaryValue: number | null) => {
      updateMarkedForShipmentBox({
        variables: {
          labelIdentifier,
          weight: weight ?? undefined,
          monetaryValue: monetaryValue ?? undefined,
        },
      })
        .then((mutationResult) => {
          if (mutationResult?.errors) {
            triggerError({
              message: t("errorCouldNotUpdateBox", "Error: Could not update box."),
            });
          } else {
            createToast({
              title: t("boxLabelIdentifier", "Box {{labelIdentifier}}", { labelIdentifier }),
              type: "success",
              message: t("successfullyUpdatedTheBox", "Successfully updated the box."),
            });
          }
        })
        .catch(() => {
          triggerError({
            message: t("couldNotUpdateTheBox", "Could not update the box."),
          });
        });
    },
    [triggerError, createToast, updateMarkedForShipmentBox, t],
  );

  const isLoadingFromMutation =
    removeBoxesFromShipmentsStatus.loading ||
    cancelShipmentStatus.loading ||
    sendShipmentStatus.loading ||
    startReceivingShipmentStatus.loading ||
    updateShipmentWhenReceivingStatus.loading ||
    lostShipmentStatus.loading;

  const shipmentContents = useMemo(
    () =>
      (data?.shipment?.details.filter((item) => item.removedOn === null) ??
        []) as ShipmentDetailWithAutomatchProduct[],
    [data?.shipment?.details],
  );
  const shipmentDetailsForTotals = shipmentContents.filter((item) => item.lostOn === null);
  const hasShipmentWeight = shipmentDetailsForTotals.some((item) => item.box.weight != null);
  const estimatedShipmentWeight = hasShipmentWeight
    ? shipmentDetailsForTotals.reduce((total, item) => total + (item.box.weight ?? 0), 0)
    : null;
  const shipmentWeightUnit =
    shipmentDetailsForTotals.find((item) => item.box.weightDisplayUnit?.symbol)?.box
      .weightDisplayUnit?.symbol ?? null;
  const hasShipmentMonetaryValue = shipmentDetailsForTotals.some(
    (item) => item.box.monetaryValue != null,
  );
  const estimatedShipmentMonetaryValue = hasShipmentMonetaryValue
    ? shipmentDetailsForTotals.reduce((total, item) => total + (item.box.monetaryValue ?? 0), 0)
    : null;
  const shipmentCurrency = data?.shipment?.sourceBase.monetaryCurrencyCode ?? null;
  const hasMissingWeightOrMonetaryValue = shipmentContents.some(
    (item) => item.box.weight == null || item.box.monetaryValue == null,
  );

  /**
   * Computes which accordion group indices (using the same product-gender grouping
   * as ShipmentTabs / ShipmentContent) have at least one box with a missing weight
   * or monetary value, then expands those groups.
   */
  const onMissingValueAlertClick = useCallback(() => {
    const groups = _.values(
      _(shipmentContents)
        .groupBy((detail) => `${detail?.sourceProduct?.name}_${detail?.sourceProduct?.gender}`)
        .mapValues((group) => ({
          totalLosts: group.filter((detail) => detail?.lostOn !== null).length,
          hasMissing: group.some(
            (detail) => detail.box.weight == null || detail.box.monetaryValue == null,
          ),
        }))
        .orderBy((value) => value.totalLosts, "asc")
        .value(),
    );

    const indices = groups
      .map((group, index) => (group.hasMissing ? index : -1))
      .filter((i) => i !== -1);

    setMissingValueExpandedIndices(indices);
  }, [shipmentContents]);

  const changesLabel = (history: any): string => {
    let changes = "";
    if (
      [
        ShipmentActionEvent.ShipmentCanceled,
        ShipmentActionEvent.ShipmentCompleted,
        ShipmentActionEvent.ShipmentSent,
        ShipmentActionEvent.ShipmentStartReceiving,
        ShipmentActionEvent.ShipmentStarted,
      ].includes(history.action)
    ) {
      changes = t("shipmentIsActionByVal", "Shipment is {{action}} by {{val}}", {
        action: history.action.toLowerCase().replace("shipment", ""),
        val: history.createdBy?.name,
      });
    } else {
      changes = t("boxIsActionByVal", "Box {{box}}  is {{action}} by {{val}}", {
        box: history.box,
        action: history.action.toLowerCase().replace("box", ""),
        val: history.createdBy?.name,
      });
    }

    return changes;
  };

  const generateShipmentHistory = (
    entry: Partial<Record<ShipmentActionEvent, { createdOn: string; createdBy: Partial<User> }>>,
  ): ITimelineEntry[] => {
    const shipmentHistory: ITimelineEntry[] = [];

    Object.entries(entry).forEach(([action, shipmentObj]) => {
      if (shipmentObj.createdOn) {
        shipmentHistory.push({
          action: action as ShipmentActionEvent,
          createdBy: shipmentObj.createdBy as User,
          createdOn: new Date(shipmentObj.createdOn),
        });
      }
    });

    return shipmentHistory;
  };

  const shipmentLogs: ITimelineEntry[] = generateShipmentHistory({
    [ShipmentActionEvent.ShipmentStarted]: {
      createdOn: data?.shipment?.startedOn || "",
      createdBy: data?.shipment?.startedBy as User,
    },
    [ShipmentActionEvent.ShipmentCanceled]: {
      createdOn: data?.shipment?.canceledOn || "",
      createdBy: data?.shipment?.canceledBy as User,
    },
    [ShipmentActionEvent.ShipmentSent]: {
      createdOn: data?.shipment?.sentOn || "",
      createdBy: data?.shipment?.sentBy as User,
    },
    [ShipmentActionEvent.ShipmentStartReceiving]: {
      createdOn: data?.shipment?.receivingStartedOn || "",
      createdBy: data?.shipment?.receivingStartedBy as User,
    },
    [ShipmentActionEvent.ShipmentCompleted]: {
      createdOn: data?.shipment?.completedOn || "",
      createdBy: data?.shipment?.completedBy as User,
    },
  });

  const shipmentDetailLogs = (data?.shipment?.details as ShipmentDetail[])?.flatMap((detail) =>
    _.compact([
      detail?.createdBy && {
        box: detail.box.labelIdentifier,
        action: ShipmentActionEvent.BoxAdded,
        createdBy: detail?.createdBy as User,
        createdOn: new Date(detail?.createdOn),
      },
      detail?.removedOn && {
        box: detail.box.labelIdentifier,
        action: ShipmentActionEvent.BoxRemoved,
        createdBy: detail?.removedBy as User,
        createdOn: new Date(detail?.removedOn),
      },
      detail?.lostOn && {
        box: detail.box.labelIdentifier,
        action: ShipmentActionEvent.BoxLost,
        createdBy: detail?.lostBy as User,
        createdOn: new Date(detail?.lostOn),
      },
      detail?.receivedOn && {
        box: detail.box.labelIdentifier,
        action: ShipmentActionEvent.BoxReceived,
        createdBy: detail?.receivedBy as User,
        createdOn: new Date(detail?.receivedOn),
      },
    ]),
  );

  const allLogs = _.orderBy(
    _.sortBy(_.concat([...(shipmentLogs || []), ...(shipmentDetailLogs || [])]), "createdOn"),
    ["createdOn"],
    ["asc", "desc"],
  );
  const groupedHistoryEntries: _.Dictionary<ITimelineEntry[]> = _.groupBy(
    allLogs,
    (log) => `${formatDateKey(log?.createdOn)}`,
  );

  const sortedGroupedHistoryEntries = _(groupedHistoryEntries)
    .toPairs()
    .map(([date, entries]) => ({
      date,
      entries: _.orderBy(entries, (entry) => new Date(entry?.createdOn), "desc").map((entry) => ({
        ...entry,
        action: changesLabel(entry),
      })),
    }))
    .orderBy((entry) => new Date(entry.date), "desc")
    .value();

  // The currently selected base decides the side of the shipment. Fall back to all available bases
  // (e.g. for users who have access to bases of multiple organisations).
  let isSender: boolean | undefined;
  if (availableBases && data?.shipment && data?.shipment?.sourceBase?.id) {
    if (data.shipment.targetBase?.id === selectedBaseId) {
      isSender = false;
    } else if (data.shipment.sourceBase.id === selectedBaseId) {
      isSender = true;
    } else {
      isSender = availableBases.some((b) => b.id === data.shipment?.sourceBase.id);
    }
  }

  let shipmentTitle = <Heading>{t("viewShipment", "View Shipment")}</Heading>;
  let shipmentTab;
  let shipmentCard;
  let canUpdateShipment = false;
  let canCancelShipment = false;
  let canLooseShipment = false;
  let shipmentActionButtons = <Box />;

  if (error) {
    shipmentTab = (
      <Alert status="error" data-testid="ErrorAlert">
        <AlertIcon />
        {t(
          "couldNotFetchShipmentDataPleaseTry2",
          "Could not fetch Shipment data! Please try reloading the page.",
        )}
      </Alert>
    );
  } else if (loading || isGlobalStateLoading || isSender === undefined) {
    shipmentTitle = <Skeleton height="50px" width="200px" data-testid="loader" />;
    shipmentCard = <ShipmentCardSkeleton />;
    shipmentTab = <TabsSkeleton />;
    shipmentActionButtons = <ButtonSkeleton />;
  } else {
    if ("Preparing" === shipmentState && isSender) {
      canUpdateShipment = true;
      canCancelShipment = true;

      shipmentTitle = <Heading>{t("prepareShipment", "Prepare Shipment")}</Heading>;
    } else if ("Sent" === shipmentState && isSender) {
      canLooseShipment = true;
    } else if ("Sent" === shipmentState && !isSender) {
      canLooseShipment = true;
    } else if ("Receiving" === shipmentState && !isSender) {
      canLooseShipment = true;
      shipmentTitle = <Heading>{t("receivingShipment", "Receiving Shipment")}</Heading>;
    } else if ("Preparing" === shipmentState && !isSender) {
      canCancelShipment = true;
    }

    shipmentActionButtons = (
      <ShipmentActionButtons
        isLoadingFromMutation={isLoadingFromMutation}
        shipmentState={shipmentState}
        shipmentContents={shipmentContents}
        onLost={onLost}
        onCancel={openShipmentOverlay}
        onReceive={onReceive}
        onSend={onSend}
        openShipmentOverlay={openShipmentOverlay}
        isSender={isSender}
      />
    );

    shipmentTab = (
      <ShipmentTabs
        shipmentState={shipmentState}
        details={shipmentContents}
        histories={sortedGroupedHistoryEntries}
        currency={shipmentCurrency}
        isLoadingMutation={isLoadingFromMutation}
        canUpdateShipment={canUpdateShipment}
        onRemoveBox={onRemoveBox}
        onBulkRemoveBox={onBulkRemoveBox}
        onUpdateBox={onUpdateBox}
        showRemoveIcon={showRemoveIcon}
        expandedIndices={missingValueExpandedIndices}
      />
    );

    shipmentCard = data?.shipment ? (
      <ShipmentCard
        canCancelShipment={canCancelShipment}
        canUpdateShipment={canUpdateShipment}
        canLooseShipment={canLooseShipment}
        isLoadingMutation={isLoadingFromMutation}
        onRemove={onMinusClick}
        onCancel={openShipmentOverlay}
        onLost={openShipmentOverlay}
        shipment={data?.shipment}
        estimatedWeight={estimatedShipmentWeight}
        estimatedMonetaryValue={estimatedShipmentMonetaryValue}
        weightUnit={shipmentWeightUnit}
        currency={shipmentCurrency}
        hasMissingWeightOrMonetaryValue={hasMissingWeightOrMonetaryValue}
      />
    ) : undefined;
  }

  let shipmentViewComponents;

  if (shipmentState === "Receiving" && !isSender && isSender !== undefined) {
    shipmentViewComponents = data?.shipment ? (
      <>
        <Flex direction="column" gap={2} paddingBottom={5}>
          <Heading>{t("receivingShipment", "Receiving Shipment")}</Heading>
          <ShipmentReceivingCard shipment={data?.shipment} />
          <ShipmentReceivingContent
            items={shipmentContents}
            onReconciliationBox={openBoxReconciliationOverlay}
          />
          {shipmentActionButtons}
        </Flex>
        <BoxReconciliationOverlay />
      </>
    ) : undefined;
  } else {
    shipmentViewComponents = (
      <Flex direction="column" gap={2} paddingBottom={5}>
        <Center>
          <VStack>
            {shipmentTitle}
            {shipmentCard}
            <MissingWeightOrMonetaryValueAlert
              show={canUpdateShipment && hasMissingWeightOrMonetaryValue}
              onClick={onMissingValueAlertClick}
            />
          </VStack>
        </Center>
        <Spacer />
        <Box>{shipmentTab}</Box>
        {shipmentActionButtons}
      </Flex>
    );
  }

  return (
    <>
      <MobileBreadcrumbButton
        label={t("backToManageShipments", "Back to Manage Shipments")}
        linkPath=".."
      />
      {shipmentViewComponents}
      <ShipmentOverlay
        isOpen={isShipmentOverlayOpen}
        isLoading={isLoadingFromMutation}
        shipmentOverlayData={shipmentOverlayData}
        onRemainingBoxesUndelivered={onRemainingBoxesUndelivered}
        onClose={onShipmentOverlayClose}
        onCancel={onCancel}
        onLost={onLost}
      />
    </>
  );
}

export default ShipmentView;
