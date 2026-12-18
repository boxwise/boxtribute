import { useCallback, useEffect } from "react";
import { useLazyQuery, useMutation, useQuery } from "@apollo/client";
import { graphql } from "gql.tada";
import { Alert, AlertIcon, Center } from "@chakra-ui/react";
import { useErrorHandling } from "hooks/useErrorHandling";
import { useNotification } from "hooks/useNotification";
import APILoadingIndicator from "components/APILoadingIndicator";
import { useNavigate } from "react-router-dom";
import { useAtomValue } from "jotai";
import {
  BASE_ORG_FIELDS_FRAGMENT,
  SHIPMENT_FIELDS_FRAGMENT,
  TRANSFER_AGREEMENT_FIELDS_FRAGMENT,
} from "queries/fragments";
import { MobileBreadcrumbButton } from "components/BreadcrumbNavigation";
import CreateShipment, {
  IOrganisationBaseData,
  ICreateShipmentFormData,
} from "./components/CreateShipment";
import { useLoadAndSetGlobalPreferences } from "hooks/useLoadAndSetGlobalPreferences";
import { organisationAtom, selectedBaseIdAtom } from "stores/globalPreferenceStore";
import { useTranslation } from "react-i18next";

export const ALL_ACCEPTED_TRANSFER_AGREEMENTS_QUERY = graphql(
  `
    query AllAcceptedTransferAgreements($baseId: ID!) {
      base(id: $baseId) {
        ...BaseOrgFields
      }

      transferAgreements(states: Accepted) {
        ...TransferAgreementFields
      }
    }
  `,
  [BASE_ORG_FIELDS_FRAGMENT, TRANSFER_AGREEMENT_FIELDS_FRAGMENT],
);

export const ALL_BASES_OF_CURRENT_ORG_QUERY = graphql(`
  query AllBasesOfCurrentOrg($orgId: ID!) {
    organisation(id: $orgId) {
      id
      name
      bases {
        id
        name
      }
    }
  }
`);

export const CREATE_SHIPMENT_MUTATION = graphql(
  `
    mutation CreateShipment($sourceBaseId: Int!, $targetBaseId: Int!, $transferAgreementId: Int) {
      createShipment(
        creationInput: {
          sourceBaseId: $sourceBaseId
          targetBaseId: $targetBaseId
          transferAgreementId: $transferAgreementId
        }
      ) {
        ...ShipmentFields
      }
    }
  `,
  [SHIPMENT_FIELDS_FRAGMENT],
);

interface IAcceptedTransferAgreementsPartnerData extends IOrganisationBaseData {
  agreementId: string;
}

function CreateShipmentView() {
  const { t } = useTranslation();
  // Basics
  const navigate = useNavigate();
  const { triggerError } = useErrorHandling();
  const { createToast } = useNotification();
  const { isLoading: isGlobalStateLoading } = useLoadAndSetGlobalPreferences();
  const baseId = useAtomValue(selectedBaseIdAtom);
  const organisation = useAtomValue(organisationAtom);

  // Query Data for the Form
  const allAcceptedTransferAgreements = useQuery(ALL_ACCEPTED_TRANSFER_AGREEMENTS_QUERY, {
    variables: {
      baseId,
    },
  });

  // Mutation after form submission
  const [createShipmentMutation, createShipmentMutationState] = useMutation(
    CREATE_SHIPMENT_MUTATION,
    {
      update(cache, { data: returnedShipment }) {
        if (returnedShipment?.createShipment) {
          cache.modify({
            fields: {
              shipments(existingShipments = []) {
                const newShipmentRef = cache.writeFragment({
                  data: returnedShipment.createShipment!,
                  fragment: graphql(`
                    fragment NewShipment on Shipment {
                      id
                    }
                  `),
                });
                return existingShipments.concat(newShipmentRef);
              },
            },
          });
        }
      },
    },
  );

  // Prep data for Form
  const currentBase = allAcceptedTransferAgreements?.data?.base;
  const currentOrganisationName = currentBase?.organisation?.name;
  const currentOrganisationBase = currentBase?.name;
  const currentOrganisationId = organisation?.id;

  const [
    runAllBasesOfCurrentOrg,
    {
      loading: allBasesOfCurrentOrgLoading,
      error: allBasesOfCurrentOrgError,
      data: AllBasesOfCurrentOrg,
    },
  ] = useLazyQuery(ALL_BASES_OF_CURRENT_ORG_QUERY, {
    variables: {
      orgId: currentOrganisationId || "0",
    },
  });

  useEffect(() => {
    if (currentOrganisationId) runAllBasesOfCurrentOrg();
  }, [runAllBasesOfCurrentOrg, currentOrganisationId]);

  const currentOrganisationBases = AllBasesOfCurrentOrg?.organisation?.bases;

  const acceptedTransferAgreementsPartnerData =
    allAcceptedTransferAgreements.data?.transferAgreements
      ?.filter(
        // Either we are the sourceOrg of the agreement or the targetOrg in combination with a bidirectional agreement
        (agreement) =>
          agreement.sourceOrganisation.id === currentOrganisationId ||
          (agreement.targetOrganisation.id === currentOrganisationId &&
            agreement.type === "Bidirectional"),
      )
      .map((agreement) => {
        // transform the agreement data to organisation base data
        if (
          agreement.targetOrganisation.id === currentOrganisationId &&
          agreement.type === "Bidirectional"
        ) {
          return {
            id: agreement.sourceOrganisation.id,
            name: agreement.sourceOrganisation.name,
            bases: agreement.sourceBases,
            agreementId: agreement.id,
            agreementComment: agreement.comment,
          } as IAcceptedTransferAgreementsPartnerData;
        }
        return {
          id: agreement.targetOrganisation.id,
          name: agreement.targetOrganisation.name,
          bases: agreement.targetBases,
          agreementId: agreement.id,
          agreementComment: agreement.comment,
        } as IAcceptedTransferAgreementsPartnerData;
      });

  const partnerOrganisationBaseData = acceptedTransferAgreementsPartnerData
    ?.map(
      (agreement) =>
        // transform the agreement data to organisation base data
        ({
          id: agreement.id,
          name: agreement.name,
          bases: agreement.bases,
          agreement: agreement.comment,
        }) as IOrganisationBaseData,
    )
    .reduce((accumulator, currentOrg) => {
      // Merge options. If there are multiple transfer agreements this step is necessary
      const existingOrganisation = accumulator.find((org) => org.id === currentOrg.id);
      if (existingOrganisation) {
        existingOrganisation.bases = [
          ...existingOrganisation.bases,
          ...currentOrg.bases.filter(
            (base) => !existingOrganisation.bases.some((b) => b.id === base.id),
          ),
        ];
      } else {
        accumulator.push(currentOrg);
      }
      return accumulator;
    }, [] as IOrganisationBaseData[]);

  // Handle Submission
  const onSubmitCreateShipmentForm = useCallback(
    (createShipmentFormData: ICreateShipmentFormData) => {
      // Find the possible agreement Ids for the partner base
      // Or ignore this and return an empty array if this is an intra-org shipment between bases of the same organization.
      const agreementIds: Array<string> =
        createShipmentFormData.shipmentTarget === "currentOrg"
          ? []
          : acceptedTransferAgreementsPartnerData
              ?.filter((org) =>
                org.bases.some((base) => base.id === createShipmentFormData.receivingBase.value),
              )
              .map((org) => org.agreementId) || [];

      if (agreementIds.length === 0 && createShipmentFormData.shipmentTarget === "partners") {
        triggerError({
          message: t(
            "errorWhileTryingToCreateANewShipment",
            "Error while trying to create a new shipment",
          ),
        });
      } else {
        createShipmentMutation({
          variables: {
            // This is just a hack since it is possible that multiple agreements exist for the same base
            transferAgreementId: parseInt(agreementIds[0], 10),
            sourceBaseId: parseInt(baseId, 10),
            targetBaseId: parseInt(createShipmentFormData.receivingBase.value, 10),
          },
        })
          .then((mutationResult) => {
            if (mutationResult.errors) {
              triggerError({
                message: t(
                  "errorWhileTryingToCreateANewShipment2",
                  "Error while trying to create a new shipment!",
                ),
              });
            } else {
              const shipmentId = mutationResult.data?.createShipment?.id;
              createToast({
                title: t("transferShipmentId", "Transfer Shipment {{shipmentId}}", { shipmentId }),
                type: "success",
                message: t(
                  "successfullyCreatedANewShipment",
                  "Successfully created a new shipment",
                ),
              });

              navigate(`/bases/${baseId}/transfers/shipments/${shipmentId}`);
            }
          })
          .catch((err) => {
            triggerError({
              message: t(
                "errorWhileTryingToCreateANewShipment2",
                "Error while trying to create a new shipment!",
              ),
              statusCode: err.code,
            });
          });
      }
    },
    [
      acceptedTransferAgreementsPartnerData,
      triggerError,
      createShipmentMutation,
      baseId,
      createToast,
      navigate,
      t,
    ],
  );

  // Handle Loading State
  if (allBasesOfCurrentOrgLoading || allAcceptedTransferAgreements.loading || isGlobalStateLoading)
    return <APILoadingIndicator />;

  const noAcceptedAgreements = allAcceptedTransferAgreements.data?.transferAgreements.length === 0;
  const noPartnerOrgBaseData =
    !partnerOrganisationBaseData || partnerOrganisationBaseData.length === 0;

  if (allBasesOfCurrentOrgError || allAcceptedTransferAgreements.error)
    return (
      <Alert status="error">
        <AlertIcon />
        {t(
          "couldNotFetchOrganisationAndBaseData",
          "Could not fetch Organisation and Base data! Please try reloading the page.",
        )}
      </Alert>
    );

  return (
    <>
      <MobileBreadcrumbButton
        label={t("backToManageShipments", "Back to Manage Shipments")}
        linkPath=".."
      />
      <Center>
        <CreateShipment
          isLoading={createShipmentMutationState.loading}
          currentOrganisationId={currentOrganisationId || ""}
          currentOrganisationName={currentOrganisationName || ""}
          currentOrganisationBase={currentOrganisationBase || ""}
          currentOrganisationBases={currentOrganisationBases || []}
          organisationBaseData={partnerOrganisationBaseData || []}
          onSubmit={onSubmitCreateShipmentForm}
          noAcceptedAgreements={noAcceptedAgreements || noPartnerOrgBaseData}
        />
      </Center>
    </>
  );
}

export default CreateShipmentView;
