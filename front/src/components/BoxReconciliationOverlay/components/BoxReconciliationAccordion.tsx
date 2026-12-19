import {
  Accordion,
  AccordionButton,
  AccordionItem,
  AccordionPanel,
  Alert,
  AlertIcon,
  Box,
  Spacer,
  Text,
} from "@chakra-ui/react";
import { useState } from "react";
import { BsFillCheckCircleFill } from "react-icons/bs";
import { RiQuestionFill } from "react-icons/ri";
import { ILocationData, IProductWithSizeRangeData } from "./BoxReconciliationView";
import { MatchProductsFormData, MatchProductsForm } from "./MatchProductsForm";
import { IReceiveLocationFormData, ReceiveLocationForm } from "./ReceiveLocationForm";
import { useAtomValue, useSetAtom } from "jotai";
import {
  reconciliationMatchProductAtom,
  reconciliationReceiveLocationAtom,
} from "stores/globalCacheStore";
import { ShipmentDetailWithAutomatchProduct } from "queries/types";
import { useTranslation } from "react-i18next";

interface IBoxReconcilationAccordionProps {
  shipmentDetail: ShipmentDetailWithAutomatchProduct;
  productAndSizesData: IProductWithSizeRangeData[];
  allLocations: ILocationData[];
  loading: boolean;
  onBoxUndelivered: (labelIdentifier: string) => void;
  onBoxDelivered: (
    labelIdentifier: string,
    locationId: number,
    productId: number,
    sizeId: number,
    numberOfItems: number,
  ) => void;
}

export interface IProductFormData {
  productId: string | undefined;
  sizeId: string | undefined;
  numberOfItems: number | undefined;
}

export interface ILocationFormData {
  locationId: string | undefined;
}

export function BoxReconcilationAccordion({
  shipmentDetail,
  productAndSizesData,
  allLocations,
  loading,
  onBoxUndelivered,
  onBoxDelivered,
}: IBoxReconcilationAccordionProps) {
  const { t } = useTranslation();
  const reconciliationMatchProductCache = useAtomValue(reconciliationMatchProductAtom);
  const setReconciliationMatchProductCache = useSetAtom(reconciliationMatchProductAtom);
  const setReconciliationReceiveLocationCache = useSetAtom(reconciliationReceiveLocationAtom);

  // source side
  const sourceProductId = shipmentDetail.sourceProduct?.id;
  const sourceSizeId = shipmentDetail.sourceSize?.id;
  const isSourceProductInCache =
    sourceProductId && !!reconciliationMatchProductCache[sourceProductId];

  // target side
  const isTargetProductAutoMatched = !!shipmentDetail?.autoMatchingTargetProduct;
  const targetProductName = isSourceProductInCache
    ? reconciliationMatchProductCache[sourceProductId].productId.label
    : isTargetProductAutoMatched && shipmentDetail?.autoMatchingTargetProduct
      ? shipmentDetail.autoMatchingTargetProduct.name
      : undefined;
  const targetProductId = isSourceProductInCache
    ? reconciliationMatchProductCache[sourceProductId].productId.value
    : isTargetProductAutoMatched && shipmentDetail?.autoMatchingTargetProduct
      ? shipmentDetail.autoMatchingTargetProduct.id
      : undefined;
  const isSourceSizeInRangeOfTargetProduct = productAndSizesData
    .filter((product) => product.id === targetProductId)
    .every((product) => {
      const possibleSizeIds = product.sizeRange.sizes.map((size) => size.id);
      return sourceSizeId && possibleSizeIds.includes(sourceSizeId);
    });
  const targetSizeName = isSourceProductInCache
    ? reconciliationMatchProductCache[sourceProductId].sizeId.label
    : isTargetProductAutoMatched && isSourceSizeInRangeOfTargetProduct && shipmentDetail?.sourceSize
      ? shipmentDetail.sourceSize.label
      : undefined;
  const targetSizeId = isSourceProductInCache
    ? reconciliationMatchProductCache[sourceProductId].sizeId.value
    : isTargetProductAutoMatched && isSourceSizeInRangeOfTargetProduct && shipmentDetail?.sourceSize
      ? shipmentDetail.sourceSize.id
      : undefined;

  // form states
  const [productFormData, setProductFormData] = useState<IProductFormData>({
    productId: targetProductId,
    sizeId: targetSizeId,
    numberOfItems: shipmentDetail?.sourceQuantity ?? undefined,
  });
  const [productManuallyMatched, setProductManuallyMatched] = useState(false);
  const [locationSpecified, setLocationSpecified] = useState(false);

  // accordion states
  const isProductAccordionInitiallyNotOpen =
    !isSourceProductInCache && isTargetProductAutoMatched && isSourceSizeInRangeOfTargetProduct;
  const [accordionIndex, setAccordionIndex] = useState(isProductAccordionInitiallyNotOpen ? 1 : 0);
  const successfullyMatched = productManuallyMatched || isProductAccordionInitiallyNotOpen;

  return (
    <Accordion allowToggle index={accordionIndex}>
      <AccordionItem>
        <AccordionButton
          p={4}
          borderBottomWidth={1}
          onClick={() => setAccordionIndex(0)}
          position="relative"
        >
          <Box
            flex="1"
            textAlign="left"
            fontWeight="bold"
            color={successfullyMatched ? "#659A7E" : "#000"}
          >
            <h2>
              1.{" "}
              {productManuallyMatched
                ? t("productsDelivered", "PRODUCTS DELIVERED")
                : !isSourceProductInCache && isTargetProductAutoMatched
                  ? t("productAutomatchedValX", "PRODUCT AUTO-MATCHED ({{val}}x)", {
                      val: shipmentDetail?.sourceQuantity,
                    })
                  : t("matchProducts", "MATCH PRODUCTS")}
            </h2>
          </Box>
          <Box>
            {successfullyMatched ? (
              <BsFillCheckCircleFill color="#659A7E" size={18} />
            ) : (
              <RiQuestionFill size={20} />
            )}
          </Box>
          {isProductAccordionInitiallyNotOpen &&
            accordionIndex !== 0 &&
            !productManuallyMatched && (
              <Text as="i" fontSize="xs" position="absolute" bottom={0.5} left={8}>
                {t("clickHereToViewAutomatchedItems", "Click here to view auto-matched items")}
              </Text>
            )}
        </AccordionButton>
        <AccordionPanel p={6} position="relative">
          {!isSourceProductInCache && isTargetProductAutoMatched && !productManuallyMatched && (
            <>
              <Alert status="info" left={0} top={0} position="absolute">
                <AlertIcon />
                <Text as="i" fontSize="sm" lineHeight={8}>
                  {t(
                    "itemsWerePrematchedUsingYourEnabled",
                    "Items were pre-matched using your enabled ASSORT products. To modify, change the values below.",
                  )}
                </Text>
              </Alert>
              <Spacer height="88px" />
            </>
          )}
          <MatchProductsForm
            defaultValues={
              shipmentDetail?.sourceQuantity
                ? {
                    productId: targetProductName
                      ? { value: targetProductId, label: targetProductName }
                      : undefined,
                    sizeId: targetSizeName
                      ? { value: targetSizeId, label: targetSizeName }
                      : undefined,
                    numberOfItems: shipmentDetail?.sourceQuantity,
                  }
                : undefined
            }
            loading={loading}
            shipmentDetail={shipmentDetail}
            productAndSizesData={productAndSizesData}
            onBoxUndelivered={onBoxUndelivered}
            onSubmitMatchProductsForm={(matchedProductsFormData: MatchProductsFormData) => {
              if (matchedProductsFormData.productId && matchedProductsFormData.sizeId) {
                setProductManuallyMatched(true);
                setAccordionIndex(1);

                if (shipmentDetail.sourceProduct?.id) {
                  setReconciliationMatchProductCache({
                    ...reconciliationMatchProductCache,
                    [shipmentDetail.sourceProduct.id]: matchedProductsFormData,
                  });
                }

                setProductFormData({
                  sizeId: matchedProductsFormData.sizeId.value,
                  productId: matchedProductsFormData.productId.value,
                  numberOfItems: matchedProductsFormData.numberOfItems,
                });
              }
            }}
          />
        </AccordionPanel>
      </AccordionItem>

      <AccordionItem>
        <h2>
          <AccordionButton
            color={!locationSpecified ? "#000" : "#659A7E"}
            p={4}
            borderBottomWidth={1}
            onClick={() => setAccordionIndex(1)}
          >
            <Box flex="1" textAlign="left" fontWeight="bold">
              {t("receiveLocation", "2. RECEIVE LOCATION")}
            </Box>
            {!locationSpecified && <RiQuestionFill size={20} />}
            {locationSpecified && <BsFillCheckCircleFill color="#659A7E" size={18} />}
          </AccordionButton>
        </h2>
        <AccordionPanel p={6}>
          <ReceiveLocationForm
            loading={loading}
            onLocationSpecified={setLocationSpecified}
            allLocations={allLocations}
            onSubmitReceiveLocationForm={(receiveLocationFormData: IReceiveLocationFormData) => {
              if (
                !productFormData.productId ||
                !productFormData.sizeId ||
                !productFormData.numberOfItems
              ) {
                setAccordionIndex(0);
              } else if (receiveLocationFormData.locationId.value === "") {
                setAccordionIndex(1);
              } else {
                setAccordionIndex(-1);
                setLocationSpecified(true);
                setReconciliationReceiveLocationCache(receiveLocationFormData);
                onBoxDelivered(
                  shipmentDetail.box.labelIdentifier,
                  parseInt(receiveLocationFormData.locationId.value, 10),
                  parseInt(productFormData.productId, 10),
                  parseInt(productFormData.sizeId, 10),
                  productFormData.numberOfItems,
                );
              }
            }}
          />
        </AccordionPanel>
      </AccordionItem>
    </Accordion>
  );
}
