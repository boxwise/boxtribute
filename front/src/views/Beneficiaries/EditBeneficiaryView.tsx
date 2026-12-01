import { useMemo } from "react";
import { useApolloClient, useMutation, useQuery } from "@apollo/client";
import { Heading } from "@chakra-ui/react";
import { useNavigate, useParams } from "react-router-dom";
import { useAtomValue } from "jotai";
import { graphql } from "../../../../graphql/graphql";
import APILoadingIndicator from "components/APILoadingIndicator";
import { AlertWithoutAction } from "components/Alerts";
import { useNotification } from "hooks/useNotification";
import { selectedBaseIdAtom } from "stores/globalPreferenceStore";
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
} from "./components/beneficiaryForm";
import { useBeneficiaryFormBase } from "./hooks/useBeneficiaryFormBase";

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
      }
      isVolunteer
      registered
      email
      phoneNumber
      customTextField1
      customTextField2
      customNumberField
      customDateField
    }
  }
`);

function EditBeneficiaryView() {
  const navigate = useNavigate();
  const { cache } = useApolloClient();
  const { createToast } = useNotification();
  const baseId = useAtomValue(selectedBaseIdAtom);
  const id = useParams<{ id: string }>().id!;
  const {
    loading: baseLoading,
    error: baseError,
    formBase,
    familyHeadOptions,
    tagOptions,
  } = useBeneficiaryFormBase(baseId, id);
  const {
    data,
    loading: beneficiaryLoading,
    error: beneficiaryError,
  } = useQuery(BENEFICIARY_DETAILS_QUERY, {
    variables: { id },
    // Table actions (tags, family) change the beneficiary without updating this query's cache
    fetchPolicy: "network-only",
  });
  const [updateBeneficiary] = useMutation(UPDATE_BENEFICIARY_MUTATION);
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

  if (baseLoading || beneficiaryLoading) return <APILoadingIndicator />;
  // Switching bases keeps the beneficiary id in the URL; never edit a person of another base
  if (beneficiary && beneficiary.base?.id !== baseId) {
    return (
      <AlertWithoutAction alertText="This beneficiary does not belong to the selected base. Please go back to the list of beneficiaries." />
    );
  }
  if (baseError || beneficiaryError || !formBase || !beneficiary || !initialValues) {
    return (
      <AlertWithoutAction alertText="Could not fetch the beneficiary data! Please try reloading the page." />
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
        message: `${values.firstName} ${values.lastName} was successfully updated.`,
      });
      navigate(`/bases/${baseId}/beneficiaries`);
    } catch {
      createToast({ type: "error", message: GENERIC_ERROR_MESSAGE });
    }
  };

  return (
    <>
      <Heading fontWeight="bold" mb={4} as="h2">
        Edit Beneficiary
      </Heading>
      <BeneficiaryForm
        mode="edit"
        base={formBase}
        familyHeadOptions={familyHeadOptions}
        tagOptions={tagOptions}
        initialValues={initialValues}
        hasFamilyMembers={
          beneficiary.familyHead == null && (beneficiary.familyMembers?.length ?? 0) > 0
        }
        onSubmit={submit}
      />
    </>
  );
}

export default EditBeneficiaryView;
