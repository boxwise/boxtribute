import { Box, Button, Flex, Text } from "@chakra-ui/react";
import { useAtomValue } from "jotai";
import BoxtributeLogo from "components/HeaderMenu/BoxtributeLogo";
import { organisationAtom } from "stores/globalPreferenceStore";
import { useMobileWalkthrough } from "./MobileWalkthroughContext";
import { useTranslation } from "react-i18next";

function WelcomeScreen() {
  const { t } = useTranslation();
  const { step, startTour, closeWalkthrough } = useMobileWalkthrough();
  const organisation = useAtomValue(organisationAtom);
  const orgName = organisation?.name ?? t("yourOrganisation", "your organisation");

  if (step !== "welcome") return null;

  return (
    <Box
      position="fixed"
      inset={0}
      bg="white"
      zIndex={9999}
      display="flex"
      flexDirection="column"
      alignItems="center"
      px={8}
      pt={16}
      pb={10}
    >
      {/* Logo */}
      <BoxtributeLogo maxH="5rem" mb={12} />

      {/* Title */}
      <Text fontSize="2xl" fontWeight="bold" textAlign="center" mb={4}>
        {t("welcomeToBoxtribute", "Welcome to Boxtribute!")}
      </Text>

      {/* Body */}
      <Text textAlign="center" color="gray.700" lineHeight="tall">
        {t(
          "youreNowPartOfOrgNameSWorkspaceLetsTakeA",
          "You're now part of {{orgName}}'s workspace. Let's take a quick tour so you know where everything is. It takes less than a minute!",
          { orgName },
        )}
      </Text>

      {/* Spacer */}
      <Flex flex={1} />

      {/* Actions */}
      <Button
        id="mobile-walkthrough-welcome-start"
        w="full"
        colorScheme="blue"
        size="lg"
        onClick={startTour}
        mb={4}
        data-testid="mobile-walkthrough-start"
      >
        {t("start", "Start")}
      </Button>
      <Button
        id="mobile-walkthrough-welcome-skip"
        w="full"
        variant="ghost"
        size="lg"
        bg="gray.200"
        onClick={closeWalkthrough}
        data-testid="mobile-walkthrough-skip-welcome"
      >
        {t("skipWalkthrough", "Skip walkthrough")}
      </Button>
    </Box>
  );
}

export default WelcomeScreen;
