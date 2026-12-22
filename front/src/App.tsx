import "regenerator-runtime/runtime";
import { useEffect, useMemo } from "react";
import { Route, Routes } from "react-router-dom";
import { useLoadAndSetGlobalPreferences } from "hooks/useLoadAndSetGlobalPreferences";
import ErrorView from "views/ErrorView/ErrorView";
import { useAtomValue } from "jotai";
import { organisationAtom, selectedBaseIdAtom } from "stores/globalPreferenceStore";
import { useAuth0 } from "@auth0/auth0-react";
import { JWT_ROLE } from "utils/constants";
import {
  identifyHeapUser,
  addHeapUserProperties,
  resetHeapIdentity,
} from "@boxtribute/shared-components/statviz/utils/analytics/heap";
import { getRouteList, InternalRoute } from "utils/routing";

function App() {
  const { error, isInitialized } = useLoadAndSetGlobalPreferences();
  const { user } = useAuth0();
  const organisation = useAtomValue(organisationAtom);
  const baseId = useAtomValue(selectedBaseIdAtom);

  useEffect(() => {
    const userId = user?.sub?.replace(/^auth0\|/, ""); // strip prefix
    const isGod: boolean = user?.[JWT_ROLE]?.includes("boxtribute_god") || false;
    const organisationName = organisation?.name;

    if (!userId) {
      resetHeapIdentity();
      return;
    }

    identifyHeapUser(userId);
    if (organisationName)
      addHeapUserProperties({ organisation: organisationName, is_admin: isGod });
  }, [user, organisation?.name]);

  const routeList = useMemo(() => getRouteList({ user, baseId }), [user, baseId]);

  // selectedBaseId not set yet
  if (!isInitialized) {
    return;
  }

  if (error && isInitialized) {
    return <ErrorView error={error} />;
  }

  const generatedRoutes = (routeList: InternalRoute[], path = "/") => {
    return routeList.map((routeListing) => {
      const { children, ...restOfRoute } = routeListing;

      return (
        <Route key={path + "/" + restOfRoute.path} {...(restOfRoute as any)}>
          {children ? generatedRoutes(children, path + "/" + restOfRoute.path) : null}
        </Route>
      );
    });
  };

  return <Routes>{generatedRoutes(routeList)}</Routes>;
}

export default App;
