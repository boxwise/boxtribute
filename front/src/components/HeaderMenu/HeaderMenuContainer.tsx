import { useReactiveVar } from "@apollo/client";
import QrReaderOverlay from "components/QrReaderOverlay/QrReaderOverlay";
import { qrReaderOverlayVar } from "queries/cache";
import HeaderMenu from "./HeaderMenu";
import { useAtomValue } from "jotai";
import { useMemo } from "react";
import { selectedBaseIdAtom } from "stores/globalPreferenceStore";
import { getMenuItemGroups, getRouteList } from "utils/routing";
import { useAuthorization } from "hooks/useAuthorization";
import { useAuth0 } from "@auth0/auth0-react";

function HeaderMenuContainer() {
  const qrReaderOverlayState = useReactiveVar(qrReaderOverlayVar);
  const { user } = useAuth0();

  const baseId = useAtomValue(selectedBaseIdAtom);
  const authorize = useAuthorization();

  const menuItemGroups = useMemo(() => {
    const routeList = getRouteList({
      user,
      baseId,
    });

    return getMenuItemGroups({
      baseId,
      routeList,
      authorize,
    });
  }, [baseId, user, authorize]);

  return (
    <>
      <HeaderMenu
        menuItemsGroups={menuItemGroups}
        onClickScanQrCode={() => qrReaderOverlayVar({ isOpen: true })}
      />
      <QrReaderOverlay
        isOpen={qrReaderOverlayState.isOpen}
        onClose={() => qrReaderOverlayVar({ isOpen: false })}
      />
    </>
  );
}
export default HeaderMenuContainer;
