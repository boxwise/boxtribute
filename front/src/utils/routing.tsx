import { Dashboard } from "@boxtribute/shared-components";
import { MenuItemData, MenuItemsGroupData } from "components/HeaderMenu/HeaderMenu";
import Layout from "components/Layout";
import { AuthorizeFunc, AuthorizeProps, useAuthorization } from "hooks/useAuthorization";
import { useErrorHandling } from "hooks/useErrorHandling";
import { ReactElement, Suspense, useEffect, useMemo } from "react";
import { Navigate, Outlet, RouteProps, useLocation } from "react-router-dom";
import ResolveHash from "views/QrReader/components/ResolveHash";
import QrReaderView from "views/QrReader/QrReaderView";
import { User } from "@auth0/auth0-react";
import { JWT_ROLE } from "utils/constants";
import { ErrorBoundary } from "@sentry/react";
import { AlertWithoutAction } from "components/Alerts";
import { TableSkeleton } from "components/Skeletons";
import Beneficiaries from "views/Beneficiaries/BeneficiariesView";
import CreateBeneficiaryView from "views/Beneficiaries/CreateBeneficiaryView";
import EditBeneficiaryView from "views/Beneficiaries/EditBeneficiaryView";
import GiveCreditView from "views/Beneficiaries/GiveCreditView";
import Boxes from "views/Boxes/BoxesView";
import BoxCreateView from "views/BoxCreate/BoxCreateView";
import BTBox from "views/Box/BoxView";
import BoxEditView from "views/BoxEdit/BoxEditView";
import TransferAgreementOverviewView from "views/Transfers/TransferAgreementOverview/TransferAgreementOverviewView";
import CreateTransferAgreementView from "views/Transfers/CreateTransferAgreement/CreateTransferAgreementView";
import ShipmentsOverviewView from "views/Transfers/ShipmentsOverview/ShipmentsOverviewView";
import CreateShipmentView from "views/Transfers/CreateShipment/CreateShipmentView";
import ShipmentView from "views/Transfers/ShipmentView/ShipmentView";
import Products from "views/Products/ProductsView";
import StandardProductsView from "views/Products/StandardProductsView";
import EnableStandardProductView from "views/EnableStandardProduct/EnableStandardProductView";
import CreateCustomProductView from "views/CreateCustomProduct/CreateCustomProductView";
import EditCustomProductView from "views/EditCustomProduct/EditCustomProductView";
import EditStandardProductView from "views/EditStandardProduct/EditStandardProductView";
import { TagsView } from "views/Tags/TagsOverview/TagsView";
import { UpdateTagView } from "views/Tags/UpdateTag/UpdateTagView";
import { CreateTagView } from "views/Tags/CreateTag/CreateTagView";
import GuidesOverviewView from "views/Guides/GuidesOverviewView";
import GuideDetailView from "views/Guides/GuideDetailView";
import { useAtomValue } from "jotai";
import { selectedBaseIdAtom } from "stores/globalPreferenceStore";
import ErrorView from "views/ErrorView/ErrorView";
import NotFoundView from "views/NotFoundView/NotFoundView";

export interface InternalRoute extends Omit<RouteProps, "children"> {
  menuItemInfo?: MenuItemData & {
    id: string;
  };
  children?: InternalRoute[];
}

type DropappRedirectProps = {
  path: "/boxes/:boxId" | "/boxes/create/:qrCodeHash" | "/qrreader" | "/qrreader/:qrCodeHash";
};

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

type ProtectedRouteProps = {
  component: ReactElement;
} & AuthorizeProps;

function Protected({ component, requiredAbps = [], minBeta = 0 }: ProtectedRouteProps) {
  const { triggerError } = useErrorHandling();
  const { pathname: currentPath } = useLocation();
  const authorize = useAuthorization();
  const isAuthorized = authorize({ requiredAbps, minBeta });

  // store previous location to return to if you are not authorized
  // only store previous location if a base is selected
  const prevLocation = useMemo(() => {
    if (/^\/bases\/\d+\//.test(location.pathname)) {
      return location.pathname;
    } else {
      return;
    }
  }, [location.pathname]);

  useEffect(() => {
    if (!isAuthorized)
      triggerError({ message: "Access to this page is not permitted for your user group." });
  }, [isAuthorized, triggerError]);

  if (isAuthorized) {
    return component;
  }

  return (
    <Navigate to={prevLocation && prevLocation !== currentPath ? prevLocation : "/error"} replace />
  );
}

export const getRouteList = ({ user, baseId }: { user: User | undefined; baseId: string }) => {
  const roles: string[] = user?.[JWT_ROLE] ?? [];

  const internalRouteList: InternalRoute[] = [
    {
      path: "bases",
      children: [
        {
          path: ":baseId",
          element: <Layout />,
          children: [
            {
              index: true,
              element: <QrReaderView />,
            },
            {
              path: "qrreader",
              children: [
                {
                  index: true,
                  element: <QrReaderView />,
                },
                {
                  path: ":hash",
                  element: <ResolveHash />,
                },
              ],
            },
            {
              path: "statviz",
              menuItemInfo: {
                id: "statviz-menu",
                link: `/bases/${baseId}/statviz`,
                name: "Dashboard",
                beta: true,
                requiredAbps: ["view_inventory", "view_shipments", "view_beneficiary_graph"],
              },
              element: (
                <Protected
                  component={<Dashboard roles={roles} />}
                  minBeta={3}
                  requiredAbps={["view_inventory", "view_shipments", "view_beneficiary_graph"]}
                />
              ),
            },
            {
              path: "beneficiaries",
              children: [
                {
                  menuItemInfo: {
                    id: "manage-beneficiaries",
                    link: `/bases/${baseId}/beneficiaries`,
                    name: "Manage Beneficiaries",
                    requiredAbps: ["manage_beneficiaries"],
                  },
                  index: true,
                  element: (
                    <Protected
                      component={
                        <ErrorBoundary
                          fallback={
                            <AlertWithoutAction alertText="Could not fetch beneficiaries data! Please try reloading the page." />
                          }
                        >
                          <Suspense fallback={<TableSkeleton />}>
                            <Beneficiaries />
                          </Suspense>
                        </ErrorBoundary>
                      }
                      requiredAbps={["manage_beneficiaries"]}
                    />
                  ),
                },
                {
                  path: "create",
                  element: (
                    <Protected
                      component={<CreateBeneficiaryView />}
                      requiredAbps={["create_beneficiaries"]}
                    />
                  ),
                  menuItemInfo: {
                    id: "add-beneficiary",
                    link: `/bases/${baseId}/beneficiaries/create`,
                    name: "Add Beneficiary",
                    requiredAbps: ["create_beneficiaries"],
                  },
                },
                {
                  path: ":id/edit",
                  element: (
                    <Protected
                      component={<EditBeneficiaryView />}
                      requiredAbps={["manage_beneficiaries"]}
                    />
                  ),
                },
              ],
            },
            {
              path: "freeshop",
              children: [
                {
                  path: "give",
                  menuItemInfo: {
                    id: "credit-to-all",
                    link: `/bases/${baseId}/freeshop/give`,
                    name: "Give Credit To All",
                    requiredAbps: ["manage_tokens", "manage_base_settings"],
                  },
                  element: (
                    <Protected
                      component={<GiveCreditView />}
                      requiredAbps={["manage_tokens", "manage_base_settings"]}
                    />
                  ),
                },
              ],
            },
            {
              path: "boxes",
              children: [
                {
                  index: true,
                  menuItemInfo: {
                    id: "manage-boxes",
                    link: `/bases/${baseId}/boxes?state_ids=1`,
                    name: "Manage Boxes",
                    requiredAbps: ["manage_inventory"],
                  },
                  element: (
                    <Protected
                      component={
                        <ErrorBoundary
                          fallback={
                            <AlertWithoutAction alertText="Could not fetch boxes data! Please try reloading the page." />
                          }
                        >
                          <Suspense fallback={<TableSkeleton />}>
                            <Boxes />
                          </Suspense>
                        </ErrorBoundary>
                      }
                      requiredAbps={["manage_inventory"]}
                    />
                  ),
                },
                {
                  path: "create",
                  children: [
                    {
                      index: true,
                      element: (
                        <Protected
                          component={<BoxCreateView />}
                          requiredAbps={["manage_inventory"]}
                        />
                      ),
                    },
                    {
                      path: ":qrCode",
                      element: (
                        <Protected
                          component={<BoxCreateView />}
                          requiredAbps={["manage_inventory"]}
                        />
                      ),
                    },
                  ],
                },
                {
                  path: ":labelIdentifier",
                  children: [
                    {
                      index: true,
                      element: (
                        <Protected component={<BTBox />} requiredAbps={["view_inventory"]} />
                      ),
                    },
                    {
                      path: "edit",
                      element: (
                        <Protected
                          component={<BoxEditView />}
                          requiredAbps={["manage_inventory"]}
                        />
                      ),
                    },
                  ],
                },
              ],
            },
            {
              path: "transfers",
              children: [
                {
                  index: true,
                  element: <Protected component={<Outlet />} minBeta={2} />,
                },
                {
                  path: "agreements",
                  children: [
                    {
                      index: true,
                      menuItemInfo: {
                        id: "manage-network",
                        link: `/bases/${baseId}/transfers/agreements`,
                        name: "Manage Network",
                        requiredAbps: ["view_transfer_agreements"],
                      },
                      element: (
                        <Protected
                          component={<TransferAgreementOverviewView />}
                          requiredAbps={["view_transfer_agreements"]}
                        />
                      ),
                    },
                    {
                      path: "create",
                      element: (
                        <Protected
                          component={<CreateTransferAgreementView />}
                          requiredAbps={["create_transfer_agreement"]}
                        />
                      ),
                    },
                  ],
                },
                {
                  path: "shipments",
                  children: [
                    {
                      index: true,
                      menuItemInfo: {
                        id: "manage-shipments",
                        link: `/bases/${baseId}/transfers/shipments`,
                        name: "Manage Shipments",
                        requiredAbps: ["view_shipments"],
                      },
                      element: (
                        <Protected
                          component={<ShipmentsOverviewView />}
                          requiredAbps={["view_shipments"]}
                        />
                      ),
                    },
                    {
                      path: "create",
                      element: (
                        <Protected
                          component={<CreateShipmentView />}
                          requiredAbps={["create_shipment"]}
                        />
                      ),
                    },
                    {
                      path: ":id",
                      element: (
                        <Protected component={<ShipmentView />} requiredAbps={["view_shipments"]} />
                      ),
                    },
                  ],
                },
              ],
            },
            {
              path: "products",
              children: [
                {
                  index: true,
                  menuItemInfo: {
                    id: "manage-products",
                    link: `/bases/${baseId}/products`,
                    name: "Manage Products",
                    requiredAbps: ["manage_products"],
                    minBeta: 4,
                  },
                  element: (
                    <Protected
                      component={<Products />}
                      requiredAbps={["manage_products"]}
                      minBeta={4}
                    />
                  ),
                },
                {
                  path: "assort",
                  element: (
                    <Protected
                      component={<StandardProductsView />}
                      requiredAbps={["manage_products"]}
                      minBeta={4}
                    />
                  ),
                },
                {
                  path: "enable",
                  children: [
                    {
                      index: true,
                      element: (
                        <Protected
                          component={<EnableStandardProductView />}
                          requiredAbps={["manage_products"]}
                        />
                      ),
                    },
                    {
                      path: ":standardProductId",
                      element: (
                        <Protected
                          component={<EnableStandardProductView />}
                          requiredAbps={["manage_products"]}
                        />
                      ),
                    },
                  ],
                },
                {
                  path: "create",
                  element: (
                    <Protected
                      component={<CreateCustomProductView />}
                      requiredAbps={["manage_products"]}
                    />
                  ),
                },
                {
                  path: "edit",
                  children: [
                    {
                      path: ":customProductId",
                      element: (
                        <Protected
                          component={<EditCustomProductView />}
                          requiredAbps={["manage_products"]}
                        />
                      ),
                    },
                  ],
                },
                {
                  path: "standard",
                  children: [
                    {
                      path: ":standardProductId",
                      element: (
                        <Protected
                          component={<EditStandardProductView />}
                          requiredAbps={["manage_products"]}
                        />
                      ),
                    },
                  ],
                },
              ],
            },
            {
              path: "tags",
              children: [
                {
                  index: true,
                  menuItemInfo: {
                    id: "manage-tags",
                    link: `/bases/${baseId}/tags`,
                    name: "Manage Tags",
                    requiredAbps: ["manage_tags"],
                    minBeta: 5,
                  },
                  element: <Protected component={<TagsView />} requiredAbps={["manage_tags"]} />,
                },
                {
                  path: ":tagId",
                  element: (
                    <Protected component={<UpdateTagView />} requiredAbps={["manage_tags"]} />
                  ),
                },
                {
                  path: "create",
                  element: (
                    <Protected component={<CreateTagView />} requiredAbps={["manage_tags"]} />
                  ),
                },
              ],
            },
            {
              path: "guides",
              children: [
                {
                  index: true,
                  element: <GuidesOverviewView />,
                },
                {
                  path: ":guideSlug",
                  element: <GuideDetailView />,
                },
              ],
            },
          ],
        },
      ],
    },
    {
      path: "boxes",
      children: [
        {
          path: ":boxId",
          element: <DropappRedirect path="/boxes/:boxId" />,
        },
        {
          path: "create",
          element: <DropappRedirect path="/boxes/create/:qrCodeHash" />,
        },
      ],
    },
    {
      path: "qrreader",
      children: [
        {
          index: true,
          element: <DropappRedirect path="/qrreader" />,
        },
        {
          path: ":qrCodeHash",
          element: <DropappRedirect path="/qrreader/:qrCodeHash" />,
        },
      ],
    },
    {
      path: "error",
      element: <ErrorView error="Something went wrong!" />,
    },
    {
      path: "/*",
      element: <NotFoundView />,
    },
  ];

  return internalRouteList;
};

const findRouteById = ({
  routeList,
  id,
}: {
  routeList: InternalRoute[];
  id: string;
}): InternalRoute | undefined => {
  for (let i = 0; i < routeList.length; i++) {
    let target;
    if (routeList[i].menuItemInfo?.id === id) {
      target = routeList[i];
    } else if (routeList[i].children) {
      target = findRouteById({
        routeList: routeList[i].children!,
        id,
      });
    }

    if (target) {
      return target;
    }
  }

  return;
};

export const getMenuItemGroups = ({
  baseId,
  routeList,
  authorize,
}: {
  baseId: string;
  routeList: InternalRoute[];
  authorize: AuthorizeFunc;
}) => {
  const oldAppUrlWithBase = `${import.meta.env.FRONT_OLD_APP_BASE_URL}/?camp=${baseId}`;

  const menuItems: (Omit<MenuItemsGroupData, "links"> & { links?: (string | MenuItemData)[] })[] = [
    {
      text: "Statistics",
      requiredAbps: [["view_inventory", "view_shipments", "view_beneficiary_graph"]],
      minBeta: 3,
      links: [
        "statviz-menu",
        {
          link: `${oldAppUrlWithBase}&action=sales_list`,
          name: "Sales Reports",
          requiredAbps: ["list_sales"],
          external: true,
        },
      ],
    },
    {
      text: "Aid Inventory",
      requiredAbps: [["view_inventory", "create_label"]],
      links: [
        {
          link: `${oldAppUrlWithBase}&action=qr`,
          name: "Print Box Labels",
          requiredAbps: ["create_label"],
          external: true,
        },
        "manage-boxes",
        {
          link: `${oldAppUrlWithBase}&action=stock_overview`,
          name: "Stock Planning",
          requiredAbps: ["view_inventory"],
          external: true,
        },
      ],
    },
    {
      text: "Aid Transfers",
      minBeta: 2,
      requiredAbps: ["view_shipments"],
      links: ["manage-shipments", "manage-network"],
    },
    {
      text: "Beneficiaries",
      requiredAbps: [["create_beneficiaries", "register_service_usage"]],
      links: [
        "add-beneficiary",
        {
          link: `${oldAppUrlWithBase}&action=use_service`,
          name: "Use Service",
          requiredAbps: ["register_service_usage"],
          beta: true,
          external: true,
        },
        "manage-beneficiaries",
        {
          link: `${oldAppUrlWithBase}&action=services`,
          name: "Manage Services",
          requiredAbps: ["manage_services"],
          beta: true,
          external: true,
        },
      ],
    },
    {
      text: "Free Shop",
      requiredAbps: [["view_inventory", "checkout_beneficiaries", "manage_tokens"]],
      links: [
        {
          link: `${oldAppUrlWithBase}&action=check_out`,
          name: "Checkout",
          requiredAbps: ["checkout_beneficiaries"],
          external: true,
        },
        {
          link: `${oldAppUrlWithBase}&action=container-stock`,
          name: "Stockroom",
          requiredAbps: ["view_inventory"],
          external: true,
        },
        {
          link: `${oldAppUrlWithBase}&action=market_schedule`,
          name: "Generate market schedule",
          requiredAbps: ["generate_market_schedule"],
          external: true,
        },
        {
          link: `${oldAppUrlWithBase}&action=give2all`,
          name: "Give Tokens To All",
          requiredAbps: ["manage_tokens"],
          external: true,
        },
      ],
    },
    {
      text: "Coordinator Admin",
      requiredAbps: ["manage_volunteers"],
      links: [
        "manage-tags",
        "manage-products",
        {
          link: `${oldAppUrlWithBase}&action=locations`,
          name: "Edit Warehouses",
          requiredAbps: ["manage_warehouses"],
          external: true,
        },
        {
          link: `${oldAppUrlWithBase}&action=cms_users`,
          name: "Manage Users",
          requiredAbps: ["manage_volunteers"],
          external: true,
        },
      ],
    },
  ];

  return menuItems.reduce((acc, menuItem) => {
    if (authorize({ requiredAbps: menuItem.requiredAbps, minBeta: menuItem.minBeta })) {
      acc.push({
        ...menuItem,
        links:
          menuItem.links?.flatMap((subMenu) => {
            if (typeof subMenu === "string") {
              const item = findRouteById({
                routeList,
                id: subMenu,
              });

              if (!item) {
                return [];
              }

              if (!item.menuItemInfo) {
                console.error("Missing MenuItemInfo on referenced Nav Item " + item.id);
                return [];
              }

              if (
                authorize({
                  requiredAbps: item.menuItemInfo?.requiredAbps,
                  minBeta: item.menuItemInfo?.minBeta,
                })
              ) {
                return [item.menuItemInfo];
              } else {
                return [];
              }
            } else {
              if (authorize({ requiredAbps: subMenu.requiredAbps, minBeta: subMenu.minBeta })) {
                return [subMenu];
              } else {
                return [];
              }
            }
          }) || [],
      });
    }
    return acc;
  }, [] as MenuItemsGroupData[]);
};
