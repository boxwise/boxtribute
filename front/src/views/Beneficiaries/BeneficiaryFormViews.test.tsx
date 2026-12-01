import { it, describe, expect, vi, beforeEach } from "vitest";
import { userEvent } from "@testing-library/user-event";
import { screen, render, waitFor } from "tests/test-utils";
import { mockedCreateToast } from "tests/setupTests";
import { selectOptionInSelectField } from "tests/helpers";
import { cache } from "queries/cache";
import { selectedBaseAtom, organisationAtom } from "stores/globalPreferenceStore";
import { base2 } from "mocks/bases";
import { organisation2 } from "mocks/organisations";
import { BASE_OPTIONS_FOR_BENEFICIARY_FORM_QUERY } from "./hooks/useBeneficiaryFormBase";
import { CREATE_BENEFICIARY_MUTATION, UPDATE_BENEFICIARY_MUTATION } from "./beneficiaryMutations";
import CreateBeneficiaryView from "./CreateBeneficiaryView";
import EditBeneficiaryView, { BENEFICIARY_DETAILS_QUERY } from "./EditBeneficiaryView";

vi.setConfig({ testTimeout: 30_000 });

beforeEach(() => {
  void cache.reset();
  mockedCreateToast.mockClear();
});

const jotaiAtoms = [
  [selectedBaseAtom, base2],
  [organisationAtom, organisation2],
];

const baseMock = {
  request: { query: BASE_OPTIONS_FOR_BENEFICIARY_FORM_QUERY, variables: { baseId: "2" } },
  result: {
    data: {
      base: {
        __typename: "Base",
        id: "2",
        organisation: { __typename: "Organisation", id: "1", name: "Boxcare" },
        groupIdentifier: "Case number",
        trackingRegisteredBeneficiariesEnabled: true,
        beneficiariesAsVolunteersEnabled: true,
        beneficiaryEmailEnabled: true,
        beneficiaryPhoneEnabled: false,
        beneficiaryCustomTextField1Enabled: false,
        beneficiaryCustomTextField2Enabled: false,
        beneficiaryCustomNumberFieldEnabled: false,
        beneficiaryCustomDateFieldEnabled: false,
        beneficiaryCustomTextField1Name: null,
        beneficiaryCustomTextField2Name: null,
        beneficiaryCustomNumberFieldName: null,
        beneficiaryCustomDateFieldName: null,
        familyHeads: [
          {
            __typename: "Beneficiary",
            id: "7",
            firstName: "Sam",
            lastName: "Smith",
            groupIdentifier: "1001",
          },
          {
            __typename: "Beneficiary",
            id: "5",
            firstName: "Eve",
            lastName: "Self",
            groupIdentifier: "1002",
          },
        ],
        tags: [{ __typename: "Tag", value: "20", label: "refugee", color: "#f37167" }],
      },
    },
  },
};

const createMutationMock = (creationInput: Record<string, any>, typename = "Beneficiary") => ({
  request: { query: CREATE_BENEFICIARY_MUTATION, variables: { creationInput } },
  result: { data: { createBeneficiary: { __typename: typename, id: "99" } } },
});

const renderCreate = (mocks) =>
  render(<CreateBeneficiaryView />, {
    routePath: "/bases/:baseId/beneficiaries/create",
    initialUrl: "/bases/2/beneficiaries/create",
    additionalRoute: "/bases/2/beneficiaries",
    mocks: [baseMock, ...mocks],
    cache,
    addTypename: true,
    jotaiAtoms,
  });

const requiredCreationInput = {
  baseId: 2,
  firstName: "Ann",
  lastName: "Lee",
  groupIdentifier: "123",
  familyHeadId: null,
  tagIds: [],
  gender: null,
  dateOfBirth: null,
  languages: [],
  comment: null,
  registered: true,
  isVolunteer: false,
  email: null,
};

describe("CreateBeneficiaryView", () => {
  it("shows an error for each invalid field and does not submit", async () => {
    const user = userEvent.setup();
    renderCreate([]);

    await user.click(await screen.findByRole("button", { name: /^save$/i }));
    expect(await screen.findAllByText("This field is required.")).toHaveLength(3);
    expect(
      screen.getByText(/select a family group or mark the person as head of household/i),
    ).toBeInTheDocument();

    await user.type(screen.getByLabelText(/^email/i), "not-an-email");
    await user.type(screen.getByLabelText(/date of birth/i), "2999-01-01");
    await user.click(screen.getByRole("button", { name: /^save$/i }));
    expect(await screen.findByText("Please enter a valid email address.")).toBeInTheDocument();
    expect(screen.getByText("The date of birth must not be in the future.")).toBeInTheDocument();
  });

  it("rejects whitespace-only names", async () => {
    const user = userEvent.setup();
    renderCreate([]);

    await user.type(await screen.findByLabelText(/first name/i), "   ");
    await user.click(screen.getByRole("button", { name: /^save$/i }));
    expect((await screen.findAllByText("This field is required.")).length).toBeGreaterThan(0);
  });

  it("creates a family head and returns to the beneficiaries", async () => {
    const user = userEvent.setup();
    renderCreate([createMutationMock(requiredCreationInput)]);

    await user.click(await screen.findByLabelText("Head of household"));
    await user.type(screen.getByLabelText(/first name/i), " Ann ");
    await user.type(screen.getByLabelText(/surname/i), "Lee");
    await user.type(screen.getByLabelText(/case number/i), "123");
    await user.click(screen.getByRole("button", { name: /^save$/i }));

    expect(
      await screen.findByRole("heading", { name: "/bases/2/beneficiaries" }),
    ).toBeInTheDocument();
    expect(mockedCreateToast).toHaveBeenCalledWith(expect.objectContaining({ type: "success" }));
  });

  it("creates a family member with the initial tokens, and resets the form for the next one", async () => {
    const user = userEvent.setup();
    renderCreate([
      createMutationMock({
        ...requiredCreationInput,
        familyHeadId: 7,
        tagIds: [20],
        gender: "Female",
        initialCredit: 3,
        email: "ann@example.org",
      }),
    ]);

    await screen.findByLabelText(/first name/i);
    await selectOptionInSelectField(user, /family group/i, "1001 Sam Smith");
    await user.type(screen.getByLabelText(/first name/i), "Ann");
    await user.type(screen.getByLabelText(/surname/i), "Lee");
    await user.type(screen.getByLabelText(/case number/i), "123");
    await selectOptionInSelectField(user, /tags/i, "refugee", "", true);
    await selectOptionInSelectField(user, /gender/i, "Female");
    await user.type(screen.getByLabelText(/initial tokens/i), "3");
    await user.type(screen.getByLabelText(/^email/i), "ann@example.org");
    await user.click(screen.getByRole("button", { name: /save & add another beneficiary/i }));

    await waitFor(() =>
      expect(mockedCreateToast).toHaveBeenCalledWith(expect.objectContaining({ type: "success" })),
    );
    await waitFor(() => expect(screen.getByLabelText(/first name/i)).toHaveValue(""));
  });

  it("disables the family group for a head of household", async () => {
    const user = userEvent.setup();
    renderCreate([]);

    await screen.findByLabelText(/first name/i);
    await selectOptionInSelectField(user, /family group/i, "1001 Sam Smith");
    expect(screen.getByText("1001 Sam Smith")).toBeInTheDocument();
    await user.click(screen.getByLabelText("Head of household"));
    expect(screen.queryByText("1001 Sam Smith")).not.toBeInTheDocument();
    expect(screen.getByLabelText(/family group/i)).toBeDisabled();
  });

  it.each([
    ["InsufficientPermissionError", "You don't have permission to execute this action."],
    ["EmptyNameError", "Action failed. Please try again."],
  ])("shows an error toast for %s", async (typename, message) => {
    const user = userEvent.setup();
    renderCreate([createMutationMock(requiredCreationInput, typename)]);

    await user.click(await screen.findByLabelText("Head of household"));
    await user.type(screen.getByLabelText(/first name/i), "Ann");
    await user.type(screen.getByLabelText(/surname/i), "Lee");
    await user.type(screen.getByLabelText(/case number/i), "123");
    await user.click(screen.getByRole("button", { name: /^save$/i }));

    await waitFor(() => expect(mockedCreateToast).toHaveBeenCalledWith({ type: "error", message }));
    expect(
      screen.queryByRole("heading", { name: "/bases/2/beneficiaries" }),
    ).not.toBeInTheDocument();
  });
});

const beneficiary = (overrides: Record<string, any> = {}) => ({
  __typename: "Beneficiary",
  id: "5",
  base: { __typename: "Base", id: "2" },
  firstName: "Zoe",
  lastName: "Adams",
  dateOfBirth: "2000-05-01",
  comment: "Note",
  groupIdentifier: "1001",
  gender: "Diverse",
  languages: ["en", "ar"],
  tags: [{ __typename: "Tag", id: "20", name: "refugee", color: "#f37167" }],
  familyHead: { __typename: "Beneficiary", id: "7" },
  familyMembers: [],
  isVolunteer: false,
  registered: false,
  email: "zoe@example.org",
  phoneNumber: null,
  customTextField1: null,
  customTextField2: null,
  customNumberField: null,
  customDateField: null,
  ...overrides,
});

const renderEdit = (details, mocks: any[] = []) =>
  render(<EditBeneficiaryView />, {
    routePath: "/bases/:baseId/beneficiaries/:id/edit",
    initialUrl: "/bases/2/beneficiaries/5/edit",
    additionalRoute: "/bases/2/beneficiaries",
    mocks: [
      baseMock,
      {
        request: { query: BENEFICIARY_DETAILS_QUERY, variables: { id: "5" } },
        result: { data: { beneficiary: details } },
      },
      ...mocks,
    ],
    cache,
    addTypename: true,
    jotaiAtoms,
  });

describe("EditBeneficiaryView", () => {
  it("fills the form and sends the complete state, clearing emptied text fields", async () => {
    const user = userEvent.setup();
    renderEdit(beneficiary(), [
      {
        request: {
          query: UPDATE_BENEFICIARY_MUTATION,
          variables: {
            updateInput: {
              id: "5",
              firstName: "Zoe",
              lastName: "Adams",
              groupIdentifier: "1001",
              familyHeadId: 7,
              tagIds: [20],
              gender: null,
              dateOfBirth: "2000-05-01",
              languages: ["en", "ar"],
              comment: "Note",
              registered: false,
              isVolunteer: false,
              email: "",
            },
          },
        },
        result: { data: { updateBeneficiary: { __typename: "Beneficiary", id: "5" } } },
      },
    ]);

    expect(await screen.findByLabelText(/first name/i)).toHaveValue("Zoe");
    expect(screen.getByLabelText(/date of birth/i)).toHaveValue("2000-05-01");
    expect(screen.getByText("1001 Sam Smith")).toBeInTheDocument();
    expect(screen.getByText("English")).toBeInTheDocument();
    expect(screen.getByText("Arabic")).toBeInTheDocument();
    expect(screen.queryByLabelText(/initial tokens/i)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /add another/i })).not.toBeInTheDocument();
    expect(screen.getByLabelText(/not officially registered/i)).toBeChecked();

    await user.clear(screen.getByLabelText(/^email/i));
    await user.click(screen.getByRole("button", { name: /^save$/i }));

    expect(
      await screen.findByRole("heading", { name: "/bases/2/beneficiaries" }),
    ).toBeInTheDocument();
  });

  it("does not offer the beneficiary as their own family group", async () => {
    const user = userEvent.setup();
    renderEdit(beneficiary({ id: "5", familyHead: null }));

    await screen.findByLabelText(/first name/i);
    expect(screen.getByLabelText("Head of household")).toBeChecked();
    expect(screen.getByLabelText(/family group/i)).toBeDisabled();
    await user.click(screen.getByLabelText("Head of household"));
    await user.click(screen.getByLabelText(/family group/i));
    expect(await screen.findByRole("option", { name: "1001 Sam Smith" })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: "1002 Eve Self" })).not.toBeInTheDocument();
  });

  it("prevents a family head with members from becoming a family member", async () => {
    renderEdit(
      beneficiary({
        familyHead: null,
        familyMembers: [{ __typename: "Beneficiary", id: "6" }],
      }),
    );

    await screen.findByLabelText(/first name/i);
    expect(screen.getByLabelText("Head of household")).toBeDisabled();
  });

  it("allows a family member to become an individual household", async () => {
    renderEdit(
      beneficiary({
        familyMembers: [
          { __typename: "Beneficiary", id: "7" },
          { __typename: "Beneficiary", id: "6" },
        ],
      }),
    );

    await screen.findByLabelText(/first name/i);
    expect(screen.getByLabelText("Head of household")).toBeEnabled();
  });

  it("does not show the form for a beneficiary of another base", async () => {
    renderEdit(beneficiary({ base: { __typename: "Base", id: "3" } }));

    expect(await screen.findByText(/does not belong to the selected base/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/first name/i)).not.toBeInTheDocument();
  });
});
