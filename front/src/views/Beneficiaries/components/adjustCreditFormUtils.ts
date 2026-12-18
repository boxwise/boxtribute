import { z } from "zod";
import { format } from "date-fns";
import { optionalNonNegativeInteger } from "./beneficiaryFormUtils";
import i18next from "@boxtribute/shared-components/utils/i18n";

/** A family that is given credit, represented by its family head */
export interface IGiveCreditRecipient {
  /** ID of the family head */
  id: number;
  /** E.g. "1001 Jane Doe" */
  label: string;
}

export const AdjustCreditFormSchema = z.object({
  creditPerFamily: optionalNonNegativeInteger,
  treatBeneficiaryWithoutDobAsAdult: z.boolean(),
  creditPerAdult: optionalNonNegativeInteger,
  creditPerChild: optionalNonNegativeInteger,
  description: z.string().trim().optional(),
});

export type IAdjustCreditFormInput = z.input<typeof AdjustCreditFormSchema>;
export type IAdjustCreditFormData = z.output<typeof AdjustCreditFormSchema>;

export const EMPTY_ADJUST_CREDIT_FORM_VALUES: IAdjustCreditFormInput = {
  creditPerFamily: 0,
  treatBeneficiaryWithoutDobAsAdult: false,
  creditPerAdult: 0,
  creditPerChild: 0,
  description: "",
};

/** Empty number fields give 0 credit */
export const toAdjustCreditInput = (
  values: IAdjustCreditFormData,
  baseId: number,
  familyHeadIds: number[] | null,
) => ({
  baseId,
  familyHeadIds,
  creditPerFamily: values.creditPerFamily ?? 0,
  creditPerAdult: values.creditPerAdult ?? 0,
  creditPerChild: values.creditPerChild ?? 0,
  treatBeneficiaryWithoutDobAsAdult: values.treatBeneficiaryWithoutDobAsAdult,
  description: values.description || undefined,
});

/** Saving is pointless if no credit is given */
export const givesCredit = (values: Partial<IAdjustCreditFormInput>) =>
  [values.creditPerFamily, values.creditPerAdult, values.creditPerChild].some(
    (value) => Number(value) > 0,
  );

/** E.g. "New cycle started Tuesday 15 December 2026" */
export const newCycleDescription = (date: Date = new Date()) =>
  i18next.t("newCycleStartedDate", "New cycle started {{date}}", {
    date: format(date, "EEEE d MMMM yyyy"),
  });
