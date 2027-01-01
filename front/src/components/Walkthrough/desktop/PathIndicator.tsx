import { Box, Link, Text } from "@chakra-ui/react";
import { useAtomValue } from "jotai";
import { selectedBaseIdAtom } from "stores/globalPreferenceStore";
import { useWalkthrough } from "./WalkthroughContext";
import { PATHS } from "./TourOverlay";
import { useTranslation } from "react-i18next";
import i18next from "@boxtribute/shared-components/utils/i18n";

const PATH_LABELS: Record<string, string> = {
  get path1() {
    return i18next.t("path1StockManagement", "Path 1 – Stock management");
  },
  get path2() {
    return i18next.t(
      "path2BeneficiaryDistributionManagement",
      "Path 2 – Beneficiary & distribution management",
    );
  },
  get path3() {
    return i18next.t("path3CoordinatorOverview", "Path 3 – Coordinator overview");
  },
};

// In-tour fixed top-left path indicator + guidance link.
function PathIndicator() {
  const { t } = useTranslation();
  const { isWalkthroughActive, currentStep, activePath } = useWalkthrough();
  const baseId = useAtomValue(selectedBaseIdAtom);

  if (!isWalkthroughActive || currentStep !== "tour" || !activePath) return null;

  const dest = `/bases/${baseId}/guides/${PATHS[activePath].guidanceUrl}`;

  return (
    <Box
      position="fixed"
      top={4}
      left={4}
      zIndex={10001}
      bg="white"
      borderWidth={1}
      borderRadius="md"
      px={3}
      py={1}
      boxShadow="md"
    >
      <Text fontSize="md" fontWeight="semibold">
        {PATH_LABELS[activePath] ?? activePath}
      </Text>
      {PATHS[activePath].guidanceUrl && (
        <Link href={dest} fontSize="xs" color="blue.500">
          {t("getMoreGuidanceOnThisTopicRsaquo", "Get more guidance on this topic &rsaquo;")}
        </Link>
      )}
    </Box>
  );
}

export default PathIndicator;
