import { chakra } from "@chakra-ui/react";
import { ColumnDef, createColumnHelper } from "@tanstack/react-table";
import { useNavigate } from "react-router-dom";
import { TagsCell } from "views/Boxes/components/TableCells";
import { FilteringSortingTable } from "components/Table/Table";
import { formatAge, formatDisplayDate } from "./transformers";
import { useTranslation } from "react-i18next";

export interface IFamilyMember {
  id: string;
  firstName: string;
  lastName: string;
  gender?: string | null;
  /** In days */
  age?: number | null;
  groupIdentifier: string;
  tags?: { id: string; name: string; color?: string | null }[] | null;
  comment?: string | null;
  lastModifiedOn?: string | null;
  deactivatedOn?: string | null;
  familyHead?: { id: string } | null;
}

interface IFamilyMembersTabProps {
  baseId: string;
  groupIdentifierLabel: string;
  familyMembers: IFamilyMember[];
}

function FamilyMembersTab({ baseId, groupIdentifierLabel, familyMembers }: IFamilyMembersTabProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  // Family heads are highlighted
  const name = (member: IFamilyMember, value: string) => (
    <chakra.span fontWeight={member.familyHead == null ? "bold" : "normal"}>{value}</chakra.span>
  );
  const columnHelper = createColumnHelper<IFamilyMember>();
  const columns: ColumnDef<IFamilyMember, any>[] = [
    columnHelper.accessor((member) => member.lastName, {
      id: "lastName",
      header: "Surname",
      cell: ({ row }) => name(row.original, row.original.lastName),
    }),
    columnHelper.accessor((member) => member.firstName, {
      id: "firstName",
      header: "First name",
      cell: ({ row }) => name(row.original, row.original.firstName),
    }),
    columnHelper.accessor((member) => member.gender, {
      id: "gender",
      header: "Gender",
      cell: ({ row }) => row.original.gender,
    }),
    columnHelper.accessor((member) => member.age, {
      id: "age",
      header: "Age",
      cell: ({ row }) => formatAge(row.original.age),
    }),
    columnHelper.accessor((member) => member.groupIdentifier, {
      id: "groupIdentifier",
      header: groupIdentifierLabel,
      cell: ({ row }) => row.original.groupIdentifier,
    }),
    columnHelper.accessor((member) => member.tags ?? [], {
      id: "tags",
      header: "Tags",
      cell: TagsCell,
    }),
    columnHelper.accessor((member) => member.comment, {
      id: "comment",
      header: "Comment",
      cell: ({ row }) => row.original.comment,
    }),
    columnHelper.accessor((member) => member.lastModifiedOn, {
      id: "lastModifiedOn",
      header: t("lastModifiedOn2", "Last modified on"),
      cell: ({ row }) => formatDisplayDate(row.original.lastModifiedOn),
    }),
  ];

  return (
    <FilteringSortingTable
      testId="family-members-table"
      columns={columns}
      tableData={familyMembers}
      initialState={{ sorting: [{ id: "lastModifiedOn", desc: true }] }}
      onRowClick={(member) => navigate(`/bases/${baseId}/beneficiaries/${member.id}/edit`)}
      isRowClickable={(member) => member.deactivatedOn == null}
    />
  );
}

export default FamilyMembersTab;
