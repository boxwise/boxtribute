import { Card, CardBody, CardHeader, Heading } from "@chakra-ui/react";
import i18next from "../../utils/i18n";

interface INoDataCardProps {
  header: string;
  message?: string;
}

export default function NoDataCard({
  header,
  message = i18next.t(
    "noDataAvailableAdjustSelectedFilters",
    "No data available (adjust selected filters).",
  ),
}: INoDataCardProps) {
  return (
    <Card>
      <CardHeader>
        <Heading size="md">{header}</Heading>
      </CardHeader>
      <CardBody>{message}</CardBody>
    </Card>
  );
}
