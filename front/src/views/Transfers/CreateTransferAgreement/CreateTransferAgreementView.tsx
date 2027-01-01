import { useMutation, useQuery } from "@apollo/client";
import { graphql } from "gql.tada";
import { Alert, AlertIcon, Box, Center } from "@chakra-ui/react";
import { useErrorHandling } from "hooks/useErrorHandling";
import { useNotification } from "hooks/useNotification";
import APILoadingIndicator from "components/APILoadingIndicator";
import { useNavigate } from "react-router-dom";
import { useAtomValue } from "jotai/react";
import { TRANSFER_AGREEMENT_FIELDS_FRAGMENT } from "queries/fragments";
import { MobileBreadcrumbButton } from "components/BreadcrumbNavigation";
import CreateTransferAgreement, {
  IBasesForOrganisationData,
  ITransferAgreementFormData,
} from "./components/CreateTransferAgreement";
import { ALL_ACCEPTED_TRANSFER_AGREEMENTS_QUERY } from "../CreateShipment/CreateShipmentView";
import { useLoadAndSetGlobalPreferences } from "hooks/useLoadAndSetGlobalPreferences";
import {
  availableBasesAtom,
  organisationAtom,
  selectedBaseIdAtom,
} from "stores/globalPreferenceStore";
import { useTranslation } from "react-i18next";

export const ALL_ORGS_AND_BASES_QUERY = graphql(`
  query AllOrganisationsAndBases {
    organisations {
      id
      name
      bases {
        id
        name
      }
    }
  }
`);

export const CREATE_AGREEMENT_MUTATION = graphql(
  `
    mutation CreateTransferAgreement(
      $initiatingOrganisationId: Int!
      $partnerOrganisationId: Int!
      $type: TransferAgreementType!
      $validFrom: Date
      $validUntil: Date
      $initiatingOrganisationBaseIds: [Int!]!
      $partnerOrganisationBaseIds: [Int!]
      $comment: String
    ) {
      createTransferAgreement(
        creationInput: {
          initiatingOrganisationId: $initiatingOrganisationId
          partnerOrganisationId: $partnerOrganisationId
          type: $type
          validFrom: $validFrom
          validUntil: $validUntil
          initiatingOrganisationBaseIds: $initiatingOrganisationBaseIds
          partnerOrganisationBaseIds: $partnerOrganisationBaseIds
          comment: $comment
        }
      ) {
        ...TransferAgreementFields
      }
    }
  `,
  [TRANSFER_AGREEMENT_FIELDS_FRAGMENT],
);

function CreateTransferAgreementView() {
  const { t } = useTranslation();
  // Basics
  const navigate = useNavigate();
  const { triggerError } = useErrorHandling();
  const { createToast } = useNotification();
  const { isLoading: isGlobalStateLoading } = useLoadAndSetGlobalPreferences();
  const baseId = useAtomValue(selectedBaseIdAtom);
  const organisation = useAtomValue(organisationAtom);
  const availableBases = useAtomValue(availableBasesAtom);

  // Query Data for the Form
  const allFormOptions = useQuery(ALL_ORGS_AND_BASES_QUERY, {});

  // Mutation after form submission
  const [createTransferAgreementMutation, createTransferAgreementMutationState] = useMutation(
    CREATE_AGREEMENT_MUTATION,
    {
      update(cache, { data: returnedTransferAgreement }) {
        if (returnedTransferAgreement?.createTransferAgreement) {
          cache.modify({
            fields: {
              transferAgreements(existingTransferAgreements = []) {
                const newTransferAgreementRef = cache.writeFragment({
                  data: returnedTransferAgreement.createTransferAgreement!,
                  fragment: graphql(`
                    fragment NewTransferAgreement on TransferAgreement {
                      id
                      type
                      state
                    }
                  `),
                });
                return existingTransferAgreements.concat(newTransferAgreementRef);
              },
            },
          });

          const createdTransferAgreementId = returnedTransferAgreement?.createTransferAgreement.id;

          const existingAcceptedTransferAgreementsData = cache.readQuery({
            query: ALL_ACCEPTED_TRANSFER_AGREEMENTS_QUERY,
            variables: { baseId },
          });

          const index = existingAcceptedTransferAgreementsData?.transferAgreements.findIndex(
            (a) => a.id === createdTransferAgreementId,
          );

          if (
            index !== undefined &&
            index > -1 &&
            existingAcceptedTransferAgreementsData?.transferAgreements
          ) {
            existingAcceptedTransferAgreementsData?.transferAgreements.splice(index, 1);

            cache.writeQuery({
              query: ALL_ACCEPTED_TRANSFER_AGREEMENTS_QUERY,
              variables: { baseId },
              data: {
                transferAgreements: existingAcceptedTransferAgreementsData?.transferAgreements,
                base: null,
              },
            });
          }
        }
      },
    },
  );

  // Prep data for Form
  const allOrgsAndTheirBases = allFormOptions.data?.organisations;

  // When boxtribute god logs in without predefined organisation id, use organisation id 1
  const userCurrentOrganisationId = organisation?.id ?? "1";

  const currentOrganisation = allOrgsAndTheirBases?.find(
    (organisation) => organisation.id === userCurrentOrganisationId,
  );

  // Filter bases where the user is not authorized
  const currentOrganisationAuthorizedBases = {
    ...currentOrganisation,
    bases: availableBases,
  } as IBasesForOrganisationData;

  // Filter out organisations without active bases
  const partnerOrganisationsWithTheirBasesData = allOrgsAndTheirBases?.filter(
    (org) => org.id !== organisation?.id && (org.bases?.length || 0) > 0,
  );

  // Handle Submission
  const onSubmitCreateAgreementForm = (createTransferAgreementData: ITransferAgreementFormData) => {
    const currentOrgBaseIds = createTransferAgreementData?.currentOrganisationSelectedBases?.map(
      (base) => parseInt(base.value, 10),
    );

    const partnerBaseIds = createTransferAgreementData?.partnerOrganisationSelectedBases?.map(
      (base) => parseInt(base.value, 10),
    );

    createTransferAgreementMutation({
      variables: {
        initiatingOrganisationId: parseInt(userCurrentOrganisationId, 10),
        partnerOrganisationId: parseInt(createTransferAgreementData.partnerOrganisation.value, 10),
        type: "Bidirectional",
        validFrom: createTransferAgreementData?.validFrom,
        validUntil: createTransferAgreementData?.validUntil,
        initiatingOrganisationBaseIds: currentOrgBaseIds,
        partnerOrganisationBaseIds: partnerBaseIds,
        comment: createTransferAgreementData.comment,
      },
    })
      .then((mutationResult) => {
        if (mutationResult.errors) {
          triggerError({
            message: t(
              "errorWhileTryingToCreateTransfer",
              "Error while trying to create transfer agreement",
            ),
          });
        } else {
          createToast({
            title: t("transferAgreementVal", "Transfer Agreement {{val}}", {
              val: mutationResult.data?.createTransferAgreement?.id,
            }),
            type: "success",
            message: t(
              "successfullyCreatedATransferAgreement",
              "Successfully created a transfer agreement",
            ),
          });

          navigate(`/bases/${baseId}/transfers/agreements`);
        }
      })
      .catch((err) => {
        triggerError({
          message: t("yourChangesCouldNotBeSaved", "Your changes could not be saved!"),
          statusCode: err.code,
        });
      });
  };

  // Handle Loading State
  if (
    allFormOptions.loading ||
    createTransferAgreementMutationState.loading ||
    isGlobalStateLoading
  ) {
    return <APILoadingIndicator />;
  }

  if (allOrgsAndTheirBases === undefined) {
    return (
      <Alert status="error">
        <AlertIcon />
        {t(
          "couldNotFetchOrganisationAndBaseData",
          "Could not fetch Organisation and Base data! Please try reloading the page.",
        )}
      </Alert>
    );
  }

  return (
    <>
      <MobileBreadcrumbButton
        label={t("backToManageNetwork", "Back to Manage Network")}
        linkPath=".."
      />
      {createTransferAgreementMutationState.error &&
        createTransferAgreementMutationState.error.graphQLErrors.some(
          (error: any) =>
            error.extensions?.code === "BAD_USER_INPUT" &&
            error.extensions?.description.includes("An identical agreement already exists"),
        ) && (
          <Box mx={1} my={1}>
            {" "}
            <Alert status="error">
              <AlertIcon />
              {t(
                "cantLinkNewPartnerAnActiveIdentical",
                "Can’t link new partner, an active identical agreement exists.",
              )}
            </Alert>
          </Box>
        )}
      <Center>
        <CreateTransferAgreement
          currentOrganisation={currentOrganisationAuthorizedBases}
          partnerOrganisationsWithTheirBasesData={
            partnerOrganisationsWithTheirBasesData as unknown as IBasesForOrganisationData[]
          }
          onSubmitCreateTransferAgreementForm={onSubmitCreateAgreementForm}
        />
      </Center>
    </>
  );
}

export default CreateTransferAgreementView;
