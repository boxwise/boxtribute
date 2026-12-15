import { useState } from "react";
import { useQuery } from "@apollo/client";
import { Box } from "@chakra-ui/react";
import { useNavigate } from "react-router-dom";
import { useAtomValue } from "jotai";
import { graphql } from "../../../../graphql/graphql";
import APILoadingIndicator from "components/APILoadingIndicator";
import { AlertWithoutAction } from "components/Alerts";
import { AreYouSureDialog } from "components/AreYouSure";
import { selectedBaseIdAtom } from "stores/globalPreferenceStore";
import AdjustCreditForm from "./components/AdjustCreditForm";
import { IAdjustCreditFormData, newCycleDescription } from "./components/adjustCreditFormUtils";
import { useAdjustCredit } from "./hooks/useAdjustCredit";

export const BASE_FOR_GIVE_CREDIT_QUERY = graphql(`
  query BaseForGiveCredit($baseId: ID!) {
    base(id: $baseId) {
      id
      freeshopCurrencyName
      cyclicCreditPerAdult
      cyclicCreditPerChild
      familyHeads(filterInput: { deactivated: false }) {
        id
      }
    }
  }
`);

function GiveCreditView() {
  const navigate = useNavigate();
  const baseId = useAtomValue(selectedBaseIdAtom);
  const { data, loading, error } = useQuery(BASE_FOR_GIVE_CREDIT_QUERY, { variables: { baseId } });
  const base = data?.base;
  const currencyName = base?.freeshopCurrencyName || "Tokens";
  const { give, isLoading } = useAdjustCredit(baseId, currencyName);
  const [pendingValues, setPendingValues] = useState<IAdjustCreditFormData | null>(null);

  if (!base || error) {
    return loading ? (
      <APILoadingIndicator />
    ) : (
      <AlertWithoutAction
        alertText={`Could not fetch the data to give ${currencyName}! Please try reloading the page.`}
      />
    );
  }

  const familyCount = base.familyHeads?.length ?? 0;

  const confirm = async () => {
    if (!pendingValues) return;
    const isDone = await give(pendingValues, null);
    setPendingValues(null);
    if (isDone) navigate(`/bases/${baseId}/beneficiaries`);
  };

  return (
    <Box w={["100%", "100%", "60%", "40%"]}>
      <AdjustCreditForm
        title={`Give ${currencyName} to all families`}
        currencyName={currencyName}
        families="All families"
        initialValues={{
          creditPerFamily: 0,
          treatBeneficiaryWithoutDobAsAdult: false,
          creditPerAdult: base.cyclicCreditPerAdult,
          creditPerChild: base.cyclicCreditPerChild,
          description: newCycleDescription(),
        }}
        isLoading={isLoading}
        onSubmit={setPendingValues}
      />
      <AreYouSureDialog
        title={`Give ${currencyName}`}
        body={`Do you want to start a new cycle and give ${currencyName} to ${familyCount} ${familyCount === 1 ? "family" : "families"}?`}
        leftButtonText="Cancel"
        leftButtonProps={{ colorScheme: "gray" }}
        rightButtonText="Confirm"
        rightButtonProps={{ colorScheme: "blue" }}
        isLoading={isLoading}
        isOpen={pendingValues !== null}
        onClose={() => setPendingValues(null)}
        onLeftButtonClick={() => setPendingValues(null)}
        onRightButtonClick={confirm}
      />
    </Box>
  );
}

export default GiveCreditView;
