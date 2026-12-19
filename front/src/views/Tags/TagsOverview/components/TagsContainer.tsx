import { useSuspenseQuery } from "@apollo/client";
import { useNavigate } from "react-router-dom";
import {
  includesOneOfMultipleStringsFilterFn,
  SelectColumnFilter,
} from "components/Table/v8/Filter";
import { useMemo } from "react";
import { ColumnDef, Row } from "@tanstack/react-table";
import { useAtomValue } from "jotai";
import { useTableConfig } from "hooks/useTableConfig";
import { selectedBaseIdAtom } from "stores/globalPreferenceStore";
import { graphql, ResultOf, VariablesOf } from "../../../../../../graphql/graphql";
import { TAG_BASIC_FIELDS_FRAGMENT } from "queries/fragments";
import { TagRow, tagsRawToTableDataTransformer } from "./transformers";
import { Tag, TagLabel } from "@chakra-ui/react";
import { colorIsBright } from "utils/helpers";
import { Style } from "victory";
import { TagsTable } from "./TagsTable";
import { DateCellV8 } from "components/Table/v8/Cells";
import { useTranslation } from "react-i18next";

export const TAGS_QUERY = graphql(
  `
    query TagsForTagsView($baseId: ID!) {
      base(id: $baseId) {
        id
        tags {
          taggedResources {
            ... on Beneficiary {
              id
            }
            ... on Box {
              labelIdentifier
            }
          }
          ...TagBasicFields
        }
      }
    }
  `,
  [TAG_BASIC_FIELDS_FRAGMENT],
);

export const TAG_QUERY = graphql(
  `
    query TagForUpdateTagView($tagId: ID!) {
      tag(id: $tagId) {
        ...TagBasicFields
      }
    }
  `,
  [TAG_BASIC_FIELDS_FRAGMENT],
);

export type TagsForTagsContainerVariables = VariablesOf<typeof TAGS_QUERY>;

export type TagsQuery = ResultOf<typeof TAGS_QUERY>;

// Sort dates ascending, placing null/undefined values at the end.
function nullableDateSortingFn(rowA: Row<TagRow>, rowB: Row<TagRow>, columnId: string) {
  const a = rowA.getValue<Date | null | undefined>(columnId);
  const b = rowB.getValue<Date | null | undefined>(columnId);
  if (!a && !b) return 0;
  if (!a) return 1;
  if (!b) return -1;
  return a.getTime() - b.getTime();
}

export function TagsContainer() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const baseId = useAtomValue(selectedBaseIdAtom);

  const tableConfigKey = `bases/${baseId}/tags`;
  const tableConfig = useTableConfig({
    tableConfigKey,
    defaultTableConfig: {
      columnFilters: [],
      sortBy: [{ id: "lastUsedOn", desc: true }],
      hiddenColumns: ["createdOn", "lastModifiedOn"],
    },
  });

  const onRowClick = (tagId: string) => {
    navigate(`/bases/${baseId}/tags/${tagId}`);
  };

  // fetch Tags data
  const { data: tagsRawData, error } = useSuspenseQuery(TAGS_QUERY, {
    variables: { baseId },
  });

  const availableColumns: ColumnDef<TagRow, any>[] = useMemo(
    () => [
      {
        header: "Name",
        accessorKey: "name",
        id: "name",
        cell: ({ row }) => (
          <Tag
            bg={Style.toTransformString(row.original.color)}
            color={colorIsBright(row.original.color) ? "black" : "white"}
          >
            <TagLabel>{row.original.name}</TagLabel>
          </Tag>
        ),
        meta: { Filter: SelectColumnFilter },
        filterFn: includesOneOfMultipleStringsFilterFn,
        sortingFn: (rowA, rowB, columnId) => {
          const a = String(rowA.getValue(columnId)).toLowerCase();
          const b = String(rowB.getValue(columnId)).toLowerCase();
          return a.localeCompare(b);
        },
      },
      {
        header: t("applyTo2", "Apply to"),
        accessorKey: "application",
        id: "application",
        meta: { Filter: SelectColumnFilter },
        filterFn: includesOneOfMultipleStringsFilterFn,
      },
      {
        header: "Description",
        accessorKey: "description",
        id: "description",
      },
      {
        header: "Items Tagged",
        accessorKey: "totalTaggedItemsCount",
        id: "totalTaggedItemsCount",
        enableColumnFilter: false,
      },
      {
        header: "Created On",
        accessorKey: "createdOn",
        id: "createdOn",
        cell: DateCellV8,
        sortingFn: nullableDateSortingFn,
      },
      {
        header: t("lastModifiedOn", "Last Modified On"),
        accessorKey: "lastModifiedOn",
        id: "lastModifiedOn",
        cell: DateCellV8,
        sortingFn: nullableDateSortingFn,
      },
      {
        header: t("lastUsedOn", "Last Used On"),
        accessorKey: "lastUsedOn",
        id: "lastUsedOn",
        cell: DateCellV8,
        sortingFn: nullableDateSortingFn,
      },
    ],
    [t],
  );

  if (error) throw error;

  return (
    <TagsTable
      tableConfig={tableConfig}
      tableData={tagsRawToTableDataTransformer(tagsRawData)}
      columns={availableColumns}
      onRowClick={onRowClick}
    />
  );
}
