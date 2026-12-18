import { Box, Button, Link, Text } from "@chakra-ui/react";
import { useAtomValue } from "jotai";
import { selectedBaseIdAtom } from "stores/globalPreferenceStore";
import { useMobileWalkthrough } from "./MobileWalkthroughContext";
import { useTranslation, Trans } from "react-i18next";

function FinalScreen() {
  const { t } = useTranslation();
  const { step, closeWalkthrough, replayTour, isCoordinator } = useMobileWalkthrough();
  const baseId = useAtomValue(selectedBaseIdAtom);

  if (step !== "done") return null;

  return (
    /* Semi-transparent backdrop */
    <Box
      position="fixed"
      inset={0}
      bg="blackAlpha.500"
      zIndex={9999}
      display="flex"
      alignItems="center"
      justifyContent="center"
      px={6}
    >
      {/* Green overlay card */}
      <Box bg="green.100" borderRadius="md" px={6} py={8} w="full" maxW="420px" textAlign="center">
        <Text fontWeight="bold" fontSize="xl" mb={4}>
          {t("youAreAllSet", "You are all set!")}
        </Text>

        <Text color="black" lineHeight="tall" mb={4}>
          <Trans i18nKey="youveSeenTheKeyPartsOfBoxtributeOnMobile">
            You&apos;ve seen the key parts of Boxtribute on mobile, and you can revisit this tour
            anytime from the <strong>Menu</strong>.
          </Trans>{" "}
          {isCoordinator && (
            <>
              <br />
              <Trans i18nKey="haveACoordinatorRoleManagingProducts">
                Have a <strong>Coordinator</strong> role? Managing products, locations, users, and
                full reports is much easier on <strong>Desktop</strong>, where tables and data have
                the space they need. Head there for the expanded experience!
              </Trans>
            </>
          )}
        </Text>

        <Text color="black" lineHeight="tall" mb={6}>
          <Link
            href={`/bases/${baseId}/guides`}
            fontWeight="bold"
            textDecoration="underline"
            _hover={{ textDecoration: "underline" }}
          >
            {t(
              "learnMoreAboutBoxtributeByAccessingThe",
              "Learn more about Boxtribute by accessing the Guide.",
            )}
          </Link>
        </Text>

        <Button
          id="mobile-walkthrough-close"
          bg="black"
          color="white"
          _hover={{ bg: "gray.800" }}
          w="full"
          mb={3}
          onClick={closeWalkthrough}
          data-testid="mobile-walkthrough-close"
        >
          {t("closeWalkthrough", "Close walkthrough")}
        </Button>

        <Button
          id="mobile-walkthrough-replay"
          variant="ghost"
          w="full"
          bg="white"
          onClick={replayTour}
          data-testid="mobile-walkthrough-replay"
        >
          {t("replay", "Replay")}
        </Button>
      </Box>
    </Box>
  );
}

export default FinalScreen;
