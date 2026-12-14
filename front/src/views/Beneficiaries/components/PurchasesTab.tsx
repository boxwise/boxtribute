import { Box, Button } from "@chakra-ui/react";
import SortableTable, { ISortableColumn } from "./SortableTable";
import { ITransaction } from "./BalanceTab";
import { formatDisplayDate } from "./transformers";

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

function PurchasesTab({ beneficiaryId, currencyName, purchases }: IPurchasesTabProps) {
  const columns: ISortableColumn<ITransaction>[] = [
    {
      id: "product",
      header: "Product",
      render: productName,
      sortValue: productName,
    },
    {
      id: "count",
      header: "Amount",
      render: (transaction) => transaction.count,
      sortValue: (transaction) => transaction.count,
      isNumeric: true,
    },
    {
      id: "tokens",
      header: `${currencyName} Spent`,
      render: (transaction) => Math.abs(transaction.tokens ?? 0),
      sortValue: (transaction) => Math.abs(transaction.tokens ?? 0),
      isNumeric: true,
    },
    {
      id: "description",
      header: "Note",
      render: (transaction) => transaction.description,
      sortValue: (transaction) => transaction.description,
    },
    {
      id: "createdBy",
      header: "Checked out by",
      render: (transaction) => transaction.createdBy?.name,
      sortValue: (transaction) => transaction.createdBy?.name,
    },
    {
      id: "createdOn",
      header: "Date",
      render: (transaction) => formatDisplayDate(transaction.createdOn),
      sortValue: (transaction) => transaction.createdOn,
    },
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
        New Purchase
      </Button>
      <SortableTable
        testId="purchases-table"
        columns={columns}
        rows={purchases}
        getRowId={(transaction) => transaction.id}
        defaultSort={{ columnId: "createdOn", descending: true }}
      />
    </Box>
  );
}

export default PurchasesTab;
