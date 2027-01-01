import { useQuery } from "@apollo/client";
import { Button, Badge } from "@chakra-ui/react";
import { TableSkeleton } from "components/Skeletons";
import { SelectColumnFilter, includesOneOfMultipleStringsFilterFn } from "components/Table/Filter";
import { useTableConfig } from "hooks/useTableConfig";
import { useCallback, useMemo } from "react";
import { FaCheckCircle } from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import { CellContext, ColumnDef } from "@tanstack/react-table";
import { useAtomValue } from "jotai";

import {
  SIZE_RANGE_FIELDS_FRAGMENT,
  STANDARD_PRODUCT_BASIC_FIELDS_FRAGMENT,
} from "../../../../../graphql/fragments";
import { graphql } from "../../../../../graphql/graphql";
import { selectedBaseIdAtom } from "stores/globalPreferenceStore";
import {
  StandardProductRow,
  standardProductsRawDataToTableDataTransformer,
  createOptions,
} from "./transformers";
import StandardProductsTable from "./StandardProductsTable";
import { DateCell } from "components/Table/Cells";
import { useDisableOrDeleteProducts } from "../../../hooks/useDisableOrDeleteProducts";
import DisableOrDeleteProductAlert from "./DisableOrDeleteProductAlert";
import { useTranslation } from "react-i18next";

export const STANDARD_PRODUCTS_FOR_PRODUCTVIEW_QUERY = graphql(
  `
    query StandardProductsForProductsView($baseId: ID!) {
      standardProducts(baseId: $baseId) {
        __typename
        ... on StandardProductPage {
          totalCount
          elements {
            ...StandardProductBasicFields
            sizeRange {
              ...SizeRangeFields
            }
            instantiation {
              id
              instockItemsCount
              transferItemsCount
              price
              inShop
              comment
              createdOn
              createdBy {
                id
                name
              }
              deletedOn
            }
            version
          }
        }
      }
    }
  `,
  [STANDARD_PRODUCT_BASIC_FIELDS_FRAGMENT, SIZE_RANGE_FIELDS_FRAGMENT],
);

function StandardProductsContainer() {
  const { t } = useTranslation();
  const baseId = useAtomValue(selectedBaseIdAtom);
  const navigate = useNavigate();
  const { disableStandardProductMutationLoading, handleDisableOrDeleteProduct } =
    useDisableOrDeleteProducts();

  const tableConfigKey = `bases/${baseId}/standardproducts`;
  const tableConfig = useTableConfig({
    tableConfigKey,
    defaultTableConfig: {
      columnFilters: [],
      sortBy: [
        { id: "enabled", desc: false },
        { id: "name", desc: false },
      ],
      hiddenColumns: [
        "category",
        "price",
        "inShop",
        "comment",
        "version",
        "enabledOn",
        "enabledBy",
        "disabledOn",
        "id",
      ],
    },
  });

  // fetch Standard Products data
  const {
    loading: isStandardProductsQueryLoading,
    data: standardProductsRawData,
    error,
  } = useQuery(STANDARD_PRODUCTS_FOR_PRODUCTVIEW_QUERY, { variables: { baseId } });

  const handleEnableProduct = useCallback(
    (standardProductId: string) =>
      navigate(`/bases/${baseId}/products/enable/${standardProductId}`),
    [navigate, baseId],
  );

  const availableColumns: ColumnDef<StandardProductRow, any>[] = useMemo(
    () => [
      {
        header: "Enabled",
        accessorKey: "enabled",
        id: "enabled",
        enableColumnFilter: false,
        meta: { globallySearchable: false },
        sortingFn: (rowA, rowB, columnId) => {
          const a = rowA.getValue<boolean>(columnId);
          const b = rowB.getValue<boolean>(columnId);
          return a === b ? 0 : a ? -1 : 1;
        },
        cell: ({ getValue }: CellContext<StandardProductRow, boolean>) => (
          <>{getValue() && <FaCheckCircle style={{ margin: "auto" }} color="#659A7E" />}</>
        ),
      },
      {
        header: "",
        id: "actionButton",
        enableColumnFilter: false,
        enableSorting: false,
        enableHiding: false,
        cell: ({ row }: CellContext<StandardProductRow, any>) => (
          <>
            {row.original.enabled ? (
              <Button
                onClick={() =>
                  handleDisableOrDeleteProduct(
                    "disable",
                    <DisableOrDeleteProductAlert
                      productName={row.original.name}
                      instockItemsCount={row.original.instockItemsCount!}
                      transferItemsCount={row.original.transferItemsCount!}
                      disableOrDelete="disable"
                    />,
                    row.original.instantiationId,
                    row.original.instockItemsCount,
                    row.original.transferItemsCount,
                  )
                }
                size="sm"
                disabled={disableStandardProductMutationLoading}
                isLoading={disableStandardProductMutationLoading}
              >
                {t("disable", "Disable")}
              </Button>
            ) : (
              <Button
                color="white"
                bg="green.500"
                onClick={() => handleEnableProduct(row.original.id)}
                size="sm"
              >
                {t("enable", "Enable")}
              </Button>
            )}
          </>
        ),
      },
      {
        header: "Name",
        accessorKey: "name",
        id: "name",
        meta: { Filter: SelectColumnFilter },
        filterFn: includesOneOfMultipleStringsFilterFn,
      },
      // "category" kept in columns array for groupBy, hidden via hiddenColumns
      {
        header: "Category",
        accessorKey: "category",
        id: "category",
        meta: { Filter: SelectColumnFilter },
        filterFn: includesOneOfMultipleStringsFilterFn,
        enableHiding: false,
      },
      {
        header: "Gender",
        accessorKey: "gender",
        id: "gender",
        meta: { Filter: SelectColumnFilter },
        filterFn: includesOneOfMultipleStringsFilterFn,
      },
      {
        header: "Size Range",
        accessorKey: "sizeRange",
        id: "sizeRange",
        meta: { Filter: SelectColumnFilter },
        filterFn: includesOneOfMultipleStringsFilterFn,
      },
      {
        header: t("itemsInUse", "Items in Use"),
        accessorKey: "inUseItemsCount",
        id: "inUseItemsCount",
        enableColumnFilter: false,
      },
      {
        header: "Price",
        accessorKey: "price",
        id: "price",
        enableColumnFilter: false,
      },
      {
        header: t("inShop", "In Shop?"),
        accessorKey: "inShop",
        id: "inShop",
        enableColumnFilter: false,
        meta: { globallySearchable: false },
        sortingFn: (rowA, rowB, columnId) => {
          const a = rowA.getValue<boolean | null | undefined>(columnId);
          const b = rowB.getValue<boolean | null | undefined>(columnId);
          return a === b ? 0 : a ? -1 : 1;
        },
        cell: ({ getValue }: CellContext<StandardProductRow, boolean | null | undefined>) =>
          getValue() && <Badge colorScheme="green">{t("yes", "Yes")}</Badge>,
      },
      {
        header: "Description",
        accessorKey: "comment",
        id: "comment",
        enableColumnFilter: false,
      },
      {
        header: "Version",
        accessorKey: "version",
        id: "version",
        enableColumnFilter: false,
      },
      {
        header: "Enabled On",
        accessorKey: "enabledOn",
        id: "enabledOn",
        enableColumnFilter: false,
        cell: DateCell,
      },
      {
        header: "Enabled By",
        accessorKey: "enabledBy",
        id: "enabledBy",
        meta: { Filter: SelectColumnFilter },
        filterFn: includesOneOfMultipleStringsFilterFn,
      },
      {
        header: "Disabled On",
        accessorKey: "disabledOn",
        id: "disabledOn",
        enableColumnFilter: false,
        cell: DateCell,
      },
    ],
    [disableStandardProductMutationLoading, handleDisableOrDeleteProduct, handleEnableProduct, t],
  );

  if (error) throw error;

  const tableData = useMemo(
    () =>
      standardProductsRawData
        ? standardProductsRawDataToTableDataTransformer(standardProductsRawData).sort((a, b) =>
            a.category.localeCompare(b.category),
          )
        : [],
    [standardProductsRawData],
  );

  const categoryOptions = useMemo(() => createOptions(tableData, "category"), [tableData]);

  const genderOptions = useMemo(() => createOptions(tableData, "gender"), [tableData]);

  const sizeRangeOptions = useMemo(() => createOptions(tableData, "sizeRange"), [tableData]);

  if (!standardProductsRawData || isStandardProductsQueryLoading) return <TableSkeleton />;

  return (
    <StandardProductsTable
      tableConfig={tableConfig}
      tableData={tableData}
      columns={availableColumns}
      categoryOptions={categoryOptions}
      genderOptions={genderOptions}
      sizeRangeOptions={sizeRangeOptions}
    />
  );
}

export default StandardProductsContainer;
