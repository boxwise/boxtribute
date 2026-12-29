import { Box, Button } from "@chakra-ui/react";
import { ColumnDef, createColumnHelper } from "@tanstack/react-table";
import { FilteringSortingTable } from "components/Table/Table";
import { ITransaction } from "./BalanceTab";
import { formatDisplayDate } from "./transformers";
import { useTranslation } from "react-i18next";

interface IPurchasesTabProps {
  beneficiaryId: string;
  currencyName: string;
  /** Transactions with a product */
  purchases: ITransaction[];
}

const productName = (transaction: ITransaction) =>
  transaction.product
    ? `${transaction.product.name}${
        transaction.product.gender && transaction.product.gender !== "none"
          ? ` ${transaction.product.gender}`
          : ""
      }`
    : "";

const columnHelper = createColumnHelper<ITransaction>();

function PurchasesTab({ beneficiaryId, currencyName, purchases }: IPurchasesTabProps) {
  const { t } = useTranslation();
  const columns: ColumnDef<ITransaction, any>[] = [
    columnHelper.accessor(productName, {
      id: "product",
      header: "Product",
      cell: ({ row }) => productName(row.original),
    }),
    columnHelper.accessor((transaction) => transaction.amount, {
      id: "count",
      header: "Amount",
      cell: ({ row }) => row.original.amount,
      meta: { isNumeric: true },
    }),
    columnHelper.accessor((transaction) => Math.abs(transaction.value ?? 0), {
      id: "tokens",
      header: t("currencyNameSpent", "{{currencyName}} Spent", { currencyName }),
      cell: ({ row }) => Math.abs(row.original.value ?? 0),
      meta: { isNumeric: true },
    }),
    columnHelper.accessor((transaction) => transaction.description, {
      id: "description",
      header: "Note",
      cell: ({ row }) => row.original.description,
    }),
    columnHelper.accessor((transaction) => transaction.createdBy?.name, {
      id: "createdBy",
      header: t("checkedOutBy", "Checked out by"),
      cell: ({ row }) => row.original.createdBy?.name,
    }),
    columnHelper.accessor((transaction) => transaction.createdOn, {
      id: "createdOn",
      header: "Date",
      cell: ({ row }) => formatDisplayDate(row.original.createdOn),
    }),
  ];

  return (
    <Box>
      <Button
        as="a"
        href={`${import.meta.env.FRONT_OLD_APP_BASE_URL}/?action=check_out&people_id=${beneficiaryId}`}
        colorScheme="blue"
        borderRadius={0}
        mb={4}
      >
        {t("newPurchase", "New Purchase")}
      </Button>
      <FilteringSortingTable
        testId="purchases-table"
        columns={columns}
        tableData={purchases}
        initialState={{ sorting: [{ id: "createdOn", desc: true }] }}
      />
    </Box>
  );
}

export default PurchasesTab;
