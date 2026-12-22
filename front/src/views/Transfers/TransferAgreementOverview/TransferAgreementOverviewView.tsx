import { useCallback, useMemo, useState } from "react";
import { useMutation, useQuery } from "@apollo/client";
import {
  Alert,
  AlertIcon,
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  Button,
  Heading,
  Stack,
  useDisclosure,
} from "@chakra-ui/react";
import { Link } from "react-router-dom";
import { useAtomValue } from "jotai";
import { TRANSFER_AGREEMENT_FIELDS_FRAGMENT } from "queries/fragments";
import { graphql, ResultOf } from "../../../../../graphql/graphql";
import { AddIcon, ChevronRightIcon } from "@chakra-ui/icons";
import { BreadcrumbNavigationSkeleton, TableSkeleton } from "components/Skeletons";
import { Row, ColumnDef } from "@tanstack/react-table";
import { useErrorHandling } from "hooks/useErrorHandling";
import { useNotification } from "hooks/useNotification";
import { FilteringSortingTable } from "components/Table/v8/Table";
import {
  SelectColumnFilter,
  includesOneOfMultipleStringsFilterFn,
} from "components/Table/v8/Filter";
import {
  CanAcceptTransferAgreementState,
  DirectionCell,
  IExtendedTransferAgreementState,
  ShipmentCell,
  StatusCell,
} from "./components/TableCells";
import TransferAgreementsOverlay from "./components/TransferAgreementOverlay";
import { ALL_ACCEPTED_TRANSFER_AGREEMENTS_QUERY } from "../CreateShipment/CreateShipmentView";
import {
  organisationAtom,
  availableBasesAtom,
  selectedBaseIdAtom,
  selectedBaseAtom,
} from "stores/globalPreferenceStore";
import { TransferAgreements } from "queries/types";
import { useLoadAndSetGlobalPreferences } from "hooks/useLoadAndSetGlobalPreferences";

export interface IAcceptedTransferAgreement {
  transferAgreements: TransferAgreements;
}

export const ALL_TRANSFER_AGREEMENTS_QUERY = graphql(
  `
    query TransferAgreements {
      transferAgreements(states: [Accepted, UnderReview, Rejected, Canceled, Expired]) {
        ...TransferAgreementFields
      }
    }
  `,
  [TRANSFER_AGREEMENT_FIELDS_FRAGMENT],
);

export const ACCEPT_TRANSFER_AGREEMENT = graphql(
  `
    mutation AcceptTransferAgreement($id: ID!) {
      acceptTransferAgreement(id: $id) {
        ...TransferAgreementFields
      }
    }
  `,
  [TRANSFER_AGREEMENT_FIELDS_FRAGMENT],
);

export const REJECT_TRANSFER_AGREEMENT = graphql(
  `
    mutation RejectTransferAgreement($id: ID!) {
      rejectTransferAgreement(id: $id) {
        ...TransferAgreementFields
      }
    }
  `,
  [TRANSFER_AGREEMENT_FIELDS_FRAGMENT],
);

export const CANCEL_TRANSFER_AGREEMENT = graphql(
  `
    mutation CancelTransferAgreement($id: ID!) {
      cancelTransferAgreement(id: $id) {
        ...TransferAgreementFields
      }
    }
  `,
  [TRANSFER_AGREEMENT_FIELDS_FRAGMENT],
);

interface IShipmentBase {
  __typename?: "Base";
  id: string;
  name: string;
  count?: number;
}

function TransferAgreementOverviewView() {
  const { triggerError } = useErrorHandling();
  const { createToast } = useNotification();
  const { isLoading: isGlobalStateLoading } = useLoadAndSetGlobalPreferences();
  const baseId = useAtomValue(selectedBaseIdAtom);
  const organisation = useAtomValue(organisationAtom);
  const availableBases = useAtomValue(availableBasesAtom);
  const selectedBase = useAtomValue(selectedBaseAtom);
  const orgName = organisation?.name;
  const baseName = selectedBase?.name;

  const { isOpen, onClose, onOpen } = useDisclosure();
  // State to pass Data from a row to the Overlay
  const [transferAgreementOverlayData, setTransferAgreementOverlayData] = useState({});

  // callback function triggered when a state button is clicked.
  const openTransferAgreementOverlay = useCallback(
    ({ original: cellData }: Row<any>) => {
      setTransferAgreementOverlayData(cellData);
      onOpen();
    },
    [onOpen, setTransferAgreementOverlayData],
  );

  // Mutations for transfer agreement actions
  const [acceptTransferAgreementMutation, acceptTransferAgreementMutationStatus] = useMutation(
    ACCEPT_TRANSFER_AGREEMENT,
    {
      update(cache, { data: returnedTransferAgreement }) {
        if (returnedTransferAgreement?.acceptTransferAgreement) {
          const acceptedTransferAgreement = returnedTransferAgreement?.acceptTransferAgreement;

          const existingAcceptedTransferAgreementsData = cache.readQuery<
            ResultOf<typeof ALL_ACCEPTED_TRANSFER_AGREEMENTS_QUERY>
          >({
            query: ALL_ACCEPTED_TRANSFER_AGREEMENTS_QUERY,
            variables: { baseId },
          });

          if (existingAcceptedTransferAgreementsData?.transferAgreements) {
            const updatedTransferAgreements = [
              ...(existingAcceptedTransferAgreementsData.transferAgreements || []), // Use existing array or an empty array
              acceptedTransferAgreement,
            ];

            cache.writeQuery({
              query: ALL_ACCEPTED_TRANSFER_AGREEMENTS_QUERY,
              variables: { baseId },
              data: {
                transferAgreements: updatedTransferAgreements,
                base: null,
              },
            });
          } else {
            cache.writeQuery({
              query: ALL_ACCEPTED_TRANSFER_AGREEMENTS_QUERY,
              variables: { baseId },
              data: {
                transferAgreements: [acceptedTransferAgreement],
                base: null,
              },
            });
          }
        }
      },
    },
  );

  const [rejectTransferAgreementMutation, rejectTransferAgreementMutationStatus] =
    useMutation(REJECT_TRANSFER_AGREEMENT);

  const [cancelTransferAgreementMutation, cancelTransferAgreementMutationStatus] = useMutation(
    CANCEL_TRANSFER_AGREEMENT,
    {
      update(cache, { data: returnedTransferAgreement }) {
        if (returnedTransferAgreement?.cancelTransferAgreement) {
          const cancelledTransferAgreementId =
            returnedTransferAgreement?.cancelTransferAgreement.id;

          const existingAcceptedTransferAgreementsData = cache.readQuery<
            ResultOf<typeof ALL_ACCEPTED_TRANSFER_AGREEMENTS_QUERY>
          >({
            query: ALL_ACCEPTED_TRANSFER_AGREEMENTS_QUERY,
            variables: { baseId },
          });

          const index = existingAcceptedTransferAgreementsData?.transferAgreements.findIndex(
            (a) => a.id === cancelledTransferAgreementId,
          );

          if (index !== undefined && index > -1) {
            existingAcceptedTransferAgreementsData?.transferAgreements.splice(index, 1);

            cache.writeQuery({
              query: ALL_ACCEPTED_TRANSFER_AGREEMENTS_QUERY,
              variables: {
                baseId,
              },
              data: {
                transferAgreements: existingAcceptedTransferAgreementsData?.transferAgreements,
                base: existingAcceptedTransferAgreementsData?.base,
              },
            });
          }
        }
      },
    },
  );

  const isLoadingFromMutation =
    acceptTransferAgreementMutationStatus.loading ||
    rejectTransferAgreementMutationStatus.loading ||
    cancelTransferAgreementMutationStatus.loading;

  // transfer agreement actions in the different modals
  const handleTransferAgreement = useCallback(
    (mutation, kind) => (id) => {
      mutation({
        variables: { id },
      })
        .then((res) => {
          if (!res?.errors) {
            onClose();
            createToast({
              type: "success",
              message: `Successfully ${kind}ed the transfer agreement.`,
            });
          } else {
            triggerError({ message: `Could not ${kind} the transfer agreement.` });
          }
        })
        .catch(() => {
          triggerError({ message: `Could not ${kind} the transfer agreement.` });
        });
    },
    [onClose, createToast, triggerError],
  );

  const onAccept = handleTransferAgreement(acceptTransferAgreementMutation, "accept");
  const onReject = handleTransferAgreement(rejectTransferAgreementMutation, "reject");
  const onCancel = handleTransferAgreement(cancelTransferAgreementMutation, "cancel");

  // fetch agreements data
  const { loading, error, data } = useQuery(ALL_TRANSFER_AGREEMENTS_QUERY, {
    // returns cache first, but syncs with server in background
    fetchPolicy: "cache-and-network",
  });

  // transform agreements data for UI
  const graphqlToTableTransformer = (
    transferAgreementQueryResult?: ResultOf<typeof ALL_TRANSFER_AGREEMENTS_QUERY>,
  ) =>
    transferAgreementQueryResult?.transferAgreements.map((element) => {
      if (organisation) {
        const currentOrgId = parseInt(organisation?.id, 10);
        const sourceOrgId = parseInt(element.sourceOrganisation.id, 10);
        const targetOrgId = parseInt(element.targetOrganisation.id, 10);

        const agreementRow = {
          id: element.id,
          direction: "Bidirectional",
          partnerOrg: element.targetOrganisation.name,
          partnerBases: [] as string[],
          state: element.state as IExtendedTransferAgreementState,
          shipments: {},
          comment: element.comment,
          validUntil: element.validUntil
            ? new Intl.DateTimeFormat().format(new Date(element.validUntil))
            : "",
          requestedOn: new Intl.DateTimeFormat().format(new Date(element.requestedOn)),
          requestedBy: element.requestedBy.name,
        };

        if (element.type === "Bidirectional") {
          // We can do both
          agreementRow.direction = "Bidirectional";
          if (currentOrgId === sourceOrgId) {
            agreementRow.partnerOrg = element.targetOrganisation.name;
            agreementRow.partnerBases = element.targetBases?.map((base) => base.name) ?? [];
          } else if (currentOrgId === targetOrgId) {
            agreementRow.partnerOrg = element.sourceOrganisation.name;
            agreementRow.partnerBases = element.sourceBases?.map((base) => base.name) ?? [];
          }
        } else if (currentOrgId === sourceOrgId) {
          // we are can only send stock to the partner
          agreementRow.direction = "SendingTo";
          agreementRow.partnerOrg = element.targetOrganisation.name;
        } else if (currentOrgId === targetOrgId) {
          // we are can only receive items from the partner
          agreementRow.direction = "ReceivingFrom";
          agreementRow.partnerOrg = element.sourceOrganisation.name;
        }

        // The initiating Org is not always the sourceOrg. Therefore, we need to do this complex if statement
        if (
          element.state === "UnderReview" &&
          ((currentOrgId === targetOrgId &&
            (element.type === "Bidirectional" || element.type === "SendingTo")) ||
            (currentOrgId === sourceOrgId && element.type === "ReceivingFrom"))
        ) {
          // You can accept this agreement if it is UnderReview and the partnerOrg created it
          agreementRow.state = CanAcceptTransferAgreementState.CanAccept;
        }

        // prepare shipment data
        const shipmentsTmp = [] as IShipmentBase[];
        element.shipments.forEach((shipment) => {
          if (
            (shipment.state === "Preparing" ||
              shipment.state === "Sent" ||
              shipment.state === "Receiving") &&
            availableBases !== undefined
          ) {
            if (
              shipment.targetBase != null &&
              availableBases.findIndex(({ id }) => shipment.targetBase?.id === id) === -1
            ) {
              shipmentsTmp.push(shipment.targetBase);
            } else if (
              shipment.sourceBase != null &&
              availableBases.findIndex(({ id }) => shipment.sourceBase?.id === id) === -1
            ) {
              shipmentsTmp.push(shipment.sourceBase);
            }
          }
        });

        agreementRow.shipments = shipmentsTmp.reduce((acc, { id, name }) => {
          const count = acc[id] ? acc[id].count + 1 : 1;
          acc[id] = { id, name, count };
          return acc;
        }, {});

        return agreementRow;
      }
      return undefined;
    }) || [];

  // Define columns
  const columns = useMemo<ColumnDef<any, any>[]>(
    () => [
      {
        header: "",
        accessorKey: "direction",
        cell: DirectionCell,
        meta: { Filter: SelectColumnFilter },
        filterFn: includesOneOfMultipleStringsFilterFn,
      },
      {
        header: "Partner",
        accessorKey: "partnerOrg",
        enableColumnFilter: false,
      },
      {
        header: "Status",
        accessorKey: "state",
        cell: (props) => <StatusCell onClick={openTransferAgreementOverlay} {...props} />,
        meta: { Filter: SelectColumnFilter },
        filterFn: includesOneOfMultipleStringsFilterFn,
      },
      {
        header: "Shipments",
        accessorKey: "shipments",
        enableColumnFilter: false,
        cell: ShipmentCell,
      },
      {
        header: "Comments",
        accessorKey: "comment",
        enableColumnFilter: false,
      },
      {
        header: "Valid Until",
        accessorKey: "validUntil",
        enableColumnFilter: false,
      },
    ],
    [openTransferAgreementOverlay],
  );

  // error and loading handling
  let transferAgreementTable;
  if (error) {
    transferAgreementTable = (
      <Alert status="error" data-testid="ErrorAlert">
        <AlertIcon />
        Could not fetch transfer agreement data! Please try reloading the page.
      </Alert>
    );
  } else if (loading || isGlobalStateLoading) {
    transferAgreementTable = <TableSkeleton />;
  } else {
    transferAgreementTable = (
      <FilteringSortingTable
        columns={columns}
        tableData={graphqlToTableTransformer(data)}
        initialState={{
          sorting: [{ id: "partnerOrg", desc: false }],
        }}
      />
    );
  }

  return (
    <>
      {isGlobalStateLoading ? (
        <BreadcrumbNavigationSkeleton />
      ) : (
        <Breadcrumb separator={<ChevronRightIcon />} fontSize="md" mb={4}>
          <BreadcrumbItem>
            <BreadcrumbLink as={Link} to="#">
              {orgName}
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbItem>
            <BreadcrumbLink as={Link} to="#">
              {baseName}
            </BreadcrumbLink>
          </BreadcrumbItem>
          {[{ label: "Aid Transfers" }, { label: "My Network" }].map((item) => (
            <BreadcrumbItem key={`breadcrumb${item.label}`}>{item.label}</BreadcrumbItem>
          ))}
        </Breadcrumb>
      )}
      <Heading fontWeight="bold" mb={4} as="h2">
        My Transfer Network
      </Heading>
      <Stack direction="row" my={4} spacing={4}>
        <Link to="create">
          <Button leftIcon={<AddIcon />} borderRadius="0">
            Link New Partner
          </Button>
        </Link>
      </Stack>
      {transferAgreementTable}

      <TransferAgreementsOverlay
        isOpen={isOpen}
        isLoading={isLoadingFromMutation}
        transferAgreementOverlayData={transferAgreementOverlayData}
        onClose={onClose}
        onAccept={onAccept}
        onReject={onReject}
        onCancel={onCancel}
      />
    </>
  );
}

export default TransferAgreementOverviewView;
