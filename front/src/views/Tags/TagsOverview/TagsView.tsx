import { Heading } from "@chakra-ui/react";
import { ErrorBoundary } from "@sentry/react";
import { AlertWithoutAction } from "components/Alerts";
import { TableSkeleton } from "components/Skeletons";
import { Suspense } from "react";
import { TagsContainer } from "./components/TagsContainer";
import { useTranslation } from "react-i18next";

export function TagsView() {
  const { t } = useTranslation();
  return (
    <>
      <Heading fontWeight="bold" mb={4} as="h2">
        {t("manageTags", "Manage Tags")}
      </Heading>
      <ErrorBoundary
        fallback={
          <AlertWithoutAction
            alertText={t(
              "couldNotFetchTagsDataPleaseTryReloading",
              "Could not fetch tags data! Please try reloading the page.",
            )}
          />
        }
      >
        <Suspense fallback={<TableSkeleton />}>
          <TagsContainer />
        </Suspense>
      </ErrorBoundary>
    </>
  );
}
