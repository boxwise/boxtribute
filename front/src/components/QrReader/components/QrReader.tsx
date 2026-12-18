import { useCallback, useMemo, useState } from "react";
import { IDetectedBarcode, IScannerError } from "@yudiel/react-qr-scanner";
import {
  FormControl,
  FormErrorMessage,
  FormLabel,
  IconButton,
  Input,
  InputGroup,
  InputRightElement,
  Tab,
  TabList,
  TabPanel,
  TabPanels,
  Tabs,
} from "@chakra-ui/react";
import { SearchIcon } from "@chakra-ui/icons";
import { useHasPermission } from "hooks/hooks";
import { QrReaderScanner } from "./QrReaderScanner";
import QrReaderMultiBoxContainer from "./QrReaderMultiBoxContainer";
import * as Sentry from "@sentry/react";
import { useTranslation } from "react-i18next";

export interface IQrReaderProps {
  isMultiBox: boolean;
  findBoxByLabelIsLoading: boolean;
  onTabSwitch: (index: number) => void;
  onScan: (result: string, multiScan: boolean) => Promise<void>;
  onFindBoxByLabel: (label: string) => Promise<void>;
}

export function QrReader({
  isMultiBox,
  findBoxByLabelIsLoading,
  onTabSwitch,
  onScan,
  onFindBoxByLabel,
}: IQrReaderProps) {
  const { t } = useTranslation();
  const hasManageInventoryPermission = useHasPermission("manage_inventory");

  // Did the QrReaderScanner catch a QrCode? --> call onScan with text value
  const onResult = useCallback(
    async (
      multiScan: boolean,
      qrReaderResult: IDetectedBarcode[] | undefined | null,
      error?: IScannerError | undefined | null,
    ) => {
      if (error) {
        //register error with Sentry
        Sentry.captureException(error);
        console.error("QR Reader error:", error.kind);

        return;
      }
      if (qrReaderResult && qrReaderResult.length > 0) {
        await onScan(qrReaderResult[0].rawValue, multiScan);
      }
    },
    [onScan],
  );

  // Input Validation for Find Box By Label Field
  const [boxLabelInputValue, setBoxLabelInputValue] = useState("");
  const [boxLabelInputError, setBoxLabelInputError] = useState("");

  const onBoxLabelInputChange = useCallback(
    (value: string) => {
      if (!value) {
        // remove error for empty form field
        setBoxLabelInputError("");
      } else if (value.length < 6) {
        setBoxLabelInputError(t("pleaseEnterAtLeast6Digits", "Please enter at least 6 digits."));
      } else if (!/^\d+$/.test(value)) {
        setBoxLabelInputError(t("pleaseOnlyEnterDigits", "Please only enter digits."));
      } else {
        setBoxLabelInputError("");
      }
      setBoxLabelInputValue(value);
    },
    [setBoxLabelInputValue, setBoxLabelInputError, t],
  );

  const multiScan = useMemo(
    () => isMultiBox && hasManageInventoryPermission,
    [isMultiBox, hasManageInventoryPermission],
  );

  return (
    <>
      <QrReaderScanner
        key={`scanner-${multiScan}`}
        multiScan={multiScan}
        facingMode="environment"
        scanPeriod={1000}
        onResult={onResult}
      />
      <Tabs index={multiScan ? 1 : 0} onChange={onTabSwitch}>
        <TabList justifyContent="center">
          <Tab>{t("soloBox", "SOLO BOX")}</Tab>
          <Tab isDisabled={!hasManageInventoryPermission}>{t("multiBox", "MULTI BOX")}</Tab>
        </TabList>
        <TabPanels>
          <TabPanel>
            <FormControl isInvalid={!!boxLabelInputError}>
              <FormLabel>{t("findBox", "Find Box")}</FormLabel>
              <InputGroup borderRadius={0}>
                <Input
                  type="string"
                  onChange={(e) => onBoxLabelInputChange(e.currentTarget.value)}
                  isDisabled={findBoxByLabelIsLoading}
                  value={boxLabelInputValue}
                  placeholder="12345678"
                  borderRadius={0}
                />
                <InputRightElement>
                  <IconButton
                    aria-label={t("findBoxByLabel", "Find box By label")}
                    icon={<SearchIcon />}
                    isDisabled={!!boxLabelInputError || findBoxByLabelIsLoading}
                    isLoading={findBoxByLabelIsLoading}
                    onClick={async () => {
                      if (boxLabelInputValue) {
                        await onFindBoxByLabel(boxLabelInputValue);
                        setBoxLabelInputValue("");
                      } else {
                        setBoxLabelInputError(t("pleaseEnterALabelId", "Please enter a label id."));
                      }
                    }}
                  />
                </InputRightElement>
              </InputGroup>
              <FormErrorMessage>{boxLabelInputError}</FormErrorMessage>
            </FormControl>
          </TabPanel>
          <TabPanel px={0}>
            {hasManageInventoryPermission && <QrReaderMultiBoxContainer />}
          </TabPanel>
        </TabPanels>
      </Tabs>
    </>
  );
}
