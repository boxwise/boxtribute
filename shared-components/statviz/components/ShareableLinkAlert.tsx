import React from "react";
import { Alert, AlertIcon, Box } from "@chakra-ui/react";
import { useTranslation, Trans } from "react-i18next";

interface ShareableLinkAlertProps {
  alertType?: "info" | "warning";
  expirationDate?: string;
}

export const ShareableLinkAlert: React.FC<ShareableLinkAlertProps> = ({
  alertType,
  expirationDate,
}) => {
  const { t } = useTranslation();
  if (!alertType) return <Box></Box>;

  const expirationText = expirationDate
    ? t("linkWillExpireOnExpirationDate", "Link will expire on {{expirationDate}}.", {
        expirationDate,
      })
    : "";

  return (
    <Alert status={alertType} maxWidth={["300px", "500px", "max-content"]}>
      <AlertIcon />
      {alertType === "info" ? (
        <p>
          <strong>{t("shareableLinkCreated", "Shareable Link Created")}</strong>
          <br />
          {expirationText}
        </p>
      ) : (
        <p>
          <Trans i18nKey="warningyourCurrentViewUsesDifferentUnits">
            <strong>Warning</strong>
            <br />
            Your current view uses different units and/or filters from those used in your public
            link.
            <br />
            Click <strong>Create Link</strong> to generate a new link with the changes.
          </Trans>
        </p>
      )}
    </Alert>
  );
};
