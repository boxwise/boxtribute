import { useMemo } from "react";
import { useQuery } from "@apollo/client";
import { graphql } from "../../../../../graphql/graphql";
import { TAG_OPTIONS_FRAGMENT } from "queries/fragments";
import { IDropdownOption } from "components/Form/SelectField";
import { IBeneficiaryFormBase } from "../components/beneficiaryFormUtils";

/** Base data shared by the create and the edit view of beneficiaries */
export const BASE_OPTIONS_FOR_BENEFICIARY_FORM_QUERY = graphql(
  `
    query BaseOptionsForBeneficiaryForm($baseId: ID!) {
      base(id: $baseId) {
        id
        organisation {
          id
          name
        }
        groupIdentifier
        freeshopCurrencyName
        services {
          id
          name
        }
        trackingRegisteredBeneficiariesEnabled
        beneficiariesAsVolunteersEnabled
        beneficiaryEmailEnabled
        beneficiaryPhoneEnabled
        beneficiaryCustomTextField1Enabled
        beneficiaryCustomTextField2Enabled
        beneficiaryCustomNumberFieldEnabled
        beneficiaryCustomDateFieldEnabled
        beneficiaryCustomTextField1Name
        beneficiaryCustomTextField2Name
        beneficiaryCustomNumberFieldName
        beneficiaryCustomDateFieldName
        familyHeads(filterInput: { deactivated: false }) {
          id
          firstName
          lastName
          groupIdentifier
        }
        tags(resourceType: Beneficiary) {
          ...TagOptions
        }
      }
    }
  `,
  [TAG_OPTIONS_FRAGMENT],
);

export function useBeneficiaryFormBase(baseId: string, excludedFamilyHeadId?: string) {
  const { data, loading, error } = useQuery(BASE_OPTIONS_FOR_BENEFICIARY_FORM_QUERY, {
    variables: { baseId },
    // Table actions (merge, detach, (de)activate) change the family heads without updating the cache
    fetchPolicy: "network-only",
  });
  const base = data?.base;

  const formBase: IBeneficiaryFormBase | undefined = useMemo(
    () => (base ? { ...base, organisationName: base.organisation.name } : undefined),
    [base],
  );
  const familyHeadOptions: IDropdownOption[] = useMemo(
    () =>
      (base?.familyHeads ?? [])
        .filter(({ id }) => id !== excludedFamilyHeadId)
        .map(({ id, firstName, lastName, groupIdentifier }) => ({
          value: id,
          label: `${groupIdentifier} ${firstName} ${lastName}`,
        }))
        .sort((a, b) => a.label.localeCompare(b.label)),
    [base?.familyHeads, excludedFamilyHeadId],
  );
  const tagOptions: IDropdownOption[] = useMemo(() => base?.tags ?? [], [base?.tags]);
  const serviceOptions: IDropdownOption[] = useMemo(
    () => (base?.services ?? []).map(({ id, name }) => ({ value: id, label: name })),
    [base?.services],
  );

  return { loading, error, formBase, familyHeadOptions, tagOptions, serviceOptions };
}
