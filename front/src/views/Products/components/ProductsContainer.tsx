import { useSuspenseQuery } from "@apollo/client";
import { useNavigate } from "react-router-dom";
import { Badge, Button } from "@chakra-ui/react";
import { SelectColumnFilter } from "components/Table/Filter";
import { useMemo } from "react";
import { Column, CellProps } from "react-table";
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

  const availableColumns: Column<ProductRow>[] = useMemo(
    () => [
      {
        Header: "Name",
        accessor: "name",
        id: "name",
        Filter: SelectColumnFilter,
        filter: "includesOneOfMultipleStrings",
        Cell: ProductWithSPCheckmarkCell,
        sortType: (rowA, rowB) => {
          const a = (rowA.values.name ?? "").toLowerCase();
          const b = (rowB.values.name ?? "").toLowerCase();
          return a.localeCompare(b);
        },
      },
      {
        Header: "",
        id: "actionButton",
        disableFilters: true,
        disableSortBy: true,
        Cell: ({ row }: CellProps<ProductRow, any>) => (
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
        Header: "Category",
        accessor: "category",
        id: "category",
        Filter: SelectColumnFilter,
        filter: "includesOneOfMultipleStrings",
      },
      {
        Header: "Gender",
        accessor: "gender",
        id: "gender",
        Filter: SelectColumnFilter,
        filter: "includesOneOfMultipleStrings",
      },
      {
        Header: "Size Range",
        accessor: "sizeRange",
        id: "sizeRange",
        Filter: SelectColumnFilter,
        filter: "includesOneOfMultipleStrings",
      },
      {
        Header: t("itemsInUse", "Items in Use"),
        accessor: "inUseItemsCount",
        id: "inUseItemsCount",
        disableFilters: true,
      },
      {
        Header: "Price",
        accessor: "price",
        id: "price",
        disableFilters: true,
      },
      {
        Header: t("inShop", "In Shop?"),
        accessor: "inShop",
        id: "inShop",
        disableFilters: true,
        sortType: (rowA, rowB) => {
          const a = rowA.values.inShop;
          const b = rowB.values.inShop;
          return a === b ? 0 : a ? -1 : 1;
        },
        Cell: ({ value }: CellProps<ProductRow, boolean>) =>
          value && <Badge colorScheme="green">{t("yes", "Yes")}</Badge>,
      },
      {
        Header: "Description",
        accessor: "comment",
        id: "comment",
        disableFilters: true,
      },
      {
        Header: t("lastModifiedOn", "Last Modified On"),
        accessor: "lastModified",
        id: "lastModified",
        Cell: DateCell,
        disableFilters: true,
        sortType: "datetime",
      },
      {
        Header: t("lastModifiedBy", "Last Modified By"),
        accessor: "lastModifiedBy",
        id: "lastModifiedBy",
        Filter: SelectColumnFilter,
        filter: "includesOneOfMultipleStrings",
      },
      {
        Header: "Created On",
        accessor: "created",
        id: "created",
        Cell: DateCell,
        disableFilters: true,
        sortType: "datetime",
      },
      {
        Header: "Created By",
        accessor: "createdBy",
        id: "createdBy",
        Filter: SelectColumnFilter,
        filter: "includesOneOfMultipleStrings",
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
