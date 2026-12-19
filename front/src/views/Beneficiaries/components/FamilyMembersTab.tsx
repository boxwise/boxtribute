import { chakra } from "@chakra-ui/react";
import { CellProps } from "react-table";
import { useNavigate } from "react-router-dom";
import { TagsCell } from "views/Boxes/components/TableCells";
import SortableTable, { ISortableColumn } from "./SortableTable";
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
  const columns: ISortableColumn<IFamilyMember>[] = [
    {
      id: "lastName",
      header: "Surname",
      render: (member) => name(member, member.lastName),
      sortValue: (member) => member.lastName,
    },
    {
      id: "firstName",
      header: "First name",
      render: (member) => name(member, member.firstName),
      sortValue: (member) => member.firstName,
    },
    {
      id: "gender",
      header: "Gender",
      render: (member) => member.gender,
      sortValue: (member) => member.gender,
    },
    {
      id: "age",
      header: "Age",
      render: (member) => formatAge(member.age),
      sortValue: (member) => member.age,
    },
    {
      id: "groupIdentifier",
      header: groupIdentifierLabel,
      render: (member) => member.groupIdentifier,
      sortValue: (member) => member.groupIdentifier,
    },
    {
      id: "tags",
      header: "Tags",
      render: (member) => <TagsCell {...({ value: member.tags ?? [] } as CellProps<any>)} />,
    },
    {
      id: "comment",
      header: "Comment",
      render: (member) => member.comment,
      sortValue: (member) => member.comment,
    },
    {
      id: "lastModifiedOn",
      header: t("lastModifiedOn2", "Last modified on"),
      render: (member) => formatDisplayDate(member.lastModifiedOn),
      sortValue: (member) => member.lastModifiedOn,
    },
  ];

  return (
    <SortableTable
      testId="family-members-table"
      columns={columns}
      rows={familyMembers}
      getRowId={(member) => member.id}
      defaultSort={{ columnId: "lastModifiedOn", descending: true }}
      onRowClick={(member) => navigate(`/bases/${baseId}/beneficiaries/${member.id}/edit`)}
    />
  );
}

export default FamilyMembersTab;
