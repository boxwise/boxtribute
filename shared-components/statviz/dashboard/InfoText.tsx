import { useQuery } from "@apollo/client";
import { Box, Flex, Spinner, Text } from "@chakra-ui/react";
import ErrorCard, { predefinedErrors } from "../components/ErrorCard";
import { DASHBOARD_INFO_QUERY } from "../queries/queries";
import { useTranslation } from "react-i18next";

function HighlightedNumber({ value }: { value: number }) {
  return (
    <Text as="span" fontWeight="bold" color="brandRed.300">
      {value.toLocaleString()}
    </Text>
  );
}

function HighlightedText({ value }: { value: string }) {
  return (
    <Text as="span" fontWeight="bold" color="brandRed.300">
      {value}
    </Text>
  );
}

export default function InfoText() {
  const { t } = useTranslation();
  const { data, loading, error } = useQuery(DASHBOARD_INFO_QUERY);
  if (error) {
    return <ErrorCard error={error.message} />;
  }
  if (loading) {
    return <Spinner size="md" />;
  }
  if (data === undefined) {
    return <ErrorCard error={predefinedErrors.noData} />;
  }

  const bases = data?.bases ?? [];
  if (bases.length === 0) {
    return null;
  }

  const totalLocations = bases.reduce((sum, b) => sum + b.locations.length, 0);
  const totalItems = bases.reduce((sum, b) => sum + b.instockItemsCount, 0);
  const totalBoxes = bases.reduce((sum, b) => sum + b.instockBoxesCount, 0);

  // Single-base display
  if (bases.length === 1) {
    const base = bases[0];
    return (
      <Text color="gray.500" fontSize="lg" fontWeight="bold" marginBottom="15px">
        {t("yourCurrentStockIn", "Your current stock in")} <HighlightedText value={base.name} />{" "}
        {t("baseIsPlacedIn", "base is placed in")} <HighlightedNumber value={totalLocations} />{" "}
        {t("locationCount", {
          defaultValue_one: "location",
          defaultValue_other: "locations",
          count: totalLocations,
        })}{" "}
        {t("andIncludes", ", and includes")} <HighlightedNumber value={totalItems} />{" "}
        {t("itemCount", {
          defaultValue_one: "item",
          defaultValue_other: "items",
          count: totalItems,
        })}{" "}
        {t("in", "in")} <HighlightedNumber value={totalBoxes} />{" "}
        {t("boxes2", { defaultValue_one: "box.", defaultValue_other: "boxes.", count: totalBoxes })}
      </Text>
    );
  }

  // Multi-base display
  return (
    <Box marginBottom="15px">
      <Text color="gray.500" fontSize="lg" fontWeight="bold" marginBottom="10px">
        {t("yourCurrentStockIsSplitBetween", "Your current stock is split between")}{" "}
        <HighlightedNumber value={bases.length} /> {t("basesPlacedIn", "bases, placed in")}{" "}
        <HighlightedNumber value={totalLocations} />{" "}
        {t("locationCount", {
          defaultValue_one: "location",
          defaultValue_other: "locations",
          count: totalLocations,
        })}
        {t("andIncludes", ", and includes")} <HighlightedNumber value={totalItems} /> in-stock{" "}
        {t("itemCount", {
          defaultValue_one: "item",
          defaultValue_other: "items",
          count: totalItems,
        })}{" "}
        {t("in", "in")} <HighlightedNumber value={totalBoxes} />{" "}
        {t("boxes2", { defaultValue_one: "box.", defaultValue_other: "boxes.", count: totalBoxes })}
      </Text>
      <Flex gap={3} flexWrap="wrap">
        {bases.map((base) => (
          <Box key={base.id} borderRadius={5} bg="gray.100" padding="10px 16px" minW="160px">
            <Text fontSize="sm" color="black">
              {base.name}
            </Text>
            <Text fontWeight="bold">
              <Text as="span" fontSize="3xl">
                {base.instockBoxesCount.toLocaleString()}
              </Text>{" "}
              {t("boxCount", {
                defaultValue_one: "box",
                defaultValue_other: "boxes",
                count: base.instockBoxesCount,
              })}{" "}
              {">"}{" "}
              <Text as="span" fontSize="3xl">
                {base.instockItemsCount.toLocaleString()}
              </Text>{" "}
              {t("itemCount", {
                defaultValue_one: "item",
                defaultValue_other: "items",
                count: base.instockItemsCount,
              })}
            </Text>
          </Box>
        ))}
      </Flex>
    </Box>
  );
}
