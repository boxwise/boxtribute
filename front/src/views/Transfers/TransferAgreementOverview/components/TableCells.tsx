import { Button, chakra, Link, Stack, Tooltip, VStack } from "@chakra-ui/react";
import { Link as RouterLink } from "react-router-dom";
import { CellContext, Row } from "@tanstack/react-table";
import { BidirectionalIcon } from "components/Icon/Transfer/BidirectionalIcon";
import { ReceivingIcon } from "components/Icon/Transfer/ReceivingIcon";
import { SendingIcon } from "components/Icon/Transfer/SendingIcon";
import { TransferAgreements } from "queries/types";

export enum CanAcceptTransferAgreementState {
  CanAccept = "CanAccept",
}

export type IExtendedTransferAgreementState =
  TransferAgreements["state"] | CanAcceptTransferAgreementState;

type StatusCellProps = CellContext<any, any> & { onClick: (row: Row<any>) => void };

export function StatusCell({ onClick, getValue, row }: StatusCellProps) {
  const value = getValue();
  if (value === "UnderReview") {
    return (
      <Tooltip label="Waiting for response from partner">
        <chakra.span>Pending ...</chakra.span>
      </Tooltip>
    );
  }
  if (value === CanAcceptTransferAgreementState.CanAccept) {
    return (
      <Tooltip label="Click here to accept or reject the request!">
        <Button colorScheme="blue" onClick={() => onClick(row)}>
          Request Open
        </Button>
      </Tooltip>
    );
  }
  if (value === "Accepted") {
    return (
      <Tooltip label="Click here if you want to terminate the agreement!">
        <Button colorScheme="green" onClick={() => onClick(row)}>
          Accepted
        </Button>
      </Tooltip>
    );
  }
  if (value === "Rejected") {
    return (
      <Tooltip label="Click here if you want to retry!">
        <Button onClick={() => onClick(row)}>Declined</Button>
      </Tooltip>
    );
  }
  if (value === "Canceled" || value === "Expired") {
    return (
      <Tooltip label="Click here if you want to renew the agreement!">
        <Button onClick={() => onClick(row)}>Ended</Button>
      </Tooltip>
    );
  }
  return <>value</>;
}

export function ShipmentCell({ getValue }: CellContext<any, any>) {
  const value = getValue();
  return (
    <VStack align="start">
      {Object.values(value).map(({ name, count }) => (
        <Link textDecoration="underline" key={name} as={RouterLink} to="../shipments">
          {name} ({count})
        </Link>
      ))}
    </VStack>
  );
}

export function DirectionCell({ getValue }: CellContext<any, any>) {
  const value = getValue();
  if (value === "SendingTo") {
    return (
      <Stack isInline align="start">
        <SendingIcon />
        <chakra.span ml={1}>To</chakra.span>
      </Stack>
    );
  }
  if (value === "ReceivingFrom") {
    return (
      <Stack isInline align="start">
        <ReceivingIcon />
        <chakra.span ml={1}>From</chakra.span>
      </Stack>
    );
  }
  return (
    <Stack isInline align="start">
      <BidirectionalIcon />
      <chakra.span ml={1}>To / From</chakra.span>
    </Stack>
  );
}
