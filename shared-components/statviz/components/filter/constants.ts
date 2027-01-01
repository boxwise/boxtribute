import { IFilterValue } from "./ValueFilter";
import i18next from "../../../utils/i18n";

export const genders: IFilterValue[] = [
  {
    value: "Boy",
    get label() {
      return i18next.t("boy", "Boy");
    },
    urlId: "boy",
  },
  {
    value: "Girl",
    get label() {
      return i18next.t("girl", "Girl");
    },
    urlId: "girl",
  },
  {
    value: "Men",
    get label() {
      return i18next.t("men", "Men");
    },
    urlId: "men",
  },
  {
    value: "None",
    get label() {
      return i18next.t("none2", "None");
    },
    urlId: "none",
  },
  {
    value: "Teen Boy",
    get label() {
      return i18next.t("teenBoy", "Teen Boy");
    },
    urlId: "tb",
  },
  {
    value: "Teen Girl",
    get label() {
      return i18next.t("teenGirl", "Teen Girl");
    },
    urlId: "tg",
  },
  {
    value: "UnisexAdult",
    get label() {
      return i18next.t("unisexadult", "UnisexAdult");
    },
    urlId: "ua",
  },
  {
    value: "Unisex Baby",
    get label() {
      return i18next.t("unisexBaby", "Unisex Baby");
    },
    urlId: "ub",
  },
  {
    value: "Unisex Kid",
    get label() {
      return i18next.t("unisexKid", "Unisex Kid");
    },
    urlId: "uk",
  },
  {
    value: "Women",
    get label() {
      return i18next.t("women", "Women");
    },
    urlId: "women",
  },
];
