import { ReactNode } from "react";
import {
  Button,
  Drawer,
  DrawerBody,
  DrawerCloseButton,
  DrawerContent,
  DrawerHeader,
  DrawerOverlay,
  IconButton,
  useBreakpointValue,
  useMediaQuery,
} from "@chakra-ui/react";
import { MdFilterList } from "react-icons/md";
import { useTranslation } from "react-i18next";
import i18next from "../utils/i18n";

interface FilterPanelProps {
  label?: string;
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
  children: ReactNode;
}

export function FilterPanel({
  label = i18next.t("filters", "Filters"),
  isOpen,
  onOpen,
  onClose,
  children,
}: FilterPanelProps) {
  const { t } = useTranslation();
  const placement = useBreakpointValue({ base: "left" as const, md: "right" as const }) ?? "right";
  const size = useBreakpointValue({ base: undefined, md: "md" });
  const maxW = useBreakpointValue({ base: "90vw", md: undefined });
  const [isLargerThan768] = useMediaQuery("(min-width: 768px)");

  return (
    <>
      {isLargerThan768 ? (
        <Button
          leftIcon={<MdFilterList color="white" size={25} />}
          aria-label={t("openLabel", "Open {{label}}", { label })}
          color="white"
          size="md"
          bg="blue.500"
          _hover={{ bg: "gray.500" }}
          data-testid={`${label.replaceAll(" ", "").toLowerCase()}-drawer-button`}
          onClick={onOpen}
        >
          {t("filters", "Filters")}
        </Button>
      ) : (
        <IconButton
          icon={<MdFilterList color="white" size={25} />}
          aria-label={t("openLabel", "Open {{label}}", { label })}
          size="md"
          bg="blue.500"
          _hover={{ bg: "gray.500" }}
          data-testid={`${label.replaceAll(" ", "").toLowerCase()}-drawer-button`}
          onClick={onOpen}
        />
      )}
      <Drawer isOpen={isOpen} onClose={onClose} placement={placement} size={size}>
        <DrawerOverlay />
        <DrawerContent maxW={maxW}>
          <DrawerHeader>{label}</DrawerHeader>
          <DrawerCloseButton />
          <DrawerBody>{children}</DrawerBody>
        </DrawerContent>
      </Drawer>
    </>
  );
}
