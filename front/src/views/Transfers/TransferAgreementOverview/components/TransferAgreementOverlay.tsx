import { CheckIcon, RepeatIcon, SmallCloseIcon } from "@chakra-ui/icons";
import { VStack, Text, chakra } from "@chakra-ui/react";
import { useNavigate } from "react-router-dom";
import { AreYouSureDialog } from "components/AreYouSure";
import { CanAcceptTransferAgreementState } from "./TableCells";
import { useTranslation, Trans } from "react-i18next";

interface ITransferAgreementsOverlayPropsProps {
  isLoading: boolean;
  isOpen: boolean;
  transferAgreementOverlayData: any;
  onClose: () => void;
  onAccept: (id: string) => void;
  onReject: (id: string) => void;
  onCancel: (id: string) => void;
}

function TransferAgreementsOverlay({
  isLoading,
  isOpen,
  transferAgreementOverlayData: data,
  onClose,
  onAccept,
  onReject,
  onCancel,
}: ITransferAgreementsOverlayPropsProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  let title = "";
  let body;
  let leftButtonText = "Nevermind";
  let leftButtonProps = {};
  let onLeftButtonClick = () => onClose();
  let rightButtonText = "Nevermind";
  let rightButtonProps = {};
  let onRightButtonClick = () => onClose();
  if (data.state === CanAcceptTransferAgreementState.CanAccept) {
    title = t("transferAgreementRequestOpen", "Transfer Agreement Request Open");
    body = (
      <VStack align="start" spacing={8}>
        <chakra.span>
          <Text as="b">{data.partnerOrg}</Text>{" "}
          <Trans i18nKey="hasATransferRequestOpenWithYouWithThe">
            has a transfer request <Text as="b">OPEN</Text> with you with the following details:
          </Trans>
        </chakra.span>
        <chakra.span>
          {t("createdBy2", "Created By:")} <Text as="b">{data.requestedBy}</Text> {t("on2", "on")}{" "}
          <Text as="b">{data.requestedOn}</Text>
          <br />
          {t("involvedBasesPartnerBases", "Involved base(s): {{partnerBases}}", {
            partnerBases: data.partnerBases.join(", "),
          })}
        </chakra.span>
      </VStack>
    );
    leftButtonText = "Reject";
    leftButtonProps = {
      colorScheme: "red",
      leftIcon: <SmallCloseIcon />,
    };
    onLeftButtonClick = () => onReject(data.id);
    rightButtonText = "Accept";
    rightButtonProps = {
      colorScheme: "green",
      leftIcon: <CheckIcon />,
    };
    onRightButtonClick = () => onAccept(data.id);
  } else if (data.state === "Accepted") {
    title = t("terminateTransferAgreement", "Terminate Transfer Agreement");
    body = (
      <VStack align="start" spacing={8}>
        <chakra.span>
          <Trans i18nKey="yourTransferAgreementWithPartnerOrg">
            Your transfer agreement with {{ partnerOrg: data.partnerOrg }} (involved base(s):{" "}
            {{ partnerBases: data.partnerBases.join(", ") }}) is currently{" "}
            <Text as="b">ACCEPTED</Text>.
          </Trans>
        </chakra.span>
        <chakra.span>
          <Trans i18nKey="doYouWantToTerminateYourTransfer">
            Do you want to <Text as="b">TERMINATE</Text> your transfer agreement with them?
          </Trans>
        </chakra.span>
        <chakra.span>
          <Trans i18nKey="noteThisWillNotAffectIntransitShipments">
            <Text as="b">Note:</Text> This will <Text as="b">not</Text> affect in-transit shipments.
          </Trans>
        </chakra.span>
      </VStack>
    );
    rightButtonText = "Terminate";
    rightButtonProps = {
      colorScheme: "red",
      leftIcon: <SmallCloseIcon />,
    };
    onRightButtonClick = () => onCancel(data.id);
  } else if (data.state === "Rejected") {
    title = t("retryTransferAgreementRequest", "Retry Transfer Agreement Request");
    body = (
      <VStack align="start" spacing={8}>
        <chakra.span>
          <Trans i18nKey="yourTransferAgreementWithPartnerOrg2">
            Your transfer agreement with {{ partnerOrg: data.partnerOrg }} (involved base(s):{" "}
            {{ partnerBases: data.partnerBases.join(", ") }}) is currently{" "}
            <Text as="b">DECLINED</Text>.
          </Trans>
        </chakra.span>
        <chakra.span>
          <Trans i18nKey="doYouWantToRetryYourTransferAgreement">
            Do you want to <Text as="b">RETRY</Text> your transfer agreement request with them?
          </Trans>
        </chakra.span>
      </VStack>
    );
    rightButtonText = "Retry";
    rightButtonProps = {
      colorScheme: "green",
      leftIcon: <RepeatIcon />,
    };
    onRightButtonClick = () => navigate("create");
  } else if (data.state === "Expired" || data.state === "Canceled") {
    title = t("renewTransferAgreement", "Renew Transfer Agreement");
    body = (
      <VStack align="start" spacing={8}>
        <chakra.span>
          <Trans i18nKey="yourTransferAgreementWithPartnerOrg3">
            Your transfer agreement with {{ partnerOrg: data.partnerOrg }} (involved base(s):{" "}
            {{ partnerBases: data.partnerBases.join(", ") }}) is currently <Text as="b">ENDED</Text>
            .
          </Trans>
        </chakra.span>
        <chakra.span>
          <Trans i18nKey="doYouWantToRenewYourTransferAgreement">
            Do you want to <Text as="b">RENEW</Text> your transfer agreement with them?
          </Trans>
        </chakra.span>
        <chakra.span>
          <Trans i18nKey="noteThisWillNotAffectIntransitShipments">
            <Text as="b">Note:</Text> This will <Text as="b">not</Text> affect in-transit shipments.
          </Trans>
        </chakra.span>
      </VStack>
    );
    rightButtonText = "Renew";
    rightButtonProps = {
      colorScheme: "green",
      leftIcon: <RepeatIcon />,
    };
    onRightButtonClick = () => navigate("create");
  }

  return (
    <AreYouSureDialog
      title={title}
      body={body}
      leftButtonText={leftButtonText}
      leftButtonProps={leftButtonProps}
      rightButtonText={rightButtonText}
      rightButtonProps={rightButtonProps}
      isLoading={isLoading}
      isOpen={isOpen}
      onClose={onClose}
      onLeftButtonClick={onLeftButtonClick}
      onRightButtonClick={onRightButtonClick}
    />
  );
}

export default TransferAgreementsOverlay;
