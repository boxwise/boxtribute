import {
  Accordion,
  AccordionItem,
  AccordionButton,
  AccordionPanel,
  Box,
  Flex,
  useDisclosure,
  useMediaQuery,
} from "@chakra-ui/react";
import { NavLink } from "react-router-dom";

import { ACCOUNT_SETTINGS_URL } from "./consts";
import { useHandleLogout } from "hooks/hooks";
import BoxtributeLogo from "./BoxtributeLogo";
import { IHeaderMenuProps } from "./HeaderMenu";
import MenuIcon, { Icon } from "./MenuIcons";
import { expandedMenuIndex } from "./expandedMenuIndex";
import { nameToNavId } from "./navId";
import BaseSwitcher from "./BaseSwitcher";
import { useAtomValue } from "jotai";
import {
  availableBasesAtom,
  selectedBaseAtom,
  selectedBaseIdAtom,
} from "stores/globalPreferenceStore";
import { useWalkthrough } from "components/Walkthrough";
import { useTranslation } from "react-i18next";

function MenuDesktop({ menuItemsGroups }: IHeaderMenuProps) {
  const { t } = useTranslation();
  const { isOpen, onOpen, onClose } = useDisclosure();
  const { handleLogout } = useHandleLogout();
  const baseId = useAtomValue(selectedBaseIdAtom);
  const selectedBase = useAtomValue(selectedBaseAtom);
  const availableBases = useAtomValue(availableBasesAtom);
  const baseName = selectedBase?.name;
  const currentOrganisationHasMoreThanOneBaseAvailable =
    (availableBases.filter((base) => base.id !== baseId).length || 0) >= 1;
  const [allowMultipleAccordionsOpen] = useMediaQuery("(min-height: 1080px)");
  const { goToPathSelection } = useWalkthrough();

  return (
    <>
      <BaseSwitcher isOpen={isOpen} onClose={onClose} />
      <Flex
        id="desktop-nav"
        as="nav"
        flexDirection="column"
        minW={256}
        gap={4}
        pt={6}
        boxShadow="base"
        bg="white"
        pos="sticky"
        top="0"
      >
        <BoxtributeLogo alignSelf="center" w={156} backgroundSize="contain" />
        <Accordion
          allowToggle={!allowMultipleAccordionsOpen}
          allowMultiple={allowMultipleAccordionsOpen}
          defaultIndex={expandedMenuIndex()}
          overflowY="auto"
        >
          {menuItemsGroups.map((menu) => (
            <AccordionItem key={menu.text} id={nameToNavId(menu.text)}>
              <AccordionButton _expanded={{ bg: "#DC4F51", color: "white" }} gap={3}>
                <MenuIcon icon={menu.text as Icon} /> {menu.text}
              </AccordionButton>
              <AccordionPanel p={0}>
                {menu.links.map((subMenu) => (
                  <Box
                    key={subMenu.name}
                    id={nameToNavId(subMenu.name)}
                    bg="gray.100"
                    _hover={{ bg: "gray.200" }}
                    as={NavLink}
                    to={subMenu.link}
                    display="flex"
                    pb={2}
                    pt={2}
                    pl={8}
                  >
                    {subMenu.name}&nbsp;
                    {subMenu.beta && <sup style={{ marginTop: "0.5rem" }}>{t("beta", "beta")}</sup>}
                  </Box>
                ))}
              </AccordionPanel>
            </AccordionItem>
          ))}
        </Accordion>
        <Accordion marginTop={"auto"}>
          <strong style={{ marginLeft: "1rem", textTransform: "uppercase" }}>
            {t("settings", "Settings")}
          </strong>
          <AccordionItem>
            <AccordionButton
              gap={3}
              onClick={() => (currentOrganisationHasMoreThanOneBaseAvailable ? onOpen() : null)}
              style={{
                cursor: currentOrganisationHasMoreThanOneBaseAvailable ? "pointer" : "inherit",
              }}
            >
              <MenuIcon icon={"Base" as Icon} />{" "}
              {t("youAreInBaseName", "You are in: {{baseName}}", { baseName })}
            </AccordionButton>
          </AccordionItem>
          <AccordionItem>
            <AccordionButton gap={3} as={NavLink} to={ACCOUNT_SETTINGS_URL}>
              <MenuIcon icon="Account" /> {t("account", "Account")}
            </AccordionButton>
          </AccordionItem>
          <AccordionItem id="desktop-walkthrough-open">
            <AccordionButton gap={3} color="red.500" onClick={goToPathSelection}>
              <MenuIcon icon="Open walkthrough" /> {t("openWalkthrough", "Open walkthrough")}
            </AccordionButton>
          </AccordionItem>
          <AccordionItem>
            <AccordionButton gap={3} onClick={handleLogout}>
              <MenuIcon icon="Logout" /> {t("logout", "Logout")}
            </AccordionButton>
          </AccordionItem>
        </Accordion>
      </Flex>
    </>
  );
}

export default MenuDesktop;
