import { Card, CardBody, CardHeader, Heading } from "@chakra-ui/react";

export const NO_DATA_MESSAGE = "No data available (adjust selected filters).";

interface INoDataCardProps {
  header: string;
  message?: string;
}

export default function NoDataCard({ header, message = NO_DATA_MESSAGE }: INoDataCardProps) {
  return (
    <Card>
      <CardHeader>
        <Heading size="md">{header}</Heading>
      </CardHeader>
      <CardBody>{message}</CardBody>
    </Card>
  );
}
