import { Box, Button, Text, useDisclosure } from "@chakra-ui/react";
import SortableTable, { ISortableColumn } from "./SortableTable";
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

  const columns: ISortableColumn<ITransaction>[] = [
    {
      id: "tokens",
      header: t("currencyNameGiven", "{{currencyName}} Given", { currencyName }),
      render: (transaction) => transaction.value,
      sortValue: (transaction) => transaction.value,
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
