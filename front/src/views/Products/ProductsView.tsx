import { Flex, Heading, Link } from "@chakra-ui/react";
import { Link as RouterLink } from "react-router-dom";
import ProductsContainer from "./components/ProductsContainer";
import { ErrorBoundary } from "@sentry/react";
import { AlertWithoutAction } from "components/Alerts";
import { TableSkeleton } from "components/Skeletons";
import { Suspense } from "react";
import { BiChevronRight } from "react-icons/bi";
import { useTranslation } from "react-i18next";

function Products() {
  const { t } = useTranslation();
  return (
    <>
      <Flex direction={{ base: "column", md: "row" }} alignItems={{ md: "center" }} mb={4}>
        <Heading fontWeight="bold" as="h2" flex={{ md: "1" }}>
          {t("manageProducts", "Manage Products")}
        </Heading>
        <Link
          as={RouterLink}
          to={"assort"}
          color="blue.500"
          fontWeight="semibold"
          alignSelf={{ base: "flex-end", md: "auto" }}
        >
          {t("checkAssortStandardProducts", "Check ASSORT Standard Products")}{" "}
          <BiChevronRight size="1.5em" style={{ display: "inline", verticalAlign: "middle" }} />
        </Link>
      </Flex>
      <ErrorBoundary
        fallback={
          <AlertWithoutAction
            alertText={t(
              "couldNotFetchProductsDataPleaseTry",
              "Could not fetch products data! Please try reloading the page.",
            )}
          />
        }
      >
        <Suspense fallback={<TableSkeleton />}>
          <ProductsContainer />
        </Suspense>
      </ErrorBoundary>
    </>
  );
}

export default Products;
