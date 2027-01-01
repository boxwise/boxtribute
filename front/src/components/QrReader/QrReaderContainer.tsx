import { useCallback, useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAtomValue } from "jotai";
import { useErrorHandling } from "hooks/useErrorHandling";
import {
  ILabelIdentifierResolvedValue,
  ILabelIdentifierResolverResultKind,
  useLabelIdentifierResolver,
} from "hooks/useLabelIdentifierResolver";
import { IQrResolverResultKind, useQrResolver } from "hooks/useQrResolver";
import { useScannedBoxesActions } from "hooks/useScannedBoxesActions";
import { useReactiveVar } from "@apollo/client";
import { qrReaderOverlayVar } from "queries/cache";
import { AlertWithoutAction } from "components/Alerts";
import { QrReader } from "./components/QrReader";
import { QrReaderSkeleton } from "components/Skeletons";
import { selectedBaseIdAtom } from "stores/globalPreferenceStore";
import { useTranslation } from "react-i18next";

interface IQrReaderContainerProps {
  onSuccess: () => void;
}

const CAMERA_NOT_PERMITED_TEXT =
  "Camera access was denied. Please unblock camera access in the address bar and reload the page.";
const CAMERA_NOT_PERMITED_TEXT_SAFARI_IOS =
  'Camera access was denied. Please allow camera access in the address bar by selecting AA > Website Settings > Camera > "Allow". Then, reload the page.';

function QrReaderContainer({ onSuccess }: IQrReaderContainerProps) {
  const { t } = useTranslation();
  const baseId = useAtomValue(selectedBaseIdAtom);
  const navigate = useNavigate();
  const { triggerError } = useErrorHandling();
  const { resolveQrCode } = useQrResolver();
  const { loading: findByBoxLabelIsLoading, checkLabelIdentifier } = useLabelIdentifierResolver();
  const { addBox: addBoxToScannedBoxes } = useScannedBoxesActions();
  const qrReaderOverlayState = useReactiveVar(qrReaderOverlayVar);
  const [isMultiBox, setIsMultiBox] = useState(qrReaderOverlayState.isMultiBox || false);
  const [isProcessingQrCode, setIsProcessingQrCode] = useState(false);
  const [isCameraNotPermited, setIsCameraNotPermited] = useState(false);
  const [cameraPermissionChecked, setCameraPermissionChecked] = useState(false);
  const [boxNotOwned, setBoxNotOwned] = useState("");

  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);

  const checkCameraPermission = useCallback(() => {
    navigator.mediaDevices
      .getUserMedia({
        audio: false,
        video: true,
      })
      .catch((error) => {
        if (error.name === "NotAllowedError") {
          setIsCameraNotPermited(true);
        }

        if (error.name === "NotFoundError") {
          triggerError({
            userMessage: t(
              "noCameraIsAvailableOnYourDevice",
              "No camera is available on your device.",
            ),
            message: t("getusermediaErrorName", "getUserMedia error: {{name}}", {
              name: error.name,
            }),
          });
        }
      })
      .finally(() => setCameraPermissionChecked(true));
  }, [triggerError, t]);

  // handle a scan depending on if the solo box or multi box tab is active
  const onScan = async (qrReaderResultText: string, multiScan: boolean) => {
    if (!isProcessingQrCode) {
      setIsProcessingQrCode(true);
      setBoxNotOwned("");
      const qrResolvedValue = await resolveQrCode(
        qrReaderResultText,
        multiScan ? "cache-first" : "network-only",
      );
      switch (qrResolvedValue.kind) {
        case IQrResolverResultKind.NOT_AUTHORIZED_FOR_BASE: {
          setBoxNotOwned(
            t(
              "thisBoxIsAtBaseValWhichBelongsTo",
              "This box is at base {{val}}, which belongs to organization {{val2}}.",
              { val: qrResolvedValue.box?.baseName, val2: qrResolvedValue.box?.organisationName },
            ),
          );
          setIsProcessingQrCode(false);
          break;
        }
        case IQrResolverResultKind.SUCCESS: {
          const boxLabelIdentifier = qrResolvedValue?.box?.labelIdentifier;
          if (!multiScan) {
            const boxBaseId = qrResolvedValue.box?.location?.base?.id;
            setIsProcessingQrCode(false);
            onSuccess();
            navigate(`/bases/${boxBaseId}/boxes/${boxLabelIdentifier}`);
          } else {
            // Only execute for Multi Box tab
            // add box reference to query for list of all scanned boxes

            if (qrResolvedValue.box) addBoxToScannedBoxes(qrResolvedValue.box);
          }
          setIsProcessingQrCode(false);
          break;
        }
        case IQrResolverResultKind.NOT_ASSIGNED_TO_BOX: {
          if (!multiScan) {
            onSuccess();
            navigate(`/bases/${baseId}/boxes/create/${qrResolvedValue?.qrHash}`);
          } else {
            triggerError({
              message: t("noBoxAssociatedToThisQrCode", "No box associated to this QR code!"),
            });
          }
          setIsProcessingQrCode(false);
          break;
        }
        default: {
          // the following cases should *still* arrive here:
          // FAIL,NOT_AUTHORIZED_FOR_BOX, NOT_AUTHORIZED_FOR_QR,NO_BOXTRIBUTE_QR
          setIsProcessingQrCode(false);
        }
      }
    }
  };

  // handle the search by label identifier in the solo box tab
  const onFindBoxByLabel = useCallback(
    async (labelIdentifier: string) => {
      const labelIdentifierResolvedValue: ILabelIdentifierResolvedValue =
        await checkLabelIdentifier(labelIdentifier);
      switch (labelIdentifierResolvedValue.kind) {
        case ILabelIdentifierResolverResultKind.SUCCESS: {
          const boxLabelIdentifier = labelIdentifierResolvedValue?.box?.labelIdentifier;
          const boxBaseId = labelIdentifierResolvedValue?.box?.location?.base?.id;
          onSuccess();
          navigate(`/bases/${boxBaseId}/boxes/${boxLabelIdentifier}`);
          break;
        }
        case ILabelIdentifierResolverResultKind.NOT_AUTHORIZED: {
          triggerError({
            message: t(
              "youDontHavePermissionToAccessThisBox",
              "You don't have permission to access this box!",
            ),
          });
          break;
        }
        case ILabelIdentifierResolverResultKind.NOT_FOUND: {
          triggerError({
            message: t(
              "aBoxWithThisLabelNumberDoesntExist",
              "A box with this label number doesn't exist!",
            ),
          });
          break;
        }
        case ILabelIdentifierResolverResultKind.FAIL: {
          triggerError({
            message: t(
              "theSearchForThisLabelFailedPleaseTry",
              "The search for this label failed. Please try again.",
            ),
            statusCode: labelIdentifierResolvedValue?.error.code,
          });
          break;
        }
        default: {
          triggerError({
            message: t(
              "theResolvedValueOfTheQrcodeDoesNotMatch",
              "The resolved value of the qr-code does not match\n            any case of the ILabelIdentifierResolverResultKind.",
            ),
            userMessage: t("somethingWentWrong", "Something went wrong!"),
          });
        }
      }
    },
    [checkLabelIdentifier, navigate, triggerError, onSuccess, t],
  );

  useEffect(() => {
    checkCameraPermission();
  }, [checkCameraPermission]);

  return (
    <>
      {isCameraNotPermited && (
        <>
          <AlertWithoutAction
            type="warning"
            alertText={isIOS ? CAMERA_NOT_PERMITED_TEXT_SAFARI_IOS : CAMERA_NOT_PERMITED_TEXT}
          />
          <br />
        </>
      )}
      {boxNotOwned !== "" && (
        <>
          <AlertWithoutAction type="warning" alertText={boxNotOwned} />
          <br />
        </>
      )}
      {cameraPermissionChecked ? (
        <QrReader
          isMultiBox={isMultiBox}
          onTabSwitch={(index) => setIsMultiBox(index === 1)}
          onScan={onScan}
          onFindBoxByLabel={onFindBoxByLabel}
          findBoxByLabelIsLoading={findByBoxLabelIsLoading || isProcessingQrCode}
        />
      ) : (
        <QrReaderSkeleton />
      )}
    </>
  );
}

export default QrReaderContainer;
