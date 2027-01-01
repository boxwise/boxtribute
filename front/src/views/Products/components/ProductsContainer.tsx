import { useSuspenseQuery } from "@apollo/client";
import { useNavigate } from "react-router-dom";
import { Badge, Button } from "@chakra-ui/react";
import { SelectColumnFilter, includesOneOfMultipleStringsFilterFn } from "components/Table/Filter";
import { useMemo } from "react";
import { CellContext, ColumnDef } from "@tanstack/react-table";
import { useAtomValue } from "jotai";
import {
  PRODUCT_BASIC_FIELDS_FRAGMENT,
  SIZE_RANGE_FIELDS_FRAGMENT,
} from "../../../../../graphql/fragments";
import { graphql } from "../../../../../graphql/graphql";
import { useTableConfig } from "hooks/useTableConfig";
import { useDisableOrDeleteProducts } from "hooks/useDisableOrDeleteProducts";
import { ProductRow, productsRawToTableDataTransformer, createOptions } from "./transformers";
import { selectedBaseIdAtom } from "stores/globalPreferenceStore";
import { DateCell, ProductWithSPCheckmarkCell } from "components/Table/Cells";
import ProductsTable from "./ProductsTable";
import DisableOrDeleteProductAlert from "./DisableOrDeleteProductAlert";
import { useTranslation } from "react-i18next";

export const PRODUCTS_QUERY = graphql(
  `
    query ProductsForProductsView($baseId: ID!) {
      products(baseId: $baseId, paginationInput: { first: 10000 }) {
        totalCount
        elements {
          ...ProductBasicFields
          standardProduct {
            id
          }
          sizeRange {
            ...SizeRangeFields
          }
          base {
            id
          }
          instockItemsCount
          transferItemsCount
          price
          comment
          inShop
          createdOn
          createdBy {
            id
            name
          }
          lastModifiedOn
          lastModifiedBy {
            id
            name
          }
        }
      }
    }
  `,
  [PRODUCT_BASIC_FIELDS_FRAGMENT, SIZE_RANGE_FIELDS_FRAGMENT],
);

function ProductsContainer() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const baseId = useAtomValue(selectedBaseIdAtom);
  const { disableStandardProductMutationLoading, handleDisableOrDeleteProduct } =
    useDisableOrDeleteProducts();

  const tableConfigKey = `bases/${baseId}/products`;
  const tableConfig = useTableConfig({
    tableConfigKey,
    defaultTableConfig: {
      columnFilters: [],
      sortBy: [{ id: "name", desc: false }],
      hiddenColumns: ["category", "inShop", "createdBy", "lastModifiedBy", "lastModified", "id"],
    },
  });

  const onRowClick = (productId: string, isStandard = false) => {
    const path = isStandard ? "edit/standard" : "edit";
    navigate(`/bases/${baseId}/products/${path}/${productId}`);
  };

  // fetch Products data
  const { data: productsRawData, error } = useSuspenseQuery(PRODUCTS_QUERY, {
    variables: { baseId },
  });

  const availableColumns: ColumnDef<ProductRow, any>[] = useMemo(
    () => [
      {
        header: "Name",
        accessorKey: "name",
        id: "name",
        meta: { Filter: SelectColumnFilter },
        filterFn: includesOneOfMultipleStringsFilterFn,
        cell: ProductWithSPCheckmarkCell,
        sortingFn: (rowA, rowB, columnId) => {
          const a = (rowA.getValue<string>(columnId) ?? "").toLowerCase();
          const b = (rowB.getValue<string>(columnId) ?? "").toLowerCase();
          return a.localeCompare(b);
        },
      },
      {
        header: "",
        id: "actionButton",
        enableColumnFilter: false,
        enableSorting: false,
        enableHiding: false,
        cell: ({ row }: CellContext<ProductRow, any>) => (
          <Button
            onClick={(e) => {
              e.stopPropagation();

              handleDisableOrDeleteProduct(
                row.original.isStandard ? "disable" : "delete",
                <DisableOrDeleteProductAlert
                  productName={row.original.name}
                  instockItemsCount={row.original.instockItemsCount!}
                  transferItemsCount={row.original.transferItemsCount!}
                  disableOrDelete={row.original.isStandard ? "disable" : "delete"}
                />,
                row.original.id,
                row.original.instockItemsCount,
                row.original.transferItemsCount,
              );
            }}
            size="sm"
            disabled={disableStandardProductMutationLoading}
            isLoading={disableStandardProductMutationLoading}
            bgColor={row.original.isStandard ? "gray.200" : "red.500"}
            _hover={{
              bgColor: row.original.isStandard ? "gray.100" : "red.300",
            }}
            color={row.original.isStandard ? "inherit" : "white"}
          >
            {row.original.isStandard ? t("disable", "Disable") : t("delete", "Delete")}
          </Button>
        ),
      },
      // category is used for grouping only (hidden via hiddenColumns)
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
        cell: ({ getValue }: CellContext<ProductRow, boolean | null | undefined>) =>
          getValue() && <Badge colorScheme="green">{t("yes", "Yes")}</Badge>,
      },
      {
        header: "Description",
        accessorKey: "comment",
        id: "comment",
        enableColumnFilter: false,
      },
      {
        header: t("lastModifiedOn", "Last Modified On"),
        accessorKey: "lastModified",
        id: "lastModified",
        cell: DateCell,
        enableColumnFilter: false,
        sortingFn: "datetime",
      },
      {
        header: t("lastModifiedBy", "Last Modified By"),
        accessorKey: "lastModifiedBy",
        id: "lastModifiedBy",
        meta: { Filter: SelectColumnFilter },
        filterFn: includesOneOfMultipleStringsFilterFn,
      },
      {
        header: "Created On",
        accessorKey: "created",
        id: "created",
        cell: DateCell,
        enableColumnFilter: false,
        sortingFn: "datetime",
      },
      {
        header: "Created By",
        accessorKey: "createdBy",
        id: "createdBy",
        meta: { Filter: SelectColumnFilter },
        filterFn: includesOneOfMultipleStringsFilterFn,
      },
    ],
    [disableStandardProductMutationLoading, handleDisableOrDeleteProduct, t],
  );

  if (error) throw error;

  const tableData = useMemo(
    () =>
      productsRawToTableDataTransformer(productsRawData).sort((a, b) =>
        a.category.localeCompare(b.category),
      ),
    [productsRawData],
  );

  const categoryOptions = useMemo(() => createOptions(tableData, "category"), [tableData]);

  const genderOptions = useMemo(() => createOptions(tableData, "gender"), [tableData]);

  const sizeRangeOptions = useMemo(() => createOptions(tableData, "sizeRange"), [tableData]);

  return (
    <>
      <ProductsTable
        tableConfig={tableConfig}
        tableData={tableData}
        columns={availableColumns}
        onRowClick={onRowClick}
        categoryOptions={categoryOptions}
        genderOptions={genderOptions}
        sizeRangeOptions={sizeRangeOptions}
      />
    </>
  );
}

export default ProductsContainer;
