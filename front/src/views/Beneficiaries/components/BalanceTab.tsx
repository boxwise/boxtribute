import { Box, Button, Text } from "@chakra-ui/react";
import SortableTable, { ISortableColumn } from "./SortableTable";
import { formatDisplayDate } from "./transformers";

export interface ITransaction {
  id: string;
  tokens?: number | null;
  count?: number | null;
  description?: string | null;
  createdOn: string;
  createdBy?: { name?: string | null } | null;
  product?: { name: string; gender?: string | null } | null;
}

interface IBalanceTabProps {
  beneficiaryId: string;
  currencyName: string;
  /** Number of tokens the beneficiary holds */
  balance: number;
  /** Transactions that gave tokens to the beneficiary */
  transactions: ITransaction[];
}

function BalanceTab({ beneficiaryId, currencyName, balance, transactions }: IBalanceTabProps) {
  const columns: ISortableColumn<ITransaction>[] = [
    {
      id: "tokens",
      header: `${currencyName} Given`,
      render: (transaction) => transaction.tokens,
      sortValue: (transaction) => transaction.tokens,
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
      header: "Given by",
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
        href={`${import.meta.env.FRONT_OLD_APP_BASE_URL}/?action=give&ids=${beneficiaryId}`}
        colorScheme="blue"
        borderRadius={0}
        mb={4}
      >
        Give {currencyName}
      </Button>
      <Text fontSize="xl" color="gray.500" mb={4}>
        Current balance:{" "}
        <Text as="span" color="red.500" fontWeight="bold">
          {balance}
        </Text>{" "}
        {currencyName}.
      </Text>
      <SortableTable
        testId="balance-table"
        columns={columns}
        rows={transactions}
        getRowId={(transaction) => transaction.id}
        defaultSort={{ columnId: "createdOn", descending: true }}
      />
    </Box>
  );
}

export default BalanceTab;
