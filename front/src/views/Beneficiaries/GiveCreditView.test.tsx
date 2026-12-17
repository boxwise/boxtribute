import { it, describe, expect, vi, beforeEach } from "vitest";
import { userEvent } from "@testing-library/user-event";
import { screen, render, waitFor } from "tests/test-utils";
import { mockedCreateToast } from "tests/setupTests";
import { cache } from "queries/cache";
import { selectedBaseAtom, organisationAtom } from "stores/globalPreferenceStore";
import { base2 } from "mocks/bases";
import { organisation2 } from "mocks/organisations";
import GiveCreditView, { BASE_FOR_GIVE_CREDIT_QUERY } from "./GiveCreditView";
import { ADJUST_CREDIT_FOR_BENEFICIARIES } from "./hooks/useAdjustCredit";

vi.setConfig({ testTimeout: 30_000 });

beforeEach(() => {
  void cache.reset();
  vi.useRealTimers();
});

const jotaiAtoms = [
  [selectedBaseAtom, base2],
  [organisationAtom, organisation2],
];

const baseMock = (familyHeadCount = 2) => ({
  request: { query: BASE_FOR_GIVE_CREDIT_QUERY, variables: { baseId: "2" } },
  result: {
    data: {
      base: {
        __typename: "Base",
        id: "2",
        freeshopCurrencyName: "Coins",
        cyclicCreditPerAdult: 10,
        cyclicCreditPerChild: 4,
        familyHeads: Array.from({ length: familyHeadCount }, (_, index) => ({
          __typename: "Beneficiary",
          id: String(index + 1),
        })),
      },
    },
  },
});

const adjustCreditMock = (
  updateInput: Record<string, unknown>,
  updatedBeneficiaryIds: string[] = ["1", "2", "3"],
) => ({
  request: {
    query: ADJUST_CREDIT_FOR_BENEFICIARIES,
    variables: { updateInput },
  },
  result: {
    data: {
      adjustCreditForBeneficiaries: {
        __typename: "BeneficiariesResult",
        updatedBeneficiaries: updatedBeneficiaryIds.map((id) => ({
          __typename: "Beneficiary",
          id,
        })),
      },
    },
  },
});

const renderView = (mocks: any[]) =>
  render(<GiveCreditView />, {
    routePath: "/bases/:baseId/freeshop/give",
    initialUrl: "/bases/2/freeshop/give",
    additionalRoute: "/bases/2/beneficiaries",
    mocks,
    cache,
    addTypename: true,
    jotaiAtoms,
  });

describe("GiveCreditView", () => {
  it("shows the form prefilled with the cyclic credit of the base", async () => {
    renderView([baseMock()]);

    expect(
      await screen.findByRole("heading", { name: "Give Coins to all families" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Families")).toHaveValue("All families");
    expect(screen.getByLabelText("Families")).toHaveAttribute("readonly");
    expect(screen.getByLabelText("Give Coins per family")).toHaveValue("0");
    expect(screen.getByLabelText("Give Coins per adult")).toHaveValue("10");
    expect(screen.getByLabelText("Give Coins per child")).toHaveValue("4");
    expect((screen.getByLabelText("Description") as HTMLInputElement).value).toMatch(
      /^New cycle started \w+ \d{1,2} \w+ \d{4}$/,
    );
    expect(screen.getByRole("button", { name: "Save" })).toBeEnabled();
  });

  it("disables saving unless credit is given", async () => {
    const user = userEvent.setup();
    renderView([baseMock()]);

    await user.clear(await screen.findByLabelText("Give Coins per adult"));
    expect(screen.getByRole("button", { name: "Save" })).toBeEnabled();
    await user.clear(screen.getByLabelText("Give Coins per child"));
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
    await user.type(screen.getByLabelText("Give Coins per family"), "1");
    expect(screen.getByRole("button", { name: "Save" })).toBeEnabled();
  });

  it("gives credit to all families after confirmation and redirects", async () => {
    const user = userEvent.setup();
    renderView([
      baseMock(),
      adjustCreditMock({
        baseId: 2,
        familyHeadIds: null,
        creditPerFamily: 0,
        creditPerAdult: 10,
        creditPerChild: 0,
        treatBeneficiaryWithoutDobAsAdult: true,
        description: "Cycle",
      }),
    ]);

    await user.clear(await screen.findByLabelText("Give Coins per child"));
    await user.click(screen.getByLabelText(/without date of birth/));
    await user.clear(screen.getByLabelText("Description"));
    await user.type(screen.getByLabelText("Description"), "Cycle");
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(
      await screen.findByText("Do you want to start a new cycle and give Coins to 2 families?"),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Confirm" }));

    await waitFor(() =>
      expect(mockedCreateToast).toHaveBeenCalledWith({
        type: "info",
        message: "Successfully gave Coins to 3 families",
      }),
    );
    expect(
      await screen.findByRole("heading", { name: "/bases/2/beneficiaries" }),
    ).toBeInTheDocument();
  });

  it("does not give credit if the confirmation is cancelled", async () => {
    const user = userEvent.setup();
    renderView([baseMock(1)]);

    await user.click(await screen.findByRole("button", { name: "Save" }));
    expect(
      await screen.findByText("Do you want to start a new cycle and give Coins to 1 family?"),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cancel" }));

    await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
    expect(mockedCreateToast).not.toHaveBeenCalled();
  });
});
