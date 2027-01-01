import { MobileSlide } from "./types";
import Slide01Image from "../../../assets/images/walkthrough/01-scanner.png";
import Slide02Image from "../../../assets/images/walkthrough/02-dashboard.png";
import Slide03Image from "../../../assets/images/walkthrough/03-manageboxes.png";
import Slide04Image from "../../../assets/images/walkthrough/04-manageshipments.png";
import Slide05Image from "../../../assets/images/walkthrough/05-addbeneficiary.png";
import Slide06Image from "../../../assets/images/walkthrough/06-stockplanning.png";
import { Trans } from "react-i18next";
import i18next from "@boxtribute/shared-components/utils/i18n";

const slides: MobileSlide[] = [
  {
    get title() {
      return i18next.t("scanAnyBoxInstantly", "Scan any box, instantly");
    },
    text: (
      <>
        <Trans i18nKey="pointYourCameraAtAnyBoxLabelToSeeIts">
          Point your camera at any box label to see its{" "}
          <strong>contents, location, and status</strong> in seconds, or update it on the spot. You
          can close the scanner and navigate freely, and access it again anytime from the
          navigation.
        </Trans>
      </>
    ),
    imageSrc: Slide01Image,
  },
  {
    get title() {
      return i18next.t("knowYourStockAtAGlance", "Know your stock at a glance");
    },
    text: (
      <>
        <Trans i18nKey="getALiveSnapshotOfHowManyBoxesItemsAnd">
          Get a live snapshot of how many boxes, items, and locations your base is running through
          the <strong>Dashboard</strong> feature and review your <strong>Sales Reports</strong>{" "}
          under <strong>Statistics</strong>.
        </Trans>
      </>
    ),
    imageSrc: Slide02Image,
  },
  {
    get title() {
      return i18next.t("manageAndTrackYourBoxes", "Manage and track your boxes");
    },
    text: (
      <>
        <Trans i18nKey="createUpdateAndOrganizeBoxesByCategory">
          Create, update, and organize boxes by category, location, and status.{" "}
          <strong>Print Box Labels</strong> to physically tag them in the warehouse,{" "}
          <strong>Manage Boxes</strong>, and perform <strong>Stock Planning</strong> - find all
          these features under <strong>Aid Inventory</strong>.
        </Trans>
      </>
    ),
    imageSrc: Slide03Image,
    requiredRole: "warehouse_volunteer",
  },
  {
    get title() {
      return i18next.t("moveStockBetweenBases", "Move stock between bases");
    },
    text: (
      <>
        <Trans i18nKey="createShipmentsAndTrackBoxesInTransit">
          Create shipments and track boxes in transit from and to partner organizations. Find{" "}
          <strong>Manage Shipments</strong> and <strong>Manage Network</strong> under{" "}
          <strong>Aid Transfers</strong> in your main navigation.
        </Trans>
      </>
    ),
    imageSrc: Slide04Image,
    requiredRole: "warehouse_volunteer",
  },
  {
    get title() {
      return i18next.t("registerSupportBeneficiaries", "Register & support beneficiaries");
    },
    text: (
      <>
        <Trans i18nKey="addNewPeopleViewTheirProfileAndService">
          Add new people, view their profile and service history. Update details on the go and{" "}
          <strong>Manage Services</strong> for tracking custom activities - all from the{" "}
          <strong>Beneficiaries</strong> section.
        </Trans>
      </>
    ),
    imageSrc: Slide05Image,
    requiredRole: "free_shop_volunteer",
  },
  {
    get title() {
      return i18next.t("runADistributionSession", "Run a distribution session");
    },
    text: (
      <>
        <Trans i18nKey="seeWhatsAvailableInTheFreeShopStockroom">
          See what&apos;s available in the free shop <strong>Stockroom</strong>, log{" "}
          <strong>Checkout</strong>s in real time, and <strong>Give Tokens</strong>. Find your
          record of what went to whom under <strong>Free Shop</strong>.
        </Trans>
      </>
    ),
    imageSrc: Slide06Image,
    requiredRole: "free_shop_volunteer",
  },
];

export default slides;
