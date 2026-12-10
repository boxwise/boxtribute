import { useState } from "react";
import { useApolloClient, useMutation } from "@apollo/client";
import { Heading } from "@chakra-ui/react";
import { useNavigate } from "react-router-dom";
import { useAtomValue } from "jotai";
import APILoadingIndicator from "components/APILoadingIndicator";
import { AlertWithoutAction } from "components/Alerts";
import { MobileBreadcrumbButton } from "components/BreadcrumbNavigation";
import { useNotification } from "hooks/useNotification";
import { selectedBaseIdAtom } from "stores/globalPreferenceStore";
import {
  CREATE_BENEFICIARY_MUTATION,
  GENERIC_ERROR_MESSAGE,
  evictBeneficiaryCaches,
  getBeneficiaryErrorMessage,
} from "./beneficiaryMutations";
import BeneficiaryForm from "./components/BeneficiaryForm";
import {
  EMPTY_BENEFICIARY_FORM_VALUES,
  IBeneficiaryFormData,
  toBeneficiaryCreationInput,
} from "./components/beneficiaryFormUtils";
import { useBeneficiaryFormBase } from "./hooks/useBeneficiaryFormBase";

function CreateBeneficiaryView() {
  const navigate = useNavigate();
  const { cache } = useApolloClient();
  const { createToast } = useNotification();
  const baseId = useAtomValue(selectedBaseIdAtom);
  const { loading, error, formBase, familyHeadOptions, tagOptions } =
    useBeneficiaryFormBase(baseId);
  const [createBeneficiary] = useMutation(CREATE_BENEFICIARY_MUTATION);
  // Changing the key resets the form for the next beneficiary, since the URL stays the same
  const [formKey, setFormKey] = useState(0);

  if (loading) return <APILoadingIndicator />;
  if (error || !formBase) {
    return (
      <AlertWithoutAction alertText="Could not fetch the data for the beneficiary form! Please try reloading the page." />
    );
  }

  const submit = async (values: IBeneficiaryFormData, addAnother: boolean) => {
    try {
      const { data } = await createBeneficiary({
        variables: { creationInput: toBeneficiaryCreationInput(values, formBase, Number(baseId)) },
      });
      const result = data?.createBeneficiary;
      if (result?.__typename !== "Beneficiary") {
        createToast({ type: "error", message: getBeneficiaryErrorMessage(result?.__typename) });
        return;
      }
      // The form is reset for the next beneficiary, so the family heads must include the new one
      evictBeneficiaryCaches(cache, baseId, { broadcast: addAnother });
      createToast({
        type: "success",
        message: `${values.firstName} ${values.lastName} was successfully created.`,
      });
      if (addAnother) {
        setFormKey((key) => key + 1);
        navigate(`/bases/${baseId}/beneficiaries/create`);
      } else {
        navigate(`/bases/${baseId}/beneficiaries`);
      }
    } catch {
      createToast({ type: "error", message: GENERIC_ERROR_MESSAGE });
    }
  };

  return (
    <>
      <MobileBreadcrumbButton
        label="Back to Manage Beneficiaries"
        linkPath={`/bases/${baseId}/beneficiaries`}
      />
      <Heading fontWeight="bold" mb={4} as="h2">
        Create New Beneficiary
      </Heading>
      <BeneficiaryForm
        key={formKey}
        mode="create"
        base={formBase}
        familyHeadOptions={familyHeadOptions}
        tagOptions={tagOptions}
        initialValues={EMPTY_BENEFICIARY_FORM_VALUES}
        onSubmit={(values) => submit(values, false)}
        onSubmitAndAddAnother={(values) => submit(values, true)}
      />
    </>
  );
}

export default CreateBeneficiaryView;
