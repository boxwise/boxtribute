import { Box, Button, Text, useDisclosure } from "@chakra-ui/react";
import { ColumnDef, createColumnHelper } from "@tanstack/react-table";
import { FilteringSortingTable } from "components/Table/Table";
import GiveCreditModal from "./GiveCreditModal";
import { IGiveCreditRecipient } from "./adjustCreditFormUtils";
import { formatDisplayDate } from "./transformers";
import { useTranslation } from "react-i18next";

export interface ITransaction {
  id: string;
  value?: number | null;
  amount?: number | null;
  description?: string | null;
  createdOn: string;
  createdBy?: { name?: string | null } | null;
  product?: { name: string; gender?: string | null } | null;
}

const columnHelper = createColumnHelper<ITransaction>();

interface IBalanceTabProps {
  baseId: string;
  /** The beneficiary's family, i.e. the family head, is given credit */
  recipient: IGiveCreditRecipient;
  currencyName: string;
  /** Number of tokens the beneficiary holds */
  balance: number;
  /** Transactions that gave tokens to the beneficiary */
  transactions: ITransaction[];
  /** Is called after credit was given */
  onCreditGiven?: () => void;
}

function BalanceTab({
  baseId,
  recipient,
  currencyName,
  balance,
  transactions,
  onCreditGiven,
}: IBalanceTabProps) {
  const { t } = useTranslation();
  const { isOpen, onOpen, onClose } = useDisclosure();

  const columns: ColumnDef<ITransaction, any>[] = [
    columnHelper.accessor((transaction) => transaction.value, {
      id: "tokens",
      header: t("currencyNameGiven", "{{currencyName}} Given", { currencyName }),
      cell: ({ row }) => row.original.value,
      meta: { isNumeric: true },
    }),
    columnHelper.accessor((transaction) => transaction.description, {
      id: "description",
      header: "Note",
      cell: ({ row }) => row.original.description,
    }),
    columnHelper.accessor((transaction) => transaction.createdBy?.name, {
      id: "createdBy",
      header: "Given by",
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
      <Button colorScheme="blue" borderRadius={0} mb={4} onClick={onOpen}>
        {t("giveCurrencyName", "Give {{currencyName}}", { currencyName })}
      </Button>
      <GiveCreditModal
        baseId={baseId}
        currencyName={currencyName}
        recipients={[recipient]}
        isOpen={isOpen}
        onClose={onClose}
        onDone={onCreditGiven}
      />
      <Text fontSize="xl" color="gray.500" mb={4}>
        {t("currentBalance", "Current balance:")}{" "}
        <Text as="span" color="red.500" fontWeight="bold">
          {balance}
        </Text>{" "}
        {currencyName}.
      </Text>
      <FilteringSortingTable
        testId="balance-table"
        columns={columns}
        tableData={transactions}
        initialState={{ sorting: [{ id: "createdOn", desc: true }] }}
      />
    </Box>
  );
}

export default BalanceTab;
