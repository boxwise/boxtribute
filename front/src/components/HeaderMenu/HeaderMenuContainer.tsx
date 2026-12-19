import { useMemo } from "react";
import { useAtomValue } from "jotai";
import { useReactiveVar } from "@apollo/client";
import QrReaderOverlay from "components/QrReaderOverlay/QrReaderOverlay";
import { qrReaderOverlayVar } from "queries/cache";
import { useAuthorization } from "hooks/useAuthorization";
import HeaderMenu, { MenuItemsGroupData } from "./HeaderMenu";
import { selectedBaseIdAtom } from "stores/globalPreferenceStore";
import { useTranslation } from "react-i18next";

function HeaderMenuContainer() {
  const { t } = useTranslation();
  const authorize = useAuthorization();
  const baseId = useAtomValue(selectedBaseIdAtom);
  const qrReaderOverlayState = useReactiveVar(qrReaderOverlayVar);

  // TODO: do this at route definition
  const menuItems: MenuItemsGroupData[] = useMemo(() => {
    const oldAppUrlWithBase = `${import.meta.env.FRONT_OLD_APP_BASE_URL}/?camp=${baseId}`;
    return [
      {
        text: t("statistics", "Statistics"),
        requiredAbps: [["view_inventory", "view_shipments", "view_beneficiary_graph"]],
        minBeta: 3,
        links: [
          {
            link: `/bases/${baseId}/statviz`,
            name: t("dashboard", "Dashboard"),
            requiredAbps: [],
            beta: true,
          },
          {
            link: `${oldAppUrlWithBase}&action=sales_list`,
            name: t("salesReports", "Sales Reports"),
            requiredAbps: ["list_sales"],
            external: true,
          },
        ],
      },
      {
        text: t("aidInventory", "Aid Inventory"),
        requiredAbps: [["view_inventory", "create_label"]],
        links: [
          {
            link: `${oldAppUrlWithBase}&action=qr`,
            name: t("printBoxLabels", "Print Box Labels"),
            requiredAbps: ["create_label"],
            external: true,
          },
          {
            link: `/bases/${baseId}/boxes?state_ids=1`,
            name: t("manageBoxes", "Manage Boxes"),
            requiredAbps: ["manage_inventory"],
          },
          {
            link: `${oldAppUrlWithBase}&action=stock_overview`,
            name: t("stockPlanning", "Stock Planning"),
            requiredAbps: ["view_inventory"],
            external: true,
          },
        ],
      },
      {
        text: t("aidTransfers", "Aid Transfers"),
        minBeta: 2,
        requiredAbps: ["view_shipments"],
        links: [
          {
            link: `/bases/${baseId}/transfers/shipments`,
            name: t("manageShipments", "Manage Shipments"),
            requiredAbps: ["view_shipments"],
          },
          {
            link: `/bases/${baseId}/transfers/agreements`,
            name: t("manageNetwork", "Manage Network"),
            requiredAbps: ["view_transfer_agreements"],
          },
        ],
      },
      {
        text: t("beneficiaries", "Beneficiaries"),
        requiredAbps: [["create_beneficiaries", "register_service_usage"]],
        links: [
          {
            link: `/bases/${baseId}/beneficiaries/create`,
            name: t("addBeneficiary", "Add Beneficiary"),
            requiredAbps: ["create_beneficiaries"],
          },
          {
            link: `${oldAppUrlWithBase}&action=use_service`,
            name: t("useService", "Use Service"),
            requiredAbps: ["register_service_usage"],
            beta: true,
            external: true,
          },
          {
            link: `/bases/${baseId}/beneficiaries`,
            name: t("manageBeneficiaries", "Manage Beneficiaries"),
            requiredAbps: ["manage_beneficiaries"],
          },
          {
            link: `${oldAppUrlWithBase}&action=services`,
            name: t("manageServices", "Manage Services"),
            requiredAbps: ["manage_services"],
            beta: true,
            external: true,
          },
        ],
      },
      {
        text: t("freeShop", "Free Shop"),
        requiredAbps: [["view_inventory", "checkout_beneficiaries", "manage_tokens"]],
        links: [
          {
            link: `${oldAppUrlWithBase}&action=check_out`,
            name: t("checkout", "Checkout"),
            requiredAbps: ["checkout_beneficiaries"],
            external: true,
          },
          {
            link: `${oldAppUrlWithBase}&action=container-stock`,
            name: t("stockroom", "Stockroom"),
            requiredAbps: ["view_inventory"],
            external: true,
          },
          {
            link: `${oldAppUrlWithBase}&action=market_schedule`,
            name: t("generateMarketSchedule", "Generate market schedule"),
            requiredAbps: ["generate_market_schedule"],
            external: true,
          },
          {
            link: `/bases/${baseId}/freeshop/give`,
            name: t("giveCreditToAll", "Give Credit To All"),
            requiredAbps: ["manage_tokens", "manage_base_settings"],
          },
        ],
      },
      {
        text: t("coordinatorAdmin", "Coordinator Admin"),
        requiredAbps: ["manage_volunteers"],
        links: [
          {
            link: `/bases/${baseId}/tags`,
            name: t("manageTags", "Manage Tags"),
            requiredAbps: ["manage_tags"],
            minBeta: 5,
          },
          {
            link: `/bases/${baseId}/products`,
            name: t("manageProducts", "Manage Products"),
            requiredAbps: ["manage_products"],
            minBeta: 4,
          },
          {
            link: `${oldAppUrlWithBase}&action=locations`,
            name: t("editWarehouses", "Edit Warehouses"),
            requiredAbps: ["manage_warehouses"],
            external: true,
          },
          {
            link: `${oldAppUrlWithBase}&action=cms_users`,
            name: t("manageUsers", "Manage Users"),
            requiredAbps: ["manage_volunteers"],
            external: true,
          },
        ],
      },
    ];
  }, [baseId, t]);

  const authorizedMenuItems: MenuItemsGroupData[] = useMemo(
    () =>
      menuItems.reduce((acc, menuItem) => {
        if (authorize({ requiredAbps: menuItem.requiredAbps, minBeta: menuItem.minBeta })) {
          acc.push({
            ...menuItem,
            links: menuItem.links.filter((subMenu) =>
              authorize({ requiredAbps: subMenu.requiredAbps, minBeta: subMenu.minBeta }),
            ),
          });
        }
        return acc;
      }, [] as MenuItemsGroupData[]),
    [menuItems, authorize],
  );

  return (
    <>
      <HeaderMenu
        menuItemsGroups={authorizedMenuItems}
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
