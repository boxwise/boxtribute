import { Box, Grid, HStack, Icon, Text, VStack } from "@chakra-ui/react";
import { ArrowForwardIcon } from "@chakra-ui/icons";
import { Link as RouterLink, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import i18next from "../../utils/i18n";

const FEATURED_GUIDES = [
  {
    slug: "roles-and-permissions",
    get title() {
      return i18next.t("setUpRolesTeamPermissions", "Set up roles & team permissions");
    },
  },
  {
    slug: "identify-most-vulnerable",
    get title() {
      return i18next.t(
        "identifyPrioritiseTheMostVulnerable",
        "Identify & prioritise the most vulnerable",
      );
    },
  },
  {
    slug: "organise-warehouse-space",
    get title() {
      return i18next.t("organiseYourWarehouseSpace", "Organise your warehouse space");
    },
  },
];

export default function GuideBanner() {
  const { t } = useTranslation();
  const { baseId } = useParams();
  const guidesPath = `/bases/${baseId}/guides`;

  return (
    <Box bg="brandBlue.300" borderRadius="lg" p={{ base: 5, md: 8 }} mb={6} color="white">
      <Grid templateColumns={{ base: "1fr", lg: "2fr 1fr" }} gap={8}>
        <VStack align="flex-start" spacing={4}>
          <HStack spacing={2}>
            <Box w={2} h={2} borderRadius="full" bg="brandYellow.200" />
            <Text
              fontSize="xs"
              fontWeight="bold"
              letterSpacing="wider"
              textTransform="uppercase"
              color="brandYellow.200"
            >
              {t("guide", "Guide")}
            </Text>
          </HStack>

          <Text fontSize={{ base: "xl", md: "2xl" }} fontWeight="bold" lineHeight="short">
            {t("newHereStartWithWhatMostTeamsAsk", "New here? Start with what most teams ask.")}
          </Text>

          <Text fontSize="sm" color="whiteAlpha.800">
            {t(
              "theGuideMapsYourOwnRequirementsToHow",
              "The Guide maps your own requirements to how Boxtribute already does them. Browse the most-asked capabilities.",
            )}
          </Text>
        </VStack>

        <Box bg="whiteAlpha.200" borderRadius="md" p={4}>
          <VStack align="flex-start" spacing={3}>
            {FEATURED_GUIDES.map((guide) => (
              <HStack
                id={`guide-banner-click-${guide.slug}`}
                key={guide.slug}
                as={RouterLink}
                to={`${guidesPath}/${guide.slug}`}
                spacing={3}
                _hover={{ textDecoration: "none" }}
                w="full"
              >
                <Text fontSize="sm" color="whiteAlpha.900" _hover={{ color: "white" }}>
                  {guide.title}
                </Text>
                <Icon
                  as={ArrowForwardIcon}
                  boxSize={3}
                  color="whiteAlpha.700"
                  ml="auto"
                  flexShrink={0}
                />
              </HStack>
            ))}

            <Text
              id="guide-banner-browse-full"
              as={RouterLink}
              to={guidesPath}
              fontSize="sm"
              color="brandYellow.200"
              fontWeight="semibold"
              _hover={{ textDecoration: "underline" }}
              pt={2}
            >
              {t("browseTheFullGuide", "Browse the full guide →")}
            </Text>
          </VStack>
        </Box>
      </Grid>
    </Box>
  );
}
