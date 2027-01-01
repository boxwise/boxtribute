import { ResultOf } from "gql.tada";

import { NonNullProductGender } from "../../../../../graphql/types";
import { PRODUCTS_QUERY } from "views/Products/components/ProductsContainer";
import { EditCustomProductFormInput } from "views/EditCustomProduct/components/EditCustomProductForm";
import { CustomProductFormQueryResult } from "queries/types";
import i18next from "@boxtribute/shared-components/utils/i18n";

type IGendersOptions = {
  label: string;
  value: NonNullProductGender;
};

const genders: IGendersOptions[] = [
  {
    label: "-",
    value: "none",
  },
  {
    get label() {
      return i18next.t("men", "Men");
    },
    value: "Men",
  },
  {
    get label() {
      return i18next.t("women", "Women");
    },
    value: "Women",
  },
  {
    get label() {
      return i18next.t("unisexAdult", "Unisex Adult");
    },
    value: "UnisexAdult",
  },
  {
    get label() {
      return i18next.t("unisexKid", "Unisex Kid");
    },
    value: "UnisexKid",
  },
  {
    get label() {
      return i18next.t("unisexBaby", "Unisex Baby");
    },
    value: "UnisexBaby",
  },
  {
    get label() {
      return i18next.t("girl", "Girl");
    },
    value: "Girl",
  },
  {
    get label() {
      return i18next.t("boy", "Boy");
    },
    value: "Boy",
  },
  {
    get label() {
      return i18next.t("teenGirl", "Teen Girl");
    },
    value: "TeenGirl",
  },
  {
    get label() {
      return i18next.t("teenBoy", "Teen Boy");
    },
    value: "TeenBoy",
  },
  {
    get label() {
      return i18next.t("babyGirl", "Baby Girl");
    },
    value: "BabyGirl",
  },
  {
    get label() {
      return i18next.t("babyBoy", "Baby Boy");
    },
    value: "BabyBoy",
  },
];

export const customProductRawToFormOptionsTransformer = (
  customProductRawOptions: CustomProductFormQueryResult,
) => {
  return {
    categoryOptions: customProductRawOptions.productCategories.map((category) => ({
      label: category.name,
      value: category.id,
    })),
    sizeRangeOptions: customProductRawOptions.sizeRanges
      .filter((sizeRange) => sizeRange.id !== "28" && sizeRange.id !== "29")
      .map((sizeRange) => ({
        label: sizeRange.label,
        value: sizeRange.id,
      })),
    genderOptions: genders,
  };
};

export const findDefaultValues = (
  customProductData: ResultOf<typeof PRODUCTS_QUERY>,
  customProductId?: string,
) => {
  if (!customProductId) return undefined;

  const defaultValues = customProductData.products.elements.find(
    (customProduct) => customProduct.id === customProductId,
  );

  if (!defaultValues) throw new Error("Custom product not found!");

  return {
    name: defaultValues.name,
    category: { value: defaultValues.category.id, label: defaultValues.category.name },
    gender: { value: defaultValues.gender || "none", label: defaultValues.gender || "-" },
    sizeRange: { value: defaultValues.sizeRange.id, label: defaultValues.sizeRange.label },
    comment: defaultValues.comment || "",
    inShop: defaultValues.inShop,
    price: defaultValues.price || 0,
  } satisfies EditCustomProductFormInput;
};
