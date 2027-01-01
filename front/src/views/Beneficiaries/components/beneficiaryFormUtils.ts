import { z } from "zod";
import { IDropdownOption } from "components/Form/SelectField";
import { introspection_types } from "../../../../../graphql/generated/graphql-env";
import i18next from "@boxtribute/shared-components/utils/i18n";

export type Language = introspection_types["Language"]["enumValues"];
export type HumanGender = introspection_types["HumanGender"]["enumValues"];

export const LANGUAGE_NAMES: Record<Language, string> = {
  nl: "Dutch",
  en: "English",
  fr: "French",
  de: "German",
  ar: "Arabic",
  ckb: "Central Kurdish",
  ur: "Urdu",
  ku: "Kurdish",
  fa: "Farsi",
  ps: "Pashto",
  ti: "Tigrinya",
  am: "Amharic",
  ln: "Lingala",
  so: "Somali",
  prs: "Dari",
  it: "Italian",
  tr: "Turkish",
};

export const LANGUAGE_OPTIONS: IDropdownOption[] = Object.entries(LANGUAGE_NAMES).map(
  ([value, label]) => ({ value, label }),
);

export const GENDER_OPTIONS: IDropdownOption[] = [
  {
    value: "Male",
    get label() {
      return i18next.t("male", "Male");
    },
  },
  {
    value: "Female",
    get label() {
      return i18next.t("female", "Female");
    },
  },
  {
    value: "Diverse",
    get label() {
      return i18next.t("diverse", "Diverse");
    },
  },
];

const REQUIRED_MESSAGE = "This field is required.";
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const optionShape = {
  label: z.string(),
  value: z.string(),
  color: z.string().nullish(),
};

const requiredText = z.string({ error: REQUIRED_MESSAGE }).trim().min(1, REQUIRED_MESSAGE);

const optionalText = z.string().trim().optional();

export const optionalNonNegativeInteger = z.preprocess(
  (value) => {
    if (value === "" || value == null) return undefined;
    if (typeof value === "string") return Number(value);
    return value;
  },
  z
    .number({ error: "Please enter a valid number." })
    .int("Please enter a whole number.")
    .nonnegative("Please enter a number of 0 or larger.")
    .optional(),
);

/** Today in the local time zone, formatted like the value of a date input */
export const todayAsDateString = () => {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
};

export const BeneficiaryFormSchema = z
  .object({
    isHead: z.boolean(),
    familyHead: z.object(optionShape).nullish(),
    firstName: requiredText,
    lastName: requiredText,
    groupIdentifier: requiredText,
    tags: z.object(optionShape).array(),
    gender: z.object(optionShape).nullish(),
    dateOfBirth: z
      .string()
      .optional()
      .refine((value) => !value || value <= todayAsDateString(), {
        message: "The date of birth must not be in the future.",
      }),
    languages: z.object(optionShape).array(),
    initialCredit: optionalNonNegativeInteger,
    email: optionalText.refine((value) => !value || EMAIL_REGEX.test(value), {
      message: "Please enter a valid email address.",
    }),
    phoneNumber: optionalText,
    customTextField1: optionalText,
    customTextField2: optionalText,
    customNumberField: optionalNonNegativeInteger,
    customDateField: z.string().optional(),
    comment: optionalText,
    notRegistered: z.boolean(),
    isVolunteer: z.boolean(),
    /** Signature that was drawn in the form, in the format of jquery.signature.js */
    signature: z.string().nullish(),
  })
  .superRefine((values, ctx) => {
    if (!values.isHead && !values.familyHead) {
      ctx.addIssue({
        code: "custom",
        path: ["familyHead"],
        message: i18next.t(
          "pleaseSelectAFamilyGroupOrMarkThePerson",
          "Please select a family group or mark the person as head of household.",
        ),
      });
    }
  });

export type IBeneficiaryFormInput = z.input<typeof BeneficiaryFormSchema>;
export type IBeneficiaryFormData = z.output<typeof BeneficiaryFormSchema>;

export const EMPTY_BENEFICIARY_FORM_VALUES: IBeneficiaryFormInput = {
  isHead: false,
  familyHead: null,
  firstName: "",
  lastName: "",
  groupIdentifier: "",
  tags: [],
  gender: null,
  dateOfBirth: "",
  languages: [],
  initialCredit: "",
  email: "",
  phoneNumber: "",
  customTextField1: "",
  customTextField2: "",
  customNumberField: "",
  customDateField: "",
  comment: "",
  notRegistered: false,
  isVolunteer: false,
  signature: null,
};

/** Flags of the base that determine the optional fields of the form */
export interface IBeneficiaryFormBase {
  organisationName: string;
  freeshopCurrencyName?: string | null;
  groupIdentifier: string;
  trackingRegisteredBeneficiariesEnabled: boolean;
  beneficiariesAsVolunteersEnabled: boolean;
  beneficiaryEmailEnabled: boolean;
  beneficiaryPhoneEnabled: boolean;
  beneficiaryCustomTextField1Enabled: boolean;
  beneficiaryCustomTextField2Enabled: boolean;
  beneficiaryCustomNumberFieldEnabled: boolean;
  beneficiaryCustomDateFieldEnabled: boolean;
  beneficiaryCustomTextField1Name?: string | null;
  beneficiaryCustomTextField2Name?: string | null;
  beneficiaryCustomNumberFieldName?: string | null;
  beneficiaryCustomDateFieldName?: string | null;
}

/** The backend ignores `null` for these fields when updating, so an empty field is sent as empty
 * string to clear it. When creating, empty fields are sent as `null`. */
const emptyText = (mode: "create" | "update") => (mode === "update" ? "" : null);

/**
 * Fields of the creation or update input that are derived from the form. Fields that are disabled
 * for the base are omitted, so existing values stay untouched.
 */
export const toBeneficiaryInput = (
  values: IBeneficiaryFormData,
  base: IBeneficiaryFormBase,
  mode: "create" | "update",
) => {
  const text = (value: string | undefined) => (value ? value : emptyText(mode));
  return {
    firstName: values.firstName,
    lastName: values.lastName,
    groupIdentifier: values.groupIdentifier,
    familyHeadId: values.isHead || !values.familyHead ? null : Number(values.familyHead.value),
    tagIds: values.tags.map((tag) => Number(tag.value)),
    gender: (values.gender?.value as HumanGender | undefined) ?? null,
    dateOfBirth: values.dateOfBirth || null,
    languages: values.languages.map((language) => language.value as Language),
    comment: values.comment || "",
    // A blank signature is not sent
    ...(values.signature && { signature: values.signature }),
    ...(base.trackingRegisteredBeneficiariesEnabled && { registered: !values.notRegistered }),
    ...(base.beneficiariesAsVolunteersEnabled && { isVolunteer: values.isVolunteer }),
    ...(base.beneficiaryEmailEnabled && { email: text(values.email) }),
    ...(base.beneficiaryPhoneEnabled && { phoneNumber: text(values.phoneNumber) }),
    ...(base.beneficiaryCustomTextField1Enabled && {
      customTextField1: text(values.customTextField1),
    }),
    ...(base.beneficiaryCustomTextField2Enabled && {
      customTextField2: text(values.customTextField2),
    }),
    ...(base.beneficiaryCustomNumberFieldEnabled && {
      customNumberField: values.customNumberField ?? null,
    }),
    ...(base.beneficiaryCustomDateFieldEnabled && {
      customDateField: values.customDateField || null,
    }),
  };
};

export const toBeneficiaryCreationInput = (
  values: IBeneficiaryFormData,
  base: IBeneficiaryFormBase,
  baseId: number,
) => ({
  ...toBeneficiaryInput(values, base, "create"),
  baseId,
  ...(values.initialCredit != null && { initialCredit: values.initialCredit }),
});

export const toBeneficiaryUpdateInput = (
  values: IBeneficiaryFormData,
  base: IBeneficiaryFormBase,
  id: string,
) => ({ ...toBeneficiaryInput(values, base, "update"), id });
