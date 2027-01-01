import { useMemo } from "react";
import { useSuspenseQuery } from "@apollo/client";
import { Heading } from "@chakra-ui/react";
import { ColumnDef } from "@tanstack/react-table";
import { useAtomValue } from "jotai";
import { graphql } from "../../../../graphql/graphql";
import { TAG_BASIC_FIELDS_FRAGMENT } from "queries/fragments";
import { selectedBaseIdAtom } from "stores/globalPreferenceStore";
import { useTableConfig } from "hooks/useTableConfig";
import { tagToDropdownOptionsTransformer } from "utils/transformers";
import { TagsCell } from "views/Boxes/components/TableCells";
import { BeneficiaryRow } from "./components/types";
import { AgeCell, BeneficiaryDateCell, FirstNameCell, SurnameCell } from "./components/TableCells";
import BeneficiariesTable from "./components/BeneficiariesTable";
import { useBeneficiariesViewUrlState } from "./hooks/useBeneficiariesViewUrlState";
import { BreadcrumbNavigation } from "components/BreadcrumbNavigation";
import { useTranslation } from "react-i18next";

export const BENEFICIARY_ROW_FIELDS_FRAGMENT = graphql(`
  fragment BeneficiaryRowFields on BeneficiaryRow @_unmask {
    id
    firstName
    lastName
    gender
    age
    familyHeadId
    familyHeadLastName
    groupIdentifier
    balance
    tagIds
    comment
    lastActiveOn
    createdOn
    email
    phoneNumber
    customTextField1
    customTextField2
    customNumberField
    customDateField
    soonToBeDeactivated
    signed
  }
`);

export const BENEFICIARIES_FOR_BENEFICIARIESVIEW_QUERY = graphql(
  `
    query BeneficiariesForBeneficiariesView($baseId: Int!, $options: BeneficiaryRowOptions) {
      beneficiaryRows(baseId: $baseId, options: $options) {
        totalNumberOfBeneficiaries
        page {
          ...BeneficiaryRowFields
        }
      }
    }
  `,
  [BENEFICIARY_ROW_FIELDS_FRAGMENT],
);

export const EXPORT_BENEFICIARY_ROWS_TO_CSV_QUERY = graphql(`
  query ExportBeneficiaryRowsToCsv($baseId: Int!, $filters: FilterBeneficiaryInput) {
    exportBeneficiaryRowsToCsv(baseId: $baseId, filters: $filters)
  }
`);

export const OPTIONS_FOR_BENEFICIARIESVIEW_QUERY = graphql(
  `
    query OptionsForBeneficiariesView($baseId: ID!) {
      base(id: $baseId) {
        id
        tags(resourceType: Beneficiary) {
          ...TagBasicFields
        }
        services {
          id
          name
        }
        freeshopCurrencyName
        groupIdentifier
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
      }
    }
  `,
  [TAG_BASIC_FIELDS_FRAGMENT],
);

const FALLBACK_FIELD_NAME = "n/a";

// The other columns are shown by default. Columns of fields that are disabled for the base do not exist.
const DEFAULT_HIDDEN_COLUMNS = [
  "lastActiveOn",
  "createdOn",
  "email",
  "phoneNumber",
  "customTextField1",
  "customTextField2",
  "customNumberField",
  "customDateField",
];

function Beneficiaries() {
  const { t } = useTranslation();
  const baseId = useAtomValue(selectedBaseIdAtom);
  const tableConfigKey = `bases/${baseId}/beneficiaries`;

  // Tab, filters, sorting and pages are derived from the URL
  const urlState = useBeneficiariesViewUrlState();

  // Fetch the options of the base and the filter options causing the suspense.
  const { data } = useSuspenseQuery(OPTIONS_FOR_BENEFICIARIESVIEW_QUERY, {
    variables: { baseId },
  });
  const base = data.base;

  const columns = useMemo<ColumnDef<BeneficiaryRow, any>[]>(
    () => [
      { header: "Surname", accessorKey: "lastName", id: "lastName", cell: SurnameCell },
      { header: "First name", accessorKey: "firstName", id: "firstName", cell: FirstNameCell },
      { header: "Gender", accessorKey: "gender", id: "gender" },
      { header: "Age", accessorKey: "age", id: "age", cell: AgeCell },
      {
        header: base?.groupIdentifier ?? "Group",
        accessorKey: "groupIdentifier",
        id: "groupIdentifier",
      },
      { header: base?.freeshopCurrencyName ?? "Tokens", accessorKey: "balance", id: "tokens" },
      { header: "Tags", accessorKey: "tags", id: "tags", cell: TagsCell, enableSorting: false },
      { header: "Comment", accessorKey: "comment", id: "comment", enableSorting: false },
      {
        header: "Last active",
        accessorKey: "lastActiveOn",
        id: "lastActiveOn",
        cell: BeneficiaryDateCell,
      },
      {
        header: "Created on",
        accessorKey: "createdOn",
        id: "createdOn",
        cell: BeneficiaryDateCell,
      },
      ...(base?.beneficiaryEmailEnabled
        ? [{ header: "Email", accessorKey: "email", id: "email" }]
        : []),
      ...(base?.beneficiaryPhoneEnabled
        ? [{ header: "Phone", accessorKey: "phoneNumber", id: "phoneNumber" }]
        : []),
      ...(base?.beneficiaryCustomTextField1Enabled
        ? [
            {
              header: base.beneficiaryCustomTextField1Name ?? FALLBACK_FIELD_NAME,
              accessorKey: "customTextField1",
              id: "customTextField1",
            },
          ]
        : []),
      ...(base?.beneficiaryCustomTextField2Enabled
        ? [
            {
              header: base.beneficiaryCustomTextField2Name ?? FALLBACK_FIELD_NAME,
              accessorKey: "customTextField2",
              id: "customTextField2",
            },
          ]
        : []),
      ...(base?.beneficiaryCustomNumberFieldEnabled
        ? [
            {
              header: base.beneficiaryCustomNumberFieldName ?? FALLBACK_FIELD_NAME,
              accessorKey: "customNumberField",
              id: "customNumberField",
              enableSorting: false,
            },
          ]
        : []),
      ...(base?.beneficiaryCustomDateFieldEnabled
        ? [
            {
              header: base.beneficiaryCustomDateFieldName ?? FALLBACK_FIELD_NAME,
              accessorKey: "customDateField",
              id: "customDateField",
              cell: BeneficiaryDateCell,
              enableSorting: false,
            },
          ]
        : []),
    ],
    [base],
  );

  // Only the hidden columns are kept here (in memory); the rest of the table state is in the URL.
  const tableConfig = useTableConfig({
    tableConfigKey,
    defaultTableConfig: {
      hiddenColumns: DEFAULT_HIDDEN_COLUMNS,
    },
  });

  const tags = useMemo(() => base?.tags ?? [], [base?.tags]);
  const tagOptions = useMemo(() => tagToDropdownOptionsTransformer(tags), [tags]);
  const serviceOptions = useMemo(
    () => (base?.services ?? []).map(({ id, name }) => ({ label: name, value: id })),
    [base?.services],
  );

  return (
    <>
      <BreadcrumbNavigation items={[{ label: t("manageBeneficiaries", "Manage Beneficiaries") }]} />
      <Heading fontWeight="bold" mb={4} as="h2">
        {t("manageBeneficiaries", "Manage Beneficiaries")}
      </Heading>
      <BeneficiariesTable
        baseId={baseId}
        currencyName={base?.freeshopCurrencyName || "Tokens"}
        urlState={urlState}
        tableConfig={tableConfig}
        columns={columns}
        tags={tags}
        tagOptions={tagOptions}
        serviceOptions={serviceOptions}
      />
    </>
  );
}

export default Beneficiaries;
