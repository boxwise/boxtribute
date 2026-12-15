import { it, describe, expect, vi, beforeEach } from "vitest";
import { userEvent } from "@testing-library/user-event";
import { screen, render, waitFor, within } from "tests/test-utils";
import { ErrorBoundary } from "@sentry/react";
import { Suspense } from "react";
import { useAuth0 } from "@auth0/auth0-react";
import { AlertWithoutAction } from "components/Alerts";
import { TableSkeleton } from "components/Skeletons";
import { cache, tableConfigsVar } from "queries/cache";
import { FakeGraphQLNetworkError } from "mocks/functions";
import {
  selectedBaseAtom,
  organisationAtom,
  availableBasesAtom,
} from "stores/globalPreferenceStore";
import { base2 } from "mocks/bases";
import { organisation2 } from "mocks/organisations";
import { mockAuthenticatedUser } from "mocks/hooks";
import { mockedCreateToast } from "tests/setupTests";
import {
  beneficiaryOptionsMock,
  beneficiaryRow,
  beneficiaryRowsMock,
  firstRequestOptions,
  totalsOnlyOptions,
} from "mocks/beneficiaryRows";
import Beneficiaries from "./BeneficiariesView";
import { ADJUST_CREDIT_FOR_BENEFICIARIES } from "./hooks/useAdjustCredit";
import {
  ASSIGN_TAGS_TO_BENEFICIARIES,
  BENEFICIARY_IDS_QUERY,
  DEACTIVATE_BENEFICIARIES,
  DETACH_BENEFICIARIES_FROM_FAMILY,
  FAMILY_HEADS_FOR_CREDIT_QUERY,
  MERGE_BENEFICIARIES_INTO_FAMILY,
} from "./hooks/useBeneficiariesActions";

vi.mock("@auth0/auth0-react");
const mockedUseAuth0 = vi.mocked(useAuth0);

beforeEach(() => {
  mockAuthenticatedUser(mockedUseAuth0, "dev_volunteer@boxcare.org");
  void cache.reset();
  tableConfigsVar(new Map());
});

const jotaiAtoms = [
  [selectedBaseAtom, base2],
  [organisationAtom, organisation2],
  [availableBasesAtom, organisation2.bases],
];

const activeFilters = { deactivated: false };
const deactivatedFilters = { deactivated: true };

const smith = beneficiaryRow({ id: "1", firstName: "Sam", lastName: "Smith" });
const smithChild = beneficiaryRow({
  id: "2",
  firstName: "Alma",
  lastName: "Smith",
  familyHeadId: 1,
  familyHeadLastName: "Smith",
  tagIds: ["20"],
});
const miller = beneficiaryRow({ id: "4", firstName: "Mia", lastName: "Miller" });
const page = [miller, smith, smithChild];

const loadMocks = (activeTotal = 3, rows = page) => [
  beneficiaryOptionsMock(),
  beneficiaryRowsMock({
    options: firstRequestOptions(activeFilters),
    rows,
    totalNumberOfBeneficiaries: activeTotal,
  }),
  beneficiaryRowsMock({
    options: totalsOnlyOptions(deactivatedFilters),
    rows: [beneficiaryRow({ id: "99" })],
    totalNumberOfBeneficiaries: 7,
  }),
];

/** The requests that reload both tabs after an action succeeded */
const reloadMocks = (activeTotal = 3) => [
  beneficiaryRowsMock({
    options: firstRequestOptions(activeFilters),
    rows: page,
    totalNumberOfBeneficiaries: activeTotal,
  }),
  beneficiaryRowsMock({
    options: totalsOnlyOptions(deactivatedFilters),
    rows: [beneficiaryRow({ id: "99" })],
    totalNumberOfBeneficiaries: 7,
  }),
];

const ids = (...values: number[]) => values;

const mutationMock = (query: any, variables: any, data: any) => ({
  request: { query, variables },
  result: { data },
});

const renderBeneficiaries = (mocks: any[], initialUrl = "/bases/2/beneficiaries") =>
  render(
    <ErrorBoundary
      fallback={<AlertWithoutAction alertText="Could not fetch beneficiaries data!" />}
    >
      <Suspense fallback={<TableSkeleton />}>
        <Beneficiaries />
      </Suspense>
    </ErrorBoundary>,
    {
      routePath: "/bases/:baseId/beneficiaries",
      initialUrl,
      mocks,
      cache,
      addTypename: true,
      jotaiAtoms,
    },
  );

const selectBeneficiary = async (user: ReturnType<typeof userEvent.setup>, firstName: string) => {
  const row = screen.getAllByRole("row").find((r) => within(r).queryByText(firstName))!;
  await user.click(within(row).getByRole("checkbox"));
};

describe("Visibility and enablement", () => {
  it("shows the actions of the active tab, disabled until beneficiaries are selected", async () => {
    const user = userEvent.setup();
    renderBeneficiaries(loadMocks());
    await screen.findByText("Select all 3 beneficiaries");

    expect(screen.getByTestId("assign-tags-button")).toBeDisabled();
    expect(screen.getByTestId("remove-tags-button")).toBeDisabled();
    expect(screen.getByTestId("use-services-button")).toBeDisabled();
    expect(screen.queryByTestId("activate-button")).not.toBeInTheDocument();
    expect(screen.queryByTestId("merge-button")).not.toBeInTheDocument();

    await user.click(screen.getByTestId("beneficiary-actions-menu-button"));
    expect(await screen.findByTestId("export-button")).toBeDisabled();
    await user.keyboard("{Escape}");

    await selectBeneficiary(user, "Mia");
    expect(screen.getByTestId("assign-tags-button")).toBeEnabled();
    expect(screen.getByTestId("merge-button")).toBeDisabled();
    expect(screen.getByTestId("detach-button")).toBeDisabled();
    expect(screen.getByTestId("give-tokens-button")).toBeEnabled();
    expect(screen.getByTestId("deactivate-button")).toBeEnabled();

    await selectBeneficiary(user, "Sam");
    expect(screen.getByTestId("merge-button")).toBeEnabled();
    expect(screen.getByTestId("detach-button")).toBeDisabled();

    await selectBeneficiary(user, "Alma");
    expect(screen.getByTestId("detach-button")).toBeEnabled();
  });

  it("only offers Reactivate on the deactivated tab", async () => {
    const user = userEvent.setup();
    renderBeneficiaries([
      ...loadMocks(),
      beneficiaryRowsMock({
        options: firstRequestOptions(deactivatedFilters),
        rows: [beneficiaryRow({ id: "99", firstName: "Dora" })],
        totalNumberOfBeneficiaries: 7,
      }),
    ]);
    await screen.findByText("Select all 3 beneficiaries");
    await user.click(screen.getByRole("tab", { name: "DEACTIVATED (7)" }));
    await screen.findByText("Dora");

    expect(screen.queryByTestId("assign-tags-button")).not.toBeInTheDocument();
    expect(screen.queryByTestId("beneficiary-actions-menu-button")).not.toBeInTheDocument();
    expect(screen.queryByTestId("activate-button")).not.toBeInTheDocument();
    await selectBeneficiary(user, "Dora");
    expect(screen.getByTestId("activate-button")).toBeEnabled();
    expect(screen.queryByTestId("merge-button")).not.toBeInTheDocument();
    expect(screen.queryByTestId("deactivate-button")).not.toBeInTheDocument();
  });

  it("preselects the tags of the selected beneficiaries for removal", async () => {
    const user = userEvent.setup();
    renderBeneficiaries(loadMocks());
    await screen.findByText("Select all 3 beneficiaries");
    await selectBeneficiary(user, "Alma");

    await user.click(screen.getByTestId("remove-tags-button"));
    const container = await screen.findByTestId("remove-tags-button-container");
    expect(await within(container).findByText("refugee")).toBeInTheDocument();
    expect(within(container).queryByText("newcomer")).not.toBeInTheDocument();
    expect(screen.getByTestId("remove-tags-button-confirm")).toBeDisabled();
  });
});

describe("Actions", () => {
  it("assigns tags and reloads both tabs", async () => {
    const user = userEvent.setup();
    const mocks = [
      ...loadMocks(),
      mutationMock(
        ASSIGN_TAGS_TO_BENEFICIARIES,
        { ids: ids(4), tagIds: [21] },
        {
          assignTagsToBeneficiaries: {
            __typename: "BeneficiariesTagsOperationResult",
            updatedBeneficiaries: [{ __typename: "Beneficiary", id: "4" }],
            invalidBeneficiaryIds: [],
            tagErrorInfo: null,
          },
        },
      ),
      ...reloadMocks(),
    ];
    renderBeneficiaries(mocks);
    await screen.findByText("Select all 3 beneficiaries");
    await selectBeneficiary(user, "Mia");

    await user.click(screen.getByTestId("assign-tags-button"));
    await user.click(
      within(await screen.findByTestId("assign-tags-button-container")).getByRole("combobox"),
    );
    await user.click(await screen.findByText("newcomer"));
    await user.click(screen.getByTestId("assign-tags-button-confirm"));

    await waitFor(() =>
      expect(mockedCreateToast).toHaveBeenCalledWith({
        type: "info",
        message: "A beneficiary was successfully assigned tags",
      }),
    );
    // The selection is reset
    await waitFor(() => expect(screen.getByTestId("assign-tags-button")).toBeDisabled());
  });

  it("asks for confirmation before deactivating and warns about invalid beneficiaries", async () => {
    const user = userEvent.setup();
    const mocks = [
      ...loadMocks(),
      mutationMock(
        DEACTIVATE_BENEFICIARIES,
        { ids: ids(4, 1) },
        {
          deactivateBeneficiaries: {
            __typename: "BeneficiariesResult",
            updatedBeneficiaries: [{ __typename: "Beneficiary", id: "4" }],
            invalidBeneficiaryIds: [1],
          },
        },
      ),
      ...reloadMocks(),
    ];
    renderBeneficiaries(mocks);
    await screen.findByText("Select all 3 beneficiaries");
    await selectBeneficiary(user, "Mia");
    await selectBeneficiary(user, "Sam");

    await user.click(screen.getByTestId("deactivate-button"));
    expect(await screen.findByText(/Are you sure you want to/)).toHaveTextContent(
      'Are you sure you want to DEACTIVATE 2 beneficiaries? This action can be undone in the "Deactivated" tab.',
    );
    expect(
      screen.getByText(
        "When deactivating family heads, their family members are deactivated, too.",
      ),
    ).toBeInTheDocument();
    await user.click(screen.getByText("Yes, Deactivate"));

    await waitFor(() =>
      expect(mockedCreateToast).toHaveBeenCalledWith({
        type: "warning",
        message: "1 beneficiary could not be deactivated",
      }),
    );
    expect(mockedCreateToast).toHaveBeenCalledWith({
      type: "info",
      message: "A beneficiary was successfully deactivated",
    });
  });

  it("does not send a mutation if the deactivation is not confirmed", async () => {
    const user = userEvent.setup();
    renderBeneficiaries(loadMocks());
    await screen.findByText("Select all 3 beneficiaries");
    await selectBeneficiary(user, "Mia");
    await user.click(screen.getByTestId("deactivate-button"));
    await user.click(await screen.findByText("Nevermind"));
    expect(mockedCreateToast).not.toHaveBeenCalled();
  });

  it("merges beneficiaries and shows the plural message", async () => {
    const user = userEvent.setup();
    const mocks = [
      ...loadMocks(),
      mutationMock(
        MERGE_BENEFICIARIES_INTO_FAMILY,
        { ids: ids(4, 1) },
        {
          mergeBeneficiariesIntoFamily: {
            __typename: "BeneficiariesResult",
            updatedBeneficiaries: [
              { __typename: "Beneficiary", id: "4" },
              { __typename: "Beneficiary", id: "1" },
            ],
            invalidBeneficiaryIds: [],
          },
        },
      ),
      ...reloadMocks(),
    ];
    renderBeneficiaries(mocks);
    await screen.findByText("Select all 3 beneficiaries");
    await selectBeneficiary(user, "Mia");
    await selectBeneficiary(user, "Sam");
    await user.click(screen.getByTestId("merge-button"));

    await waitFor(() =>
      expect(mockedCreateToast).toHaveBeenCalledWith({
        type: "info",
        message: "2 beneficiaries were successfully merged into a family",
      }),
    );
  });

  it("shows a permission error and keeps the selection", async () => {
    const user = userEvent.setup();
    const mocks = [
      ...loadMocks(),
      mutationMock(
        DETACH_BENEFICIARIES_FROM_FAMILY,
        { ids: ids(2) },
        {
          detachBeneficiariesFromFamily: { __typename: "InsufficientPermissionError" },
        },
      ),
    ];
    renderBeneficiaries(mocks);
    await screen.findByText("Select all 3 beneficiaries");
    await selectBeneficiary(user, "Alma");
    await user.click(screen.getByTestId("detach-button"));

    await waitFor(() =>
      expect(mockedCreateToast).toHaveBeenCalledWith({
        type: "error",
        message: "You don't have permission to execute this action.",
      }),
    );
    expect(screen.getByTestId("selected-beneficiaries-counter")).toHaveTextContent(
      "1 beneficiary selected",
    );
  });

  it("shows a generic error if the request fails", async () => {
    const user = userEvent.setup();
    const mocks = [
      ...loadMocks(),
      {
        request: { query: DEACTIVATE_BENEFICIARIES, variables: { ids: ids(4) } },
        error: new FakeGraphQLNetworkError(),
      },
    ];
    renderBeneficiaries(mocks);
    await screen.findByText("Select all 3 beneficiaries");
    await selectBeneficiary(user, "Mia");
    await user.click(screen.getByTestId("deactivate-button"));
    await user.click(await screen.findByText("Yes, Deactivate"));

    await waitFor(() =>
      expect(mockedCreateToast).toHaveBeenCalledWith({
        type: "error",
        message: "The action failed. Please try again.",
      }),
    );
  });

  it("fetches the IDs for select-all beyond the page size, and does not mutate if that fails", async () => {
    const user = userEvent.setup();
    const mocks = [
      ...loadMocks(150),
      {
        request: {
          query: BENEFICIARY_IDS_QUERY,
          variables: { baseId: 2, filters: activeFilters },
        },
        error: new FakeGraphQLNetworkError(),
      },
    ];
    renderBeneficiaries(mocks);
    await user.click(await screen.findByText("Select all 150 beneficiaries"));
    await user.click(screen.getByTestId("deactivate-button"));
    await user.click(await screen.findByText("Yes, Deactivate"));

    await waitFor(() =>
      expect(mockedCreateToast).toHaveBeenCalledWith({
        type: "error",
        message: "The action failed. Please try again.",
      }),
    );
    expect(mockedCreateToast).toHaveBeenCalledTimes(1);
  });

  it("uses the fetched IDs for select-all beyond the page size", async () => {
    const user = userEvent.setup();
    const mocks = [
      ...loadMocks(150),
      mutationMock(
        BENEFICIARY_IDS_QUERY,
        { baseId: 2, filters: activeFilters },
        {
          beneficiaryIds: { __typename: "BeneficiaryIds", ids: [1, 2, 3] },
        },
      ),
      mutationMock(
        DEACTIVATE_BENEFICIARIES,
        { ids: ids(1, 2, 3) },
        {
          deactivateBeneficiaries: {
            __typename: "BeneficiariesResult",
            updatedBeneficiaries: [1, 2, 3].map((id) => ({
              __typename: "Beneficiary",
              id: String(id),
            })),
            invalidBeneficiaryIds: [],
          },
        },
      ),
      ...reloadMocks(147),
    ];
    renderBeneficiaries(mocks);
    await user.click(await screen.findByText("Select all 150 beneficiaries"));
    await user.click(screen.getByTestId("deactivate-button"));
    await user.click(await screen.findByText("Yes, Deactivate"));

    await waitFor(() =>
      expect(mockedCreateToast).toHaveBeenCalledWith({
        type: "info",
        message: "3 beneficiaries were successfully deactivated",
      }),
    );
  });

  const adjustCreditMock = (result: Record<string, any>) => ({
    request: {
      query: ADJUST_CREDIT_FOR_BENEFICIARIES,
      variables: {
        updateInput: {
          baseId: 2,
          familyHeadIds: [4, 1],
          creditPerFamily: 0,
          creditPerAdult: 5,
          creditPerChild: 0,
          treatBeneficiaryWithoutDobAsAdult: false,
        },
      },
    },
    result: { data: { adjustCreditForBeneficiaries: result } },
  });

  const familyHeadsMock = {
    request: {
      query: FAMILY_HEADS_FOR_CREDIT_QUERY,
      variables: { baseId: "2", filters: { deactivated: false } },
    },
    result: {
      data: {
        base: {
          __typename: "Base",
          id: "2",
          familyHeads: [
            {
              __typename: "Beneficiary",
              id: "4",
              firstName: "Mia",
              lastName: "Miller",
              groupIdentifier: "1001",
            },
            {
              __typename: "Beneficiary",
              id: "1",
              firstName: "Sam",
              lastName: "Smith",
              groupIdentifier: "1001",
            },
          ],
        },
      },
    },
  };

  const openGiveCreditModal = async (user: ReturnType<typeof userEvent.setup>) => {
    await screen.findByText("Select all 3 beneficiaries");
    await selectBeneficiary(user, "Mia");
    // The family of a selected child is named after its head Sam
    await selectBeneficiary(user, "Alma");
    await user.click(screen.getByTestId("give-tokens-button"));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("1001 Mia Miller")).toBeInTheDocument();
    expect(within(dialog).getByText("1001 Sam Smith")).toBeInTheDocument();
    await user.type(within(dialog).getByLabelText("Give Tokens per adult"), "5");
    return dialog;
  };

  it("gives credit to the families of the selected beneficiaries", async () => {
    const user = userEvent.setup();
    renderBeneficiaries([
      ...loadMocks(),
      familyHeadsMock,
      adjustCreditMock({
        __typename: "BeneficiariesResult",
        updatedBeneficiaries: [
          { __typename: "Beneficiary", id: "4" },
          { __typename: "Beneficiary", id: "1" },
        ],
      }),
      ...reloadMocks(),
    ]);
    const dialog = await openGiveCreditModal(user);
    await user.click(within(dialog).getByRole("button", { name: "Save" }));

    await waitFor(() =>
      expect(mockedCreateToast).toHaveBeenCalledWith({
        type: "info",
        message: "Successfully gave Tokens to 2 families",
      }),
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it.each([
    ["InsufficientPermissionError", "You don't have permission to execute this action."],
    ["UnauthorizedForBaseError", "You don't have permission to execute this action."],
    ["InvalidCreditError", "The action failed. Please try again."],
  ])("shows an error for %s and keeps the modal open", async (typename, message) => {
    const user = userEvent.setup();
    renderBeneficiaries([
      ...loadMocks(),
      familyHeadsMock,
      adjustCreditMock({ __typename: typename }),
    ]);
    const dialog = await openGiveCreditModal(user);
    await user.click(within(dialog).getByRole("button", { name: "Save" }));

    await waitFor(() => expect(mockedCreateToast).toHaveBeenCalledWith({ type: "error", message }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("closes the modal with the close button without giving credit", async () => {
    const user = userEvent.setup();
    renderBeneficiaries([...loadMocks(), familyHeadsMock]);
    await openGiveCreditModal(user);
    await user.click(screen.getByRole("button", { name: "Close" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(mockedCreateToast).not.toHaveBeenCalled();
  });
});
