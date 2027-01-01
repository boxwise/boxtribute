import { IconButton } from "@chakra-ui/react";
import { AiOutlineQrcode } from "react-icons/ai";
import { useTranslation } from "react-i18next";

export function QrReaderButton({ onClick }: { onClick: () => void }) {
  const { t } = useTranslation();
  return (
    <IconButton
      h={20}
      w={20}
      fontSize="50px"
      colorScheme="gray"
      backgroundColor="transparent"
      aria-label={t("scanQrCode", "Scan QR Code")}
      icon={<AiOutlineQrcode />}
      onClick={onClick}
    />
  );
}
