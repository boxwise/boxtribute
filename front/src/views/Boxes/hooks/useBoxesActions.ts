import { IMoveBoxesResultKind, useMoveBoxes } from "hooks/useMoveBoxes";
import { useNotification } from "hooks/useNotification";
import { useAtomValue } from "jotai";
import { useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Row } from "@tanstack/react-table";
import { selectedBaseIdAtom } from "stores/globalPreferenceStore";
import { BoxRow } from "../components/types";
import { IDeleteBoxResultKind, useDeleteBoxes } from "hooks/useDeleteBoxes";
import { IBoxBasicFields } from "types/graphql-local-only";
import { IAssignTagsResultKind, useAssignTags } from "hooks/useAssignTags";
import { useUnassignTags } from "hooks/useUnassignTags";
import {
  IAssignBoxToShipmentResultKind,
  useAssignBoxesToShipment,
} from "hooks/useAssignBoxesToShipment";
import { BoxState, FilterBoxInput } from "queries/types";
import i18next from "@boxtribute/shared-components/utils/i18n";

const toBoxBasicFields = ({ original }: Row<BoxRow>): IBoxBasicFields => ({
  labelIdentifier: original.labelIdentifier,
  state: original.state as BoxState,
  shipmentDetail: null,
});

interface ISelectAll {
  /** Filters that select all boxes of the view, also the ones that are not loaded */
  filters: FilterBoxInput;
  /** Called after an action succeeded, to reset the selection */
  onDone: () => void;
}

/**
 * @param selectedBoxes rows selected on the current page
 * @param refetch reloads the current page of boxes. It is called after an action was executed since
 * the boxes (and the totals) might have changed.
 * @param selectAll defined if all boxes matching the filters of the view are selected. Then, the
 * actions are applied to the boxes found by the backend with `selectAll.filters` instead of to the
 * selected rows.
 */
function useBoxesActions(
  selectedBoxes: Row<BoxRow>[],
  refetch: () => Promise<void>,
  selectAll?: ISelectAll,
) {
  const navigate = useNavigate();
  const baseId = useAtomValue(selectedBaseIdAtom);
  const { createToast } = useNotification();

  // Action when clicking on a row
  const onBoxRowClick = (labelIdentifier: string) =>
    navigate(`/bases/${baseId}/boxes/${labelIdentifier}`);

  // Move Boxes
  const moveBoxesAction = useMoveBoxes();

  const onMoveBoxes = useCallback(
    (locationId: string) => {
      if (selectedBoxes.length === 0) {
        createToast({
          type: "warning",
          message: i18next.t("pleaseSelectABoxToMove", "Please select a box to move"),
        });
      }
      // The backend ignores boxes in shipment states if the boxes are found by filters
      const movableLabelIdentifiers = selectAll
        ? []
        : selectedBoxes
            .filter(
              (box) =>
                !["Receiving", "MarkedForShipment", "InTransit"].includes(box.original.state ?? ""),
            )
            .map((box) => box.original.labelIdentifier);

      const boxCountInShipmentStates = selectAll
        ? 0
        : selectedBoxes.length - movableLabelIdentifiers.length;
      if (boxCountInShipmentStates > 0) {
        createToast({
          type: "info",
          message: i18next.t("cannotMoveCountBoxesInShipmentStates", {
            defaultValue_one: "Cannot move a box in shipment states.",
            defaultValue_other: "Cannot move {{count}} boxes in shipment states.",
            count: boxCountInShipmentStates,
          }),
        });
      }
      moveBoxesAction
        .moveBoxes(
          movableLabelIdentifiers,
          parseInt(locationId, 10),
          true,
          true,
          selectAll?.filters,
        )
        .then(async (moveBoxesResult) => {
          if (
            moveBoxesResult.failedLabelIdentifiers &&
            moveBoxesResult.failedLabelIdentifiers.length > 0 &&
            moveBoxesResult.kind !== IMoveBoxesResultKind.SUCCESS_WITH_BOXES_ALREADY_AT_TARGET
          ) {
            // Full failure - none of the boxes moved
            createToast({
              type: "error",
              message: i18next.t("couldNotMoveCountBoxesTryAgain", {
                defaultValue_one: "Could not move a box. Try again?",
                defaultValue_other: "Could not move {{count}} boxes. Try again?",
                count: moveBoxesResult.failedLabelIdentifiers.length,
              }),
            });
          }
          if (moveBoxesResult.kind !== IMoveBoxesResultKind.BAD_USER_INPUT) {
            await refetch();
          }
          if (
            moveBoxesResult.kind === IMoveBoxesResultKind.SUCCESS ||
            moveBoxesResult.kind === IMoveBoxesResultKind.SUCCESS_WITH_BOXES_ALREADY_AT_TARGET
          ) {
            selectAll?.onDone();
          }
        });
    },
    [createToast, moveBoxesAction, selectedBoxes, refetch, selectAll],
  );

  // Delete Boxes
  const { deleteBoxes, isLoading: isDeleteBoxesLoading } = useDeleteBoxes();
  const onDeleteBoxes = useCallback(async () => {
    const result = selectAll
      ? await deleteBoxes([], true, true, selectAll.filters)
      : await deleteBoxes(selectedBoxes.map(toBoxBasicFields));
    await refetch();
    if (result.kind === IDeleteBoxResultKind.SUCCESS) {
      selectAll?.onDone();
    }
  }, [deleteBoxes, selectedBoxes, refetch, selectAll]);

  // Assign Tags to Boxes
  const { assignTags, isLoading: isAssignTagsLoading } = useAssignTags();
  const onAssignTags = useCallback(
    async (tagIds: string[]) => {
      const result = await assignTags(
        selectAll ? [] : selectedBoxes.map((box) => box.original.labelIdentifier),
        tagIds.map((id) => parseInt(id, 10)),
        true,
        selectAll?.filters,
      );
      if (result.kind !== IAssignTagsResultKind.BAD_USER_INPUT) {
        await refetch();
      }
      if (
        result.kind === IAssignTagsResultKind.SUCCESS ||
        result.kind === IAssignTagsResultKind.PARTIAL_FAIL
      ) {
        selectAll?.onDone();
      }
    },
    [assignTags, selectedBoxes, refetch, selectAll],
  );

  // Unassign tags from boxesMore actions
  const { unassignTags, isLoading: isUnassignTagsLoading } = useUnassignTags();
  const onUnassignTags = useCallback(
    async (tagIds: string[]) => {
      if (tagIds.length > 0) {
        const isSuccessful = await unassignTags(
          selectAll ? [] : selectedBoxes.map((box) => box.original.labelIdentifier),
          tagIds.map((id) => parseInt(id, 10)),
          true,
          selectAll?.filters,
        );
        await refetch();
        if (isSuccessful) {
          selectAll?.onDone();
        }
      }
    },
    [unassignTags, selectedBoxes, refetch, selectAll],
  );

  // Assign to Shipment
  const {
    assignBoxesToShipment,
    unassignBoxesFromShipments,
    isLoading: isAssignBoxesToShipmentLoading,
  } = useAssignBoxesToShipment();

  const onAssignBoxesToShipment = useCallback(
    (shipmentId: string) => {
      if (selectedBoxes.length === 0) {
        createToast({
          type: "warning",
          message: i18next.t(
            "pleaseSelectABoxToAssignToShipment",
            "Please select a box to assign to shipment",
          ),
        });
      }
      assignBoxesToShipment(
        shipmentId,
        selectAll ? [] : selectedBoxes.map(toBoxBasicFields),
        true,
        !!selectAll,
        selectAll?.filters,
      ).then(async (assignBoxesToShipmentResult) => {
        if (
          assignBoxesToShipmentResult.notInStockBoxes &&
          assignBoxesToShipmentResult.notInStockBoxes.length > 0
        ) {
          createToast({
            type: "info",
            message: i18next.t("cannotAssignCountBoxesToShipmentThatVal", {
              defaultValue_one: "Cannot assign a box to shipment that {{val}} not InStock.",
              defaultValue_other:
                "Cannot assign {{count}} boxes to shipment that {{val}} not InStock.",
              count: assignBoxesToShipmentResult.notInStockBoxes.length,
              val:
                assignBoxesToShipmentResult.notInStockBoxes.length === 1
                  ? i18next.t("is", "is")
                  : i18next.t("are", "are"),
            }),
          });
        }
        if (
          assignBoxesToShipmentResult.failedBoxes &&
          assignBoxesToShipmentResult.failedBoxes.length > 0
        ) {
          createToast({
            type: "error",
            message: i18next.t("couldNotAssignCountBoxesToShipmentTry", {
              defaultValue_one: "Could not assign a box to shipment. Try again?",
              defaultValue_other: "Could not assign {{count}} boxes to shipment. Try again?",
              count: assignBoxesToShipmentResult.failedBoxes.length,
            }),
          });
        }
        if (assignBoxesToShipmentResult.kind !== IAssignBoxToShipmentResultKind.BAD_USER_INPUT) {
          await refetch();
        }
        if (
          assignBoxesToShipmentResult.kind === IAssignBoxToShipmentResultKind.SUCCESS ||
          assignBoxesToShipmentResult.kind === IAssignBoxToShipmentResultKind.BOX_FAIL
        ) {
          selectAll?.onDone();
        }
      });
    },
    [createToast, assignBoxesToShipment, selectedBoxes, refetch, selectAll],
  );

  // Unassign from Shipment
  const onUnassignBoxesToShipment = useCallback(() => {
    if (selectedBoxes.length === 0) {
      createToast({
        type: "warning",
        message: i18next.t(
          "pleaseSelectABoxToUnassignFrom",
          "Please select a box to unassign from",
        ),
      });
    }
    unassignBoxesFromShipments(
      selectAll ? [] : selectedBoxes.map(toBoxBasicFields),
      true,
      selectAll?.filters,
    ).then(async ({ kind, notMarkedForShipmentBoxes, failedBoxes }) => {
      if (notMarkedForShipmentBoxes && notMarkedForShipmentBoxes.length > 0) {
        createToast({
          type: "info",
          message: i18next.t("cannotRemoveCountBoxesThatValNotAssigned", {
            defaultValue_one: "Cannot remove a box that {{val}} not assigned to any shipment.",
            defaultValue_other:
              "Cannot remove {{count}} boxes that {{val}} not assigned to any shipment.",
            count: notMarkedForShipmentBoxes.length,
            val:
              notMarkedForShipmentBoxes.length === 1
                ? i18next.t("is", "is")
                : i18next.t("are", "are"),
          }),
        });
      }
      if (failedBoxes && failedBoxes.length > 0) {
        createToast({
          type: "error",
          message: i18next.t("couldNotRemoveCountBoxesFromShipmentTry", {
            defaultValue_one: "Could not remove a box from shipment. Try again?",
            defaultValue_other: "Could not remove {{count}} boxes from shipment. Try again?",
            count: failedBoxes.length,
          }),
        });
      }
      if (kind !== IAssignBoxToShipmentResultKind.BAD_USER_INPUT) {
        await refetch();
      }
      if (
        kind === IAssignBoxToShipmentResultKind.SUCCESS ||
        kind === IAssignBoxToShipmentResultKind.BOX_FAIL
      ) {
        selectAll?.onDone();
      }
    });
  }, [unassignBoxesFromShipments, selectedBoxes, createToast, refetch, selectAll]);

  const actionsAreLoading =
    moveBoxesAction.isLoading ||
    isDeleteBoxesLoading ||
    isAssignTagsLoading ||
    isUnassignTagsLoading ||
    isAssignBoxesToShipmentLoading;

  return {
    onBoxRowClick,
    onMoveBoxes,
    onDeleteBoxes,
    onAssignTags,
    onUnassignTags,
    onAssignBoxesToShipment,
    onUnassignBoxesToShipment,
    actionsAreLoading,
  };
}

export default useBoxesActions;
