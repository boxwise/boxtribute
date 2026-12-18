import { Button, Flex, Menu, MenuButton, MenuItem, MenuList } from "@chakra-ui/react";
import { ChevronDownIcon } from "@chakra-ui/icons";
import { useWalkthrough } from "./WalkthroughContext";
import { useVisiblePaths } from "./useVisiblePaths";
import MenuIcon from "components/HeaderMenu/MenuIcons";
import { useTranslation } from "react-i18next";

// In-tour fixed top-right controls (path switch + skip).
function WalkthroughNav() {
  const { t } = useTranslation();
  const { isWalkthroughActive, currentStep, closeWalkthrough, startPath } = useWalkthrough();
  const visiblePaths = useVisiblePaths();

  // Show when tour is active but not during modals (which have their own close button)
  if (!isWalkthroughActive || currentStep !== "tour") return null;

  return (
    <Flex position="fixed" top={4} right={4} zIndex={10001} gap={2} align="center">
      {visiblePaths.length > 1 && (
        <Menu>
          <MenuButton
            as={Button}
            size="sm"
            variant="outline"
            bg="white"
            rightIcon={<ChevronDownIcon />}
            _hover={{ bg: "gray.50" }}
            _active={{ bg: "gray.100" }}
          >
            {t("paths", "Paths")}
          </MenuButton>
          <MenuList minW="240px">
            {visiblePaths.map((p) => (
              <MenuItem
                key={p.id}
                onClick={() => startPath(p.id)}
                py={3}
                gap={2}
                _hover={{ bg: "gray.100", color: "inherit" }}
                _focus={{ bg: "gray.100", color: "inherit" }}
              >
                <MenuIcon icon={p.icon} />
                {p.id.slice(-1)}. {p.title}
              </MenuItem>
            ))}
          </MenuList>
        </Menu>
      )}
      <Button
        id="desktop-walkthrough-skip"
        bg="black"
        color="white"
        size="sm"
        _hover={{ bg: "gray.800" }}
        onClick={closeWalkthrough}
      >
        {t("skipWalkthrough", "Skip walkthrough")}
      </Button>
    </Flex>
  );
}

export default WalkthroughNav;
