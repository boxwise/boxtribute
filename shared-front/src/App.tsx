import { ReactNode, useMemo, useEffect, useCallback } from "react";
import type React from "react";
import { gql, useQuery } from "@apollo/client";
import { useSearchParams } from "react-router-dom";
import { Alert, AlertIcon, Flex, Heading, Select, Skeleton, VStack } from "@chakra-ui/react";

import BoxtributeLogo from "./BoxtributeLogo";
import StockOverviewRingFilterContainer from "@boxtribute/shared-components/statviz/components/visualizations/stock/StockOverviewRingFilterContainer";
import ErrorCard, {
  predefinedErrors,
} from "@boxtribute/shared-components/statviz/components/ErrorCard";
import {
  STOCK_URL_PARAMS,
  readStockFiltersFromUrl,
  type BoxesOrItemsCount,
  type ICategoryOption,
  type ILocationOption,
  type ITagOption,
} from "@boxtribute/shared-components/statviz/utils/dashboardFilters";
import { useTranslation } from "react-i18next";
import i18next from "@boxtribute/shared-components/utils/i18n";

export const RESOLVE_LINK = gql(`
  query resolveLink($code: String!) {
    resolveLink(code: $code) {
      ... on ResolvedLink {
        view
        urlParameters
        baseName
        organisationName
        data {
          ... on StockOverviewData {
            facts {
              productName
              categoryId
              gender
              boxesCount
              itemsCount
              sizeId
              tagIds
              boxState
              locationId
            }
            dimensions {
              category {
                id
                name
              }
              size {
                id
                name
              }
              tag {
                id
                name
                color
              }
              location {
                id
                name
              }
            }
          }
        }
      }
    }
  }
`);

function ErrorPage({ children }: { children: ReactNode }) {
  return (
    <>
      <Alert status="error" mb={4}>
        <AlertIcon />
        {children}
      </Alert>
      <BoxtributeLogo alignSelf="center" w={156} backgroundSize="contain" ml={4} />
    </>
  );
}

function matchErrorMessage(errorMsg: string) {
  switch (true) {
    case errorMsg.includes("$code"):
      return i18next.t(
        "theLinkMustContainACodeInTheUrl",
        "The link must contain a code in the URL.",
      );
    case errorMsg.includes("Expired"):
      return i18next.t("theLinkHasExpired", "The link has expired.");
    case errorMsg.includes("Unknown"):
      return i18next.t("unknownLink", "Unknown link.");
    default:
      return i18next.t(
        "anUnexpectedErrorHappenedErrorMsg",
        "An unexpected error happened: {{errorMsg}}",
        {
          errorMsg:
            errorMsg || i18next.t("pleaseTryAgainOrContactUs", "Please try again, or contact us."),
        },
      );
  }
}

function App() {
  const { t } = useTranslation();
  const searchParams = new URLSearchParams(window.location.search);
  const code = searchParams.get("code");
  const view = searchParams.get("view");

  const [routerSearchParams, setSearchParams] = useSearchParams();
  const boxesOrItems: BoxesOrItemsCount =
    routerSearchParams.get(STOCK_URL_PARAMS.boxesOrItems) === "ic" ? "itemsCount" : "boxesCount";

  const { data, loading, error } = useQuery(RESOLVE_LINK, {
    variables: { code: code ?? "" },
    // Don't send the request without a code since the server requires a non-null value
    skip: !code,
  });

  const allCategories = useMemo<ICategoryOption[]>(
    () =>
      (data?.resolveLink?.data?.[0]?.dimensions?.category ?? []).map((c) => ({
        id: Number(c.id),
        name: c.name ?? "",
      })),
    [data],
  );

  const allLocations = useMemo<ILocationOption[]>(
    () =>
      (data?.resolveLink?.data?.[0]?.dimensions?.location ?? []).map((l) => ({
        id: Number(l.id),
        name: l.name ?? "",
      })),
    [data],
  );

  const allTags = useMemo<ITagOption[]>(
    () =>
      (data?.resolveLink?.data?.[0]?.dimensions?.tag ?? []).map((t) => ({
        id: Number(t.id),
        name: t.name ?? "",
        color: t.color ?? "#999",
        value: String(t.id),
        label: t.name ?? "",
        urlId: String(t.id),
      })),
    [data],
  );

  const appliedFilters = useMemo(
    () => readStockFiltersFromUrl(routerSearchParams, [], allCategories, allLocations, allTags),
    [routerSearchParams, allCategories, allLocations, allTags],
  );

  const handleBoxesOrItemsChange = useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      const newParams = new URLSearchParams(routerSearchParams);
      newParams.set(STOCK_URL_PARAMS.boxesOrItems, e.target.value === "itemsCount" ? "ic" : "bc");
      setSearchParams(newParams);
    },
    [routerSearchParams, setSearchParams],
  );

  // Redirect to full URL with view param once link data has loaded
  useEffect(() => {
    if (data && !view && data?.resolveLink?.view) {
      const urlParams = data?.resolveLink?.urlParameters ?? "nofilters=true";
      window.location.search = `view=${data?.resolveLink?.view.toLowerCase()}&${urlParams}&code=${code}`;
    }
  }, [data, view, code]);

  if (!code) {
    return (
      <ErrorPage>
        {t("theLinkMustContainACodeInTheUrl", "The link must contain a code in the URL.")}
      </ErrorPage>
    );
  }

  if (error) {
    return <ErrorPage>{matchErrorMessage(error.message)}</ErrorPage>;
  }

  if (loading) {
    return (
      <>
        <BoxtributeLogo w={156} backgroundSize="contain" p={2} />
        <Skeleton data-testid="loading-skeleton" w={"100%"} h={"400px"} />
      </>
    );
  }

  if (data === undefined) {
    return (
      <ErrorPage>
        <ErrorCard error={predefinedErrors.noData} />
      </ErrorPage>
    );
  }

  if (["ExpiredLinkError", "UnknownLinkError"].includes(data?.resolveLink?.__typename)) {
    return <ErrorPage>{matchErrorMessage(data.resolveLink.__typename ?? "")}</ErrorPage>;
  }

  // Prepend Search Params with fetched link data params and reload the page while displaying a skeleton loader.
  if (!view) {
    return (
      <>
        <BoxtributeLogo w={156} backgroundSize="contain" p={2} />
        <Skeleton w={"100%"} h={"400px"} />
      </>
    );
  }

  return (
    <VStack align="stretch" maxW="800">
      <Flex gap={8} p={2} alignItems="center" flexDirection={["column", "row"]}>
        <BoxtributeLogo alignSelf="center" w={156} backgroundSize="contain" />
        <Heading size="md">
          {t("organizationOrganisationName", "ORGANIZATION: {{organisationName}}", {
            organisationName: data.resolveLink.organisationName.toUpperCase(),
          })}
        </Heading>
        <Heading size="md">
          {t("baseName", "BASE: {{baseName}}", {
            baseName: data.resolveLink.baseName.toUpperCase(),
          })}
        </Heading>
      </Flex>
      <Flex
        borderWidth="1"
        padding="15"
        marginBottom="15"
        shadow="md"
        justifyContent="left"
        background="white"
      >
        <Select
          size="md"
          value={boxesOrItems}
          onChange={handleBoxesOrItemsChange}
          aria-label={t("displayInventoryAs", "Display inventory as")}
          bg="white"
          width="120px"
        >
          <option value="boxesCount">{t("boxes", "Boxes")}</option>
          <option value="itemsCount">{t("items", "Items")}</option>
        </Select>
      </Flex>
      <StockOverviewRingFilterContainer
        stockOverview={data.resolveLink.data[0]}
        appliedFilters={appliedFilters}
        boxesOrItems={boxesOrItems}
      />
    </VStack>
  );
}

export default App;
