import { useCallback } from "react";
import { useApolloClient } from "@apollo/client";
import { GET_SCANNED_BOXES } from "queries/local-only";
import { IScannedBoxesData } from "types/graphql-local-only";
import { useNotification } from "./useNotification";
import { Box } from "queries/types";
import i18next from "@boxtribute/shared-components/utils/i18n";

export const useScannedBoxesActions = () => {
  const apolloClient = useApolloClient();
  const { createToast } = useNotification();

  const addBox = useCallback(
    (box: Partial<Box>) =>
      apolloClient.cache.updateQuery(
        {
          query: GET_SCANNED_BOXES,
        },
        // @ts-expect-error TODO: this is a client only query, fix type hint/inference.
        (data: IScannedBoxesData) => {
          const existingBoxRefs = data?.scannedBoxes;

          const alreadyExists = existingBoxRefs.some(
            (ref) => ref.labelIdentifier === box?.labelIdentifier,
          );

          if (alreadyExists) {
            createToast({
              message: i18next.t(
                "boxValIsAlreadyOnTheList",
                "Box {{val}} is already on the list.",
                { val: box?.labelIdentifier },
              ),
              type: "info",
            });

            return existingBoxRefs;
          }
          // execute rest only if Box is not in the scannedBoxes already
          createToast({
            message: i18next.t("boxValWasAddedToTheList", "Box {{val}} was added to the list.", {
              val: box?.labelIdentifier,
            }),
            type: "success",
          });

          return {
            scannedBoxes: [...existingBoxRefs, box],
          } as IScannedBoxesData;
        },
      ),
    [apolloClient.cache, createToast],
  );

  const flushAllBoxes = useCallback(() => {
    apolloClient.cache.updateQuery(
      {
        query: GET_SCANNED_BOXES,
      },
      () =>
        ({
          scannedBoxes: [],
        }) as IScannedBoxesData,
    );
  }, [apolloClient]);

  const undoLastBox = useCallback(() => {
    apolloClient.cache.updateQuery(
      {
        query: GET_SCANNED_BOXES,
      },
      (data: IScannedBoxesData) =>
        ({
          scannedBoxes: data.scannedBoxes.slice(0, -1),
        }) as IScannedBoxesData,
    );
  }, [apolloClient]);

  const removeNotInStockBoxes = useCallback(() => {
    apolloClient.cache.updateQuery(
      {
        query: GET_SCANNED_BOXES,
      },
      (data: IScannedBoxesData) =>
        ({
          scannedBoxes: data.scannedBoxes.filter((box) => box.state === "InStock"),
        }) as IScannedBoxesData,
    );
  }, [apolloClient]);

  const removeBoxesByLabelIdentifier = useCallback(
    (labelIdentifiers: string[]) => {
      apolloClient.cache.updateQuery(
        {
          query: GET_SCANNED_BOXES,
        },
        (data: IScannedBoxesData) =>
          ({
            scannedBoxes: data.scannedBoxes.filter(
              (box) => !labelIdentifiers.includes(box.labelIdentifier),
            ),
          }) as IScannedBoxesData,
      );
    },
    [apolloClient],
  );

  return {
    addBox,
    flushAllBoxes,
    undoLastBox,
    removeNotInStockBoxes,
    removeBoxesByLabelIdentifier,
  };
};
