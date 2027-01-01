import { ReactElement, useRef, useState } from "react";
import {
  Box,
  Button,
  HStack,
  Popover,
  PopoverBody,
  PopoverContent,
  PopoverTrigger,
  useDisclosure,
  useOutsideClick,
  useMediaQuery,
} from "@chakra-ui/react";
import { Select } from "chakra-react-select";
import { CustomOption, IDropdownOption } from "@boxtribute/shared-components/form/SelectField";
import { colorIsBright } from "@boxtribute/shared-components/utils/helpers";
import { useTranslation } from "react-i18next";

interface IMultiSelectActionButtonProps {
  label: string;
  icon: ReactElement;
  testId: string;
  placeholder: string;
  options: IDropdownOption[];
  /** Called with the values of the chosen options. The confirm button is disabled until any is chosen. */
  onConfirm: (values: string[]) => void;
  isDisabled?: boolean;
  /** Options that are selected when the dropdown is opened */
  preselectedOptions?: IDropdownOption[];
  /** If set, the confirmed values are the preselected options that were deselected by the user */
  removesDeselected?: boolean;
}

/** A primary action that opens a dropdown with a multi-select field and a confirm button. On narrow
 * screens, only the icon is shown. */
function MultiSelectActionButton({
  label,
  icon,
  testId,
  placeholder,
  options,
  onConfirm,
  isDisabled = false,
  preselectedOptions = [],
  removesDeselected = false,
}: IMultiSelectActionButtonProps) {
  const { t } = useTranslation();
  const { isOpen, onOpen, onClose } = useDisclosure();
  const [isLargerThan768] = useMediaQuery("(min-width: 768px)");
  const [chosen, setChosen] = useState<IDropdownOption[]>([]);

  const handleClose = () => {
    onClose();
    setChosen([]);
  };

  // The popover content is only mounted while open, so the ref is empty otherwise
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  useOutsideClick({
    ref: containerRef,
    enabled: isOpen,
    handler: (event) => {
      if (!triggerRef.current?.contains(event.target as Node)) handleClose();
    },
  });

  const handleOpen = () => {
    setChosen(preselectedOptions);
    onOpen();
  };

  const handleConfirm = () => {
    onConfirm(
      removesDeselected
        ? preselectedOptions
            .filter((option) => !chosen.some((c) => c.value === option.value))
            .map((option) => option.value)
        : chosen.map((option) => option.value),
    );
    handleClose();
  };

  return (
    <Popover
      isOpen={isOpen && !isDisabled}
      onOpen={handleOpen}
      onClose={handleClose}
      isLazy
      closeOnBlur={false}
    >
      <PopoverTrigger>
        <Button
          ref={triggerRef}
          leftIcon={icon}
          iconSpacing={isLargerThan768 ? 2 : 0}
          isDisabled={isDisabled}
          aria-label={label}
          color="white"
          bg="blue.500"
          data-testid={testId}
        >
          {isLargerThan768 && label}
        </Button>
      </PopoverTrigger>
      <PopoverContent ref={containerRef} zIndex={3} width="sm">
        <PopoverBody>
          <HStack spacing={3} align="start" data-testid={`${testId}-container`}>
            <Box flex={1} minW={0}>
              <Select<IDropdownOption, true>
                placeholder={placeholder}
                isSearchable
                isMulti
                closeMenuOnSelect={false}
                hideSelectedOptions={false}
                tagVariant="outline"
                tagColorScheme="black"
                focusBorderColor="blue.500"
                components={{ Option: CustomOption }}
                chakraStyles={{
                  control: (provided) => ({ ...provided, border: "2px", borderRadius: "0" }),
                  option: (provided) => ({
                    ...provided,
                    color: "black",
                    background: "white",
                    _hover: { background: "gray.100" },
                    _active: { background: "gray.100" },
                  }),
                  multiValue: (provided, state) => ({
                    ...provided,
                    ...(state.data?.color
                      ? {
                          color: colorIsBright(state.data.color) ? "black" : "white",
                          background: state.data.color,
                        }
                      : {
                          color: "black",
                          background: "gray.100",
                        }),
                  }),
                }}
                options={options}
                value={chosen}
                onChange={(selected) => setChosen([...selected])}
              />
            </Box>
            <Box>
              <Button
                colorScheme="blue"
                borderRadius={4}
                isDisabled={
                  removesDeselected
                    ? preselectedOptions.every((option) =>
                        chosen.some((selected) => selected.value === option.value),
                      )
                    : chosen.length === 0
                }
                onClick={handleConfirm}
                data-testid={`${testId}-confirm`}
              >
                {t("confirm", "Confirm")}
              </Button>
            </Box>
          </HStack>
        </PopoverBody>
      </PopoverContent>
    </Popover>
  );
}

export default MultiSelectActionButton;
