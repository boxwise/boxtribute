import { Language } from "./beneficiaryForm";

// Templates for Francais, العربية (Arabic), فارسی (Farsi), Somali and Italian will be added
export const PRIVACY_DECLARATION_TEMPLATES: Partial<Record<Language, string>> = {
  en: `## Information about privacy policies

{ORGANIZATION_NAME} wish to reassert you that we are protecting your private information, with reference to the new privacy policies that applies to EU/EES countries.

For refugees that receive aid/assistance/ from {ORGANIZATION_NAME} (clothes/shoes/food/other assistance or activities), the following information is retained:
- Name
- Age (date of birth)
- Nationality (in some cases)
- Address (e.g. container number in the refugee camp)
- Telephone number (in some cases)
- Email address (in some cases)
- Gender

You do on your own provide us with your personal information in conversation with representatives from {ORGANIZATION_NAME}. We need this information to ensure that you are part of our distribution and/or other services provided by the organisation, and to make sure that we have enough equipment for our beneficiaries.

{ORGANIZATION_NAME} does not share your personal information with other parties.

To access the mentioned services provided by {ORGANIZATION_NAME}, you must agree that we can continue to process and retain this information about you.

I, **{BENEFICIARY_FULL_NAME}**, agree that my personal information is stored and processed as described in the Privacy Policy of {ORGANIZATION_NAME}.

I also agree that my family's personal information is stored and processed as described above.
`,
};

export const PRIVACY_DECLARATION_LANGUAGE_NAMES: Partial<Record<Language, string>> = {
  en: "English",
};

export const RIGHT_TO_LEFT_LANGUAGES: Language[] = ["ar", "ckb", "fa", "ps", "prs", "ur"];

const escapeMarkdown = (text: string) => text.replace(/([\\`*_{}[\]()#+!|<>~-])/g, "\\$1");

/** Shown instead of the name of the beneficiary as long as it is unknown */
const MISSING_NAME = "\\*\\*\\*";

export const fillPrivacyDeclaration = (
  template: string,
  organisationName: string,
  beneficiaryFirstName: string,
  beneficiaryLastName: string,
) => {
  const fullName = `${beneficiaryFirstName.trim()} ${beneficiaryLastName.trim()}`.trim();
  return template
    .replaceAll("{ORGANIZATION_NAME}", () => escapeMarkdown(organisationName))
    .replaceAll("{BENEFICIARY_FULL_NAME}", () =>
      fullName ? escapeMarkdown(fullName) : MISSING_NAME,
    );
};
