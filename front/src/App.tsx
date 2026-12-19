import "regenerator-runtime/runtime";
import { ReactElement, Suspense, useEffect, useMemo } from "react";
import { Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { useLoadAndSetGlobalPreferences } from "hooks/useLoadAndSetGlobalPreferences";
import Layout from "components/Layout";
import Boxes from "views/Boxes/BoxesView";
import Beneficiaries from "views/Beneficiaries/BeneficiariesView";
import CreateBeneficiaryView from "views/Beneficiaries/CreateBeneficiaryView";
import EditBeneficiaryView from "views/Beneficiaries/EditBeneficiaryView";
import GiveCreditView from "views/Beneficiaries/GiveCreditView";
import BTBox from "views/Box/BoxView";
import BoxEditView from "views/BoxEdit/BoxEditView";
import BoxCreateView from "views/BoxCreate/BoxCreateView";
import TransferAgreementOverviewView from "views/Transfers/TransferAgreementOverview/TransferAgreementOverviewView";
import CreateTransferAgreementView from "views/Transfers/CreateTransferAgreement/CreateTransferAgreementView";
import CreateShipmentView from "views/Transfers/CreateShipment/CreateShipmentView";
import ShipmentsOverviewView from "views/Transfers/ShipmentsOverview/ShipmentsOverviewView";
import ShipmentView from "views/Transfers/ShipmentView/ShipmentView";
import Products from "views/Products/ProductsView";
import StandardProductsView from "views/Products/StandardProductsView";
import EnableStandardProductView from "views/EnableStandardProduct/EnableStandardProductView";
import QrReaderView from "views/QrReader/QrReaderView";
import NotFoundView from "views/NotFoundView/NotFoundView";
import { AuthorizeProps, useAuthorization } from "hooks/useAuthorization";
import ResolveHash from "views/QrReader/components/ResolveHash";
import { useErrorHandling } from "hooks/useErrorHandling";
import { TableSkeleton } from "components/Skeletons";
import { AlertWithoutAction } from "components/Alerts";
import { ErrorBoundary } from "@sentry/react";
import Dashboard from "@boxtribute/shared-components/statviz/dashboard/Dashboard";
import ErrorView from "views/ErrorView/ErrorView";
import { useAtomValue } from "jotai";
import { organisationAtom, selectedBaseIdAtom } from "stores/globalPreferenceStore";
import CreateCustomProductView from "views/CreateCustomProduct/CreateCustomProductView";
import EditCustomProductView from "views/EditCustomProduct/EditCustomProductView";
import EditStandardProductView from "views/EditStandardProduct/EditStandardProductView";
import { TagsView } from "views/Tags/TagsOverview/TagsView";
import { CreateTagView } from "views/Tags/CreateTag/CreateTagView";
import { UpdateTagView } from "views/Tags/UpdateTag/UpdateTagView";
import GuidesOverviewView from "views/Guides/GuidesOverviewView";
import GuideDetailView from "views/Guides/GuideDetailView";
import { useAuth0 } from "@auth0/auth0-react";
import { JWT_ROLE } from "utils/constants";
import {
  identifyHeapUser,
  addHeapUserProperties,
  resetHeapIdentity,
} from "@boxtribute/shared-components/statviz/utils/analytics/heap";
import { useTranslation } from "react-i18next";

type ProtectedRouteProps = {
  component: ReactElement;
  redirectPath: string | undefined;
} & AuthorizeProps;

type DropappRedirectProps = {
  path: "/boxes/:boxId" | "/boxes/create/:qrCodeHash" | "/qrreader" | "/qrreader/:qrCodeHash";
};

function Protected({
  component,
  redirectPath,
  requiredAbps = [],
  minBeta = 0,
}: ProtectedRouteProps) {
  const { t } = useTranslation();
  const { triggerError } = useErrorHandling();
  const { pathname: currentPath } = useLocation();
  const authorize = useAuthorization();
  const isAuthorized = authorize({ requiredAbps, minBeta });

  useEffect(() => {
    if (!isAuthorized)
      triggerError({
        message: t(
          "accessToThisPageIsNotPermittedForYour",
          "Access to this page is not permitted for your user group.",
        ),
      });
  }, [isAuthorized, triggerError, t]);

  if (isAuthorized) {
    return component;
  }

  return (
    <Navigate to={redirectPath && redirectPath !== currentPath ? redirectPath : "/error"} replace />
  );
}

/**
 * Handle Dropapp (Boxtribute V1 app) redirects whose paths don't start with `/bases/:baseId`.
 */
function DropappRedirect({ path }: DropappRedirectProps) {
  const selectedBaseId = useAtomValue(selectedBaseIdAtom);
  let pathToRedirect = "/";
  const baseURL = `/bases/${selectedBaseId}`;
  const urlParam = location.pathname.split("/").at(-1);

  switch (path) {
    case "/boxes/:boxId":
      pathToRedirect = `${baseURL}/boxes/${urlParam}`;
      break;
    case "/boxes/create/:qrCodeHash":
      pathToRedirect = `${baseURL}/boxes/create/${urlParam}`;
      break;
    case "/qrreader":
      pathToRedirect = `${baseURL}/qrreader`;
      break;
    case "/qrreader/:qrCodeHash":
      pathToRedirect = `${baseURL}/qrreader/${urlParam}`;
      break;
    default:
      break;
  }

  return <Navigate to={pathToRedirect} replace />;
}

function App() {
  const { t } = useTranslation();
  const { error, isInitialized } = useLoadAndSetGlobalPreferences();
  const { user } = useAuth0();
  const organisation = useAtomValue(organisationAtom);
  const roles: string[] = user?.[JWT_ROLE] ?? [];
  const location = useLocation();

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

  // store previous location to return to if you are not authorized
  // only store previous location if a base is selected
  const prevLocation = useMemo(() => {
    if (/^\/bases\/\d+\//.test(location.pathname)) {
      return location.pathname;
    } else {
      return;
    }
  }, [location.pathname]);

  // selectedBaseId not set yet
  if (!isInitialized) {
    return;
  }

  if (error && isInitialized) {
    return <ErrorView error={error} />;
  }

  return (
    <Routes>
      <Route path="bases">
        <Route index />
        <Route path=":baseId" element={<Layout />}>
          <Route index element={<QrReaderView />} />
          <Route path="qrreader">
            <Route index element={<QrReaderView />} />
            <Route path=":hash" element={<ResolveHash />} />
          </Route>
          <Route path="statviz">
            <Route
              index
              element={
                <Protected
                  component={<Dashboard roles={roles} />}
                  redirectPath={prevLocation}
                  minBeta={3}
                  requiredAbps={[["view_inventory", "view_shipments", "view_beneficiary_graph"]]}
                />
              }
            />
          </Route>
          <Route path="beneficiaries">
            <Route
              index
              element={
                <Protected
                  component={
                    <ErrorBoundary
                      fallback={
                        <AlertWithoutAction
                          alertText={t(
                            "couldNotFetchBeneficiariesDataPleaseTry",
                            "Could not fetch beneficiaries data! Please try reloading the page.",
                          )}
                        />
                      }
                    >
                      <Suspense fallback={<TableSkeleton />}>
                        <Beneficiaries />
                      </Suspense>
                    </ErrorBoundary>
                  }
                  redirectPath={prevLocation}
                  requiredAbps={["manage_beneficiaries"]}
                />
              }
            />
            <Route
              path="create"
              element={
                <Protected
                  component={<CreateBeneficiaryView />}
                  redirectPath={prevLocation}
                  requiredAbps={["create_beneficiaries"]}
                />
              }
            />
            <Route
              path=":id/edit"
              element={
                <Protected
                  component={<EditBeneficiaryView />}
                  redirectPath={prevLocation}
                  requiredAbps={["manage_beneficiaries"]}
                />
              }
            />
          </Route>
          <Route path="freeshop">
            <Route
              path="give"
              element={
                <Protected
                  component={<GiveCreditView />}
                  redirectPath={prevLocation}
                  requiredAbps={["manage_tokens", "manage_base_settings"]}
                />
              }
            />
          </Route>
          <Route path="boxes">
            <Route
              index
              element={
                <Protected
                  component={
                    <ErrorBoundary
                      fallback={
                        <AlertWithoutAction
                          alertText={t(
                            "couldNotFetchBoxesDataPleaseTryReloading",
                            "Could not fetch boxes data! Please try reloading the page.",
                          )}
                        />
                      }
                    >
                      <Suspense fallback={<TableSkeleton />}>
                        <Boxes />
                      </Suspense>
                    </ErrorBoundary>
                  }
                  redirectPath={prevLocation}
                  requiredAbps={["manage_inventory"]}
                />
              }
            />
            <Route path="create">
              <Route
                index
                element={
                  <Protected
                    component={<BoxCreateView />}
                    redirectPath={prevLocation}
                    requiredAbps={["manage_inventory"]}
                  />
                }
              />
              <Route
                path=":qrCode"
                element={
                  <Protected
                    component={<BoxCreateView />}
                    redirectPath={prevLocation}
                    requiredAbps={["manage_inventory"]}
                  />
                }
              />
            </Route>
            <Route path=":labelIdentifier">
              <Route
                index
                element={
                  <Protected
                    component={<BTBox />}
                    redirectPath={prevLocation}
                    requiredAbps={["view_inventory"]}
                  />
                }
              />
              <Route
                path="edit"
                element={
                  <Protected
                    component={<BoxEditView />}
                    redirectPath={prevLocation}
                    requiredAbps={["manage_inventory"]}
                  />
                }
              />
            </Route>
          </Route>
          <Route
            path="transfers"
            element={<Protected component={<Outlet />} redirectPath={prevLocation} minBeta={2} />}
          >
            <Route path="agreements">
              <Route
                index
                element={
                  <Protected
                    component={<TransferAgreementOverviewView />}
                    redirectPath={prevLocation}
                    requiredAbps={["view_transfer_agreements"]}
                  />
                }
              />
              <Route
                path="create"
                element={
                  <Protected
                    component={<CreateTransferAgreementView />}
                    redirectPath={prevLocation}
                    requiredAbps={["create_transfer_agreement"]}
                  />
                }
              />
            </Route>
            <Route path="shipments">
              <Route
                index
                element={
                  <Protected
                    component={<ShipmentsOverviewView />}
                    redirectPath={prevLocation}
                    requiredAbps={["view_shipments"]}
                  />
                }
              />
              <Route
                path="create"
                element={
                  <Protected
                    component={<CreateShipmentView />}
                    redirectPath={prevLocation}
                    requiredAbps={["create_shipment"]}
                  />
                }
              />
              <Route
                path=":id"
                element={
                  <Protected
                    component={<ShipmentView />}
                    redirectPath={prevLocation}
                    requiredAbps={["view_shipments"]}
                  />
                }
              />
            </Route>
          </Route>
          <Route path="products">
            <Route
              index
              element={
                <Protected
                  component={<Products />}
                  redirectPath={prevLocation}
                  requiredAbps={["manage_products"]}
                  minBeta={4}
                />
              }
            />
            <Route
              path="assort"
              element={
                <Protected
                  component={<StandardProductsView />}
                  redirectPath={prevLocation}
                  requiredAbps={["manage_products"]}
                  minBeta={4}
                />
              }
            />
            <Route path="enable">
              <Route
                index
                element={
                  <Protected
                    component={<EnableStandardProductView />}
                    redirectPath={prevLocation}
                    requiredAbps={["manage_products"]}
                  />
                }
              />
              <Route
                path=":standardProductId"
                element={
                  <Protected
                    component={<EnableStandardProductView />}
                    redirectPath={prevLocation}
                    requiredAbps={["manage_products"]}
                  />
                }
              />
            </Route>
            <Route
              path="create"
              element={
                <Protected
                  component={<CreateCustomProductView />}
                  redirectPath={prevLocation}
                  requiredAbps={["manage_products"]}
                />
              }
            />
            <Route path="edit">
              <Route
                path=":customProductId"
                element={
                  <Protected
                    component={<EditCustomProductView />}
                    redirectPath={prevLocation}
                    requiredAbps={["manage_products"]}
                  />
                }
              />
              <Route path="standard">
                <Route
                  path=":standardProductId"
                  element={
                    <Protected
                      component={<EditStandardProductView />}
                      redirectPath={prevLocation}
                      requiredAbps={["manage_products"]}
                    />
                  }
                />
              </Route>
            </Route>
          </Route>

          <Route path="tags">
            <Route
              index
              element={
                <Protected
                  component={<TagsView />}
                  redirectPath={prevLocation}
                  requiredAbps={["manage_tags"]}
                />
              }
            />
            <Route
              path=":tagId"
              element={
                <Protected
                  component={<UpdateTagView />}
                  redirectPath={prevLocation}
                  requiredAbps={["manage_tags"]}
                />
              }
            />
            <Route
              path="create"
              element={
                <Protected
                  component={<CreateTagView />}
                  redirectPath={prevLocation}
                  requiredAbps={["manage_tags"]}
                />
              }
            />
          </Route>

          <Route path="guides">
            <Route index element={<GuidesOverviewView />} />
            <Route path=":guideSlug" element={<GuideDetailView />} />
          </Route>
        </Route>
      </Route>
      <Route path="boxes">
        <Route path=":boxId" element={<DropappRedirect path="/boxes/:boxId" />} />
        <Route path="create" element={<DropappRedirect path="/boxes/create/:qrCodeHash" />} />
      </Route>
      <Route path="qrreader">
        <Route index element={<DropappRedirect path="/qrreader" />} />
        <Route path=":qrCodeHash" element={<DropappRedirect path="/qrreader/:qrCodeHash" />} />
      </Route>
      <Route
        path="error"
        element={<ErrorView error={t("somethingWentWrong", "Something went wrong!")} />}
      />
      <Route path="/*" element={<NotFoundView />} />
    </Routes>
  );
}

export default App;
