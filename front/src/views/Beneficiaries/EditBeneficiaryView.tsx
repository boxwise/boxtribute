import { useMemo } from "react";
import { useApolloClient, useMutation, useQuery } from "@apollo/client";
import { Heading, Text } from "@chakra-ui/react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useAtomValue } from "jotai";
import { graphql } from "../../../../graphql/graphql";
import APILoadingIndicator from "components/APILoadingIndicator";
import { AlertWithoutAction } from "components/Alerts";
import { MobileBreadcrumbButton } from "components/BreadcrumbNavigation";
import { useNotification } from "hooks/useNotification";
import { selectedBaseIdAtom } from "stores/globalPreferenceStore";
import { REGISTER_SERVICES_FOR_BENEFICIARIES } from "./hooks/useBeneficiariesActions";
import {
  GENERIC_ERROR_MESSAGE,
  UPDATE_BENEFICIARY_MUTATION,
  evictBeneficiaryCaches,
  getBeneficiaryErrorMessage,
} from "./beneficiaryMutations";
import BeneficiaryForm from "./components/BeneficiaryForm";
import {
  GENDER_OPTIONS,
  IBeneficiaryFormData,
  IBeneficiaryFormInput,
  LANGUAGE_NAMES,
  toBeneficiaryUpdateInput,
} from "./components/beneficiaryFormUtils";
import { useBeneficiaryFormBase } from "./hooks/useBeneficiaryFormBase";
import { useTranslation } from "react-i18next";

export const BENEFICIARY_DETAILS_QUERY = graphql(`
  query BeneficiaryDetails($id: ID!) {
    beneficiary(id: $id) {
      id
      base {
        id
      }
      firstName
      lastName
      dateOfBirth
      age
      comment
      groupIdentifier
      gender
      languages
      tags {
        id
        name
        color
      }
      familyHead {
        id
      }
      familyMembers {
        id
        firstName
        lastName
        age
        gender
        groupIdentifier
        tags {
          id
          name
          color
        }
        comment
        lastModifiedOn
        deactivatedOn
        familyHead {
          id
        }
      }
      isVolunteer
      signed
      registered
      email
      phoneNumber
      customTextField1
      customTextField2
      customNumberField
      customDateField
      signature
      dateOfSignature
      balance
      transactions {
        id
        value
        amount
        description
        createdOn
        createdBy {
          name
        }
        product {
          name
          gender
        }
      }
      serviceUsages {
        service {
          name
        }
        usedOn
        registeredBy {
          name
        }
      }
    }
  }
`);

function EditBeneficiaryView() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { cache } = useApolloClient();
  const { createToast } = useNotification();
  const baseId = useAtomValue(selectedBaseIdAtom);
  const id = useParams<{ id: string }>().id!;
  const openPrivacyTab = (useLocation().state as { openPrivacyTab?: boolean } | null)
    ?.openPrivacyTab;
  const {
    loading: baseLoading,
    error: baseError,
    formBase,
    familyHeadOptions,
    tagOptions,
    serviceOptions,
  } = useBeneficiaryFormBase(baseId, id);
  const {
    data,
    loading: beneficiaryLoading,
    error: beneficiaryError,
    refetch,
  } = useQuery(BENEFICIARY_DETAILS_QUERY, {
    variables: { id },
    // Table actions (tags, family) change the beneficiary without updating this query's cache
    fetchPolicy: "network-only",
  });
  const [updateBeneficiary] = useMutation(UPDATE_BENEFICIARY_MUTATION);
  const [registerServices] = useMutation(REGISTER_SERVICES_FOR_BENEFICIARIES);
  const beneficiary = data?.beneficiary;

  const initialValues: IBeneficiaryFormInput | undefined = useMemo(() => {
    if (!beneficiary) return undefined;
    const familyHeadId = beneficiary.familyHead?.id;
    return {
      isHead: familyHeadId == null,
      // A deactivated family head is not offered, so the family group must be selected again
      familyHead: familyHeadOptions.find((option) => option.value === familyHeadId) ?? null,
      firstName: beneficiary.firstName,
      lastName: beneficiary.lastName,
      groupIdentifier: beneficiary.groupIdentifier,
      tags:
        beneficiary.tags?.map((tag) => ({ value: tag.id, label: tag.name, color: tag.color })) ??
        [],
      gender: GENDER_OPTIONS.find((option) => option.value === beneficiary.gender) ?? null,
      dateOfBirth: beneficiary.dateOfBirth?.slice(0, 10) ?? "",
      languages:
        beneficiary.languages?.map((language) => ({
          value: language,
          label: LANGUAGE_NAMES[language],
        })) ?? [],
      initialCredit: "",
      email: beneficiary.email ?? "",
      phoneNumber: beneficiary.phoneNumber ?? "",
      customTextField1: beneficiary.customTextField1 ?? "",
      customTextField2: beneficiary.customTextField2 ?? "",
      customNumberField: beneficiary.customNumberField ?? "",
      customDateField: beneficiary.customDateField?.slice(0, 10) ?? "",
      comment: beneficiary.comment ?? "",
      notRegistered: !beneficiary.registered,
      isVolunteer: beneficiary.isVolunteer,
    };
  }, [beneficiary, familyHeadOptions]);

  const onRegisterServices = async (serviceIds: string[]) => {
    try {
      const { data: result } = await registerServices({
        variables: { ids: [Number(id)], serviceIds: serviceIds.map(Number) },
      });
      const typename = result?.registerServicesForBeneficiaries?.__typename;
      if (typename !== "BeneficiariesServicesOperationResult") {
        createToast({ type: "error", message: getBeneficiaryErrorMessage(typename) });
        return;
      }
      createToast({
        type: "success",
        message: t(
          "theServicesWereSuccessfullyRegistered",
          "The services were successfully registered.",
        ),
      });
      try {
        await refetch();
      } catch {
        createToast({
          type: "warning",
          message: t(
            "servicesWereRegisteredButTheHistoryCould",
            "Services were registered, but the history could not be refreshed. Reload the page to update the history; do not register the services again.",
          ),
        });
      }
    } catch {
      createToast({ type: "error", message: GENERIC_ERROR_MESSAGE });
    }
  };

  if (baseLoading || beneficiaryLoading) return <APILoadingIndicator />;
  // Switching bases keeps the beneficiary id in the URL; never edit a person of another base
  if (beneficiary && beneficiary.base?.id !== baseId) {
    return (
      <AlertWithoutAction
        alertText={t(
          "thisBeneficiaryDoesNotBelongToThe",
          "This beneficiary does not belong to the selected base. Please go back to the list of beneficiaries.",
        )}
      />
    );
  }
  if (baseError || beneficiaryError || !formBase || !beneficiary || !initialValues) {
    return (
      <AlertWithoutAction
        alertText={t(
          "couldNotFetchTheBeneficiaryDataPleaseTry",
          "Could not fetch the beneficiary data! Please try reloading the page.",
        )}
      />
    );
  }

  const submit = async (values: IBeneficiaryFormData) => {
    try {
      const { data: result } = await updateBeneficiary({
        variables: { updateInput: toBeneficiaryUpdateInput(values, formBase, id) },
      });
      const typename = result?.updateBeneficiary?.__typename;
      if (typename !== "Beneficiary") {
        createToast({ type: "error", message: getBeneficiaryErrorMessage(typename) });
        return;
      }
      evictBeneficiaryCaches(cache, baseId, { broadcast: false });
      createToast({
        type: "success",
        message: t(
          "firstNameLastNameWasSuccessfullyUpdated",
          "{{firstName}} {{lastName}} was successfully updated.",
          { firstName: values.firstName, lastName: values.lastName },
        ),
      });
      navigate(`/bases/${baseId}/beneficiaries`);
    } catch {
      createToast({ type: "error", message: GENERIC_ERROR_MESSAGE });
    }
  };

  // Ages are given in days
  const titleDetails = [
    beneficiary.familyHead == null ? t("headOfHousehold", "Head of Household") : null,
    beneficiary.age == null ? null : Math.floor(beneficiary.age / 365.25),
    beneficiary.gender,
  ]
    .filter((part) => part != null && part !== "")
    .join(", ");

  return (
    <>
      <MobileBreadcrumbButton
        label={t("backToManageBeneficiaries", "Back to Manage Beneficiaries")}
        linkPath={`/bases/${baseId}/beneficiaries`}
      />
      <Heading mb={4} as="h2">
        <Text as="span" fontWeight="bold">
          {beneficiary.firstName} {beneficiary.lastName}
        </Text>
        {titleDetails && (
          <Text as="span" fontWeight="normal">
            {" "}
            ({titleDetails})
          </Text>
        )}
      </Heading>
      <BeneficiaryForm
        key={id}
        mode="edit"
        base={formBase}
        familyHeadOptions={familyHeadOptions}
        tagOptions={tagOptions}
        initialValues={initialValues}
        hasFamilyMembers={
          beneficiary.familyHead == null && (beneficiary.familyMembers?.length ?? 0) > 0
        }
        details={{
          beneficiaryId: id,
          familyHeadId: beneficiary.familyHead?.id,
          onCreditGiven: () => void refetch(),
          familyMembers: beneficiary.familyMembers ?? [],
          balance: beneficiary.balance ?? 0,
          transactions: beneficiary.transactions ?? [],
          serviceUsages: beneficiary.serviceUsages ?? [],
          serviceOptions,
          onRegisterServices: (serviceIds) => void onRegisterServices(serviceIds),
          isSigned: beneficiary.signed,
          signature: beneficiary.signature,
          dateOfSignature: beneficiary.dateOfSignature,
        }}
        openPrivacyTab={openPrivacyTab}
        onSubmit={submit}
      />
    </>
  );
}

export default EditBeneficiaryView;
