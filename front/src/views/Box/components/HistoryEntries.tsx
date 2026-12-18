import { ListItem, ListIcon, List, Stack, Flex, Text, Box } from "@chakra-ui/react";
import { ResultOf } from "gql.tada";
import { IconType } from "react-icons";
import { MdCheckCircle, MdSettings, MdHistory } from "react-icons/md";

import { HISTORY_FIELDS_FRAGMENT } from "queries/fragments";
import { prepareBoxHistoryEntryText } from "utils/helpers";
import { formatDateText } from "components/Table/Cells";
import { useTranslation } from "react-i18next";

interface IHistoryEntriesProps {
  data: ResultOf<typeof HISTORY_FIELDS_FRAGMENT>[];
  total: number | undefined;
}

function getHistoryIcon(changes: string): IconType {
  if (changes.includes("created")) {
    return MdSettings;
  }
  if (changes.includes("changed")) {
    return MdCheckCircle;
  }
  return MdHistory;
}

function formatDate(date: Date | string): string {
  return formatDateText(new Date(date));
}

function HistoryEntries({ data, total }: IHistoryEntriesProps) {
  const { t } = useTranslation();
  return (
    <Stack py={2} px={2} align="center">
      <Flex align="center" direction="column">
        <List spacing={1}>
          {data.slice(0, total).map((historyEntry) => (
            <ListItem
              key={historyEntry.id}
              data-testid={`history-${historyEntry.id}`}
              fontSize="sm"
              as="span"
              display="flex"
              alignItems="flex-start"
            >
              <ListIcon
                as={getHistoryIcon(historyEntry?.changes)}
                h={4}
                w={4}
                color="green.500"
                mt={1}
                mr={1}
                alignSelf="flex-start"
              />
              <Box>
                <Text>
                  <b>{historyEntry?.user?.name}</b>
                  {t("on", " on ")}
                  <b>{formatDate(historyEntry?.changeDate || "")}</b>{" "}
                  {prepareBoxHistoryEntryText(historyEntry?.changes)}
                </Text>
              </Box>
            </ListItem>
          ))}
        </List>
      </Flex>
    </Stack>
  );
}

export default HistoryEntries;
