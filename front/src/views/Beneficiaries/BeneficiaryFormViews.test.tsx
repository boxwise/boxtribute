import { it, describe, expect, vi, beforeEach } from "vitest";
import { userEvent } from "@testing-library/user-event";
import { screen, render, waitFor, within, fireEvent } from "tests/test-utils";
import { mockedCreateToast } from "tests/setupTests";
import { selectOptionInSelectField } from "tests/helpers";
import { cache } from "queries/cache";
import { selectedBaseAtom, organisationAtom } from "stores/globalPreferenceStore";
import { base2 } from "mocks/bases";
import { organisation2 } from "mocks/organisations";
import { BASE_OPTIONS_FOR_BENEFICIARY_FORM_QUERY } from "./hooks/useBeneficiaryFormBase";
import { ADJUST_CREDIT_FOR_BENEFICIARIES } from "./hooks/useAdjustCredit";
import { REGISTER_SERVICES_FOR_BENEFICIARIES } from "./hooks/useBeneficiariesActions";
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
        freeshopCurrencyName: "Tokens",
        services: [{ __typename: "Service", id: "3", name: "Haircut" }],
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
  comment: "",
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
  signed: false,
  registered: false,
  email: "zoe@example.org",
  phoneNumber: null,
  customTextField1: null,
  customTextField2: null,
  customNumberField: null,
  customDateField: null,
  signature: null,
  dateOfSignature: null,
  balance: 0,
  transactions: [],
  serviceUsages: [],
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
              gender: "Diverse",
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

const familyMember = (overrides: Record<string, any> = {}) => ({
  __typename: "Beneficiary",
  id: "6",
  firstName: "Max",
  lastName: "Adams",
  age: 3000,
  gender: "Male",
  groupIdentifier: "1001",
  tags: [{ __typename: "Tag", id: "20", name: "refugee", color: "#f37167" }],
  comment: "Kid",
  lastModifiedOn: "2026-01-02T10:00:00Z",
  familyHead: { __typename: "Beneficiary", id: "5" },
  ...overrides,
});

const transaction = (overrides: Record<string, any> = {}) => ({
  __typename: "Transaction",
  id: "1",
  value: 10,
  amount: 0,
  description: "Welcome",
  createdOn: "2026-03-01T10:00:00Z",
  createdBy: { __typename: "User", name: "Ada" },
  product: null,
  ...overrides,
});

const tabNames = () => screen.getAllByRole("tab").map((tab) => tab.textContent);
const columnValues = (testId: string, column: number) =>
  within(screen.getByTestId(testId))
    .getAllByRole("row")
    .slice(1)
    .map((row) => within(row).getAllByRole("cell")[column].textContent);

describe("Tabs of the EditBeneficiaryView", () => {
  it("only offers the profile and the privacy declaration without further data", async () => {
    renderEdit(beneficiary());

    await screen.findByLabelText(/first name/i);
    expect(tabNames()).toEqual(["PROFILE", "PRIVACY DECLARATION"]);
  });

  it("offers the tabs with data between the profile and the privacy declaration", async () => {
    renderEdit(
      beneficiary({
        familyMembers: [familyMember(), familyMember({ id: "7" })],
        balance: 7,
        transactions: [
          transaction(),
          transaction({
            id: "2",
            value: -3,
            amount: 1,
            createdOn: "2026-03-02T10:00:00Z",
            product: { __typename: "Product", name: "Shirt", gender: "Men" },
          }),
        ],
        serviceUsages: [
          {
            __typename: "ServiceUsage",
            service: { __typename: "Service", name: "Haircut" },
            usedOn: "2026-03-03T10:00:00Z",
            registeredBy: { __typename: "User", name: "Bob" },
          },
        ],
      }),
    );

    await screen.findByLabelText(/first name/i);
    expect(tabNames()).toEqual([
      "PROFILE",
      "FAMILY MEMBERS (2)",
      "TOKENS (7)",
      "PURCHASES (1)",
      "SERVICES (1)",
      "PRIVACY DECLARATION",
    ]);
  });

  it("hides the balance tab if the beneficiary never received tokens", async () => {
    renderEdit(
      beneficiary({
        balance: -3,
        transactions: [
          transaction({
            value: -3,
            amount: 1,
            product: { __typename: "Product", name: "Shirt", gender: "none" },
          }),
        ],
      }),
    );

    await screen.findByLabelText(/first name/i);
    expect(tabNames()).toEqual(["PROFILE", "PURCHASES (1)", "PRIVACY DECLARATION"]);
  });

  it("sorts the family members by last modification and opens them on click", async () => {
    const user = userEvent.setup();
    render(<EditBeneficiaryView />, {
      routePath: "/bases/:baseId/beneficiaries/:id/edit",
      initialUrl: "/bases/2/beneficiaries/5/edit",
      mocks: [
        baseMock,
        {
          request: { query: BENEFICIARY_DETAILS_QUERY, variables: { id: "5" } },
          result: {
            data: {
              beneficiary: beneficiary({
                familyHead: null,
                familyMembers: [
                  familyMember({
                    id: "6",
                    firstName: "Old",
                    lastModifiedOn: "2025-01-01T10:00:00Z",
                  }),
                  familyMember({ id: "7", firstName: "New", age: 100 }),
                ],
              }),
            },
          },
        },
      ],
      cache,
      addTypename: true,
      jotaiAtoms,
    });

    await user.click(await screen.findByRole("tab", { name: "FAMILY MEMBERS (2)" }));
    expect(columnValues("family-members-table", 1)).toEqual(["New", "Old"]);
    expect(columnValues("family-members-table", 3)).toEqual(["3 mo", "8 yrs"]);
    expect(columnValues("family-members-table", 7)).toEqual(["Jan 2nd, 2026", "Jan 1st, 2025"]);

    await user.click(screen.getByRole("columnheader", { name: /^First name/ }));
    expect(columnValues("family-members-table", 1)).toEqual(["New", "Old"]);
    await user.click(screen.getByRole("columnheader", { name: /^First name/ }));
    expect(columnValues("family-members-table", 1)).toEqual(["Old", "New"]);
  });

  it("lists the credits on the balance tab, newest first", async () => {
    const user = userEvent.setup();
    renderEdit(
      beneficiary({
        balance: 4,
        transactions: [
          transaction({ id: "1", value: 1, description: "First" }),
          transaction({
            id: "2",
            value: 3,
            description: "Second",
            createdOn: "2026-04-01T10:00:00Z",
          }),
          transaction({
            id: "3",
            value: -2,
            amount: 1,
            product: { __typename: "Product", name: "Hat", gender: "none" },
          }),
        ],
      }),
    );

    await user.click(await screen.findByRole("tab", { name: "TOKENS (4)" }));
    expect(screen.getByRole("columnheader", { name: "Tokens Given" })).toBeInTheDocument();
    expect(screen.getByText(/Current balance:/)).toHaveTextContent("Current balance: 4 Tokens.");
    expect(columnValues("balance-table", 1)).toEqual(["Second", "First"]);
    expect(columnValues("balance-table", 3)).toEqual(["Apr 1st, 2026", "Mar 1st, 2026"]);
    expect(screen.getByRole("button", { name: "Give Tokens" })).toBeInTheDocument();
  });

  it("gives credit to the family of the beneficiary", async () => {
    const user = userEvent.setup();
    const details = beneficiary({
      transactions: [transaction({ id: "1", value: 3, createdOn: "2026-03-01T10:00:00Z" })],
      balance: 3,
    });
    const adjustCreditMock = {
      request: {
        query: ADJUST_CREDIT_FOR_BENEFICIARIES,
        variables: {
          updateInput: {
            baseId: 2,
            familyHeadIds: [7],
            creditPerFamily: 0,
            creditPerAdult: 2,
            creditPerChild: 0,
            treatBeneficiaryWithoutDobAsAdult: false,
          },
        },
      },
      result: {
        data: {
          adjustCreditForBeneficiaries: {
            __typename: "BeneficiariesResult",
            updatedBeneficiaries: [{ __typename: "Beneficiary", id: "7" }],
          },
        },
      },
    };
    renderEdit(details, [
      adjustCreditMock,
      {
        request: { query: BENEFICIARY_DETAILS_QUERY, variables: { id: "5" } },
        result: { data: { beneficiary: { ...details, balance: 5 } } },
      },
    ]);

    await user.click(await screen.findByRole("tab", { name: "TOKENS (3)" }));
    await user.click(screen.getByRole("button", { name: "Give Tokens" }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("1001 Sam Smith")).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Save" })).toBeDisabled();

    await user.clear(within(dialog).getByLabelText("Give Tokens per adult"));
    await user.type(within(dialog).getByLabelText("Give Tokens per adult"), "2");
    await user.click(within(dialog).getByRole("button", { name: "Save" }));

    await waitFor(() =>
      expect(mockedCreateToast).toHaveBeenCalledWith({
        type: "info",
        message: "Successfully gave Tokens to one family",
      }),
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    // The form around the tab is not submitted, so the view is not left
    expect(
      screen.queryByRole("heading", { name: "/bases/2/beneficiaries" }),
    ).not.toBeInTheDocument();
    expect(mockedCreateToast).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("tab", { name: "TOKENS (5)" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  it("lists the purchases with the gender of the product unless it is none", async () => {
    const user = userEvent.setup();
    renderEdit(
      beneficiary({
        transactions: [
          transaction({
            id: "2",
            value: -3,
            amount: 2,
            product: { __typename: "Product", name: "Shirt", gender: "Men" },
          }),
          transaction({
            id: "3",
            value: -1,
            amount: 1,
            createdOn: "2026-02-01T10:00:00Z",
            product: { __typename: "Product", name: "Hat", gender: "none" },
          }),
          transaction({
            id: "4",
            value: 0,
            amount: 0,
            product: { __typename: "Product", name: "Free", gender: "none" },
          }),
        ],
      }),
    );

    await user.click(await screen.findByRole("tab", { name: "PURCHASES (2)" }));
    expect(columnValues("purchases-table", 0)).toEqual(["Shirt Men", "Hat"]);
    expect(columnValues("purchases-table", 1)).toEqual(["2", "1"]);
    expect(columnValues("purchases-table", 2)).toEqual(["3", "1"]);
    expect(screen.getByRole("link", { name: "New Purchase" })).toHaveAttribute(
      "href",
      expect.stringMatching(/\?action=check_out&people_id=5$/),
    );
  });

  it("registers services for the beneficiary and reloads the usages", async () => {
    const user = userEvent.setup();
    const usage = {
      __typename: "ServiceUsage",
      service: { __typename: "Service", name: "Haircut" },
      usedOn: "2026-03-03T10:00:00Z",
      registeredBy: { __typename: "User", name: "Bob" },
    };
    renderEdit(beneficiary({ serviceUsages: [usage] }), [
      {
        request: {
          query: REGISTER_SERVICES_FOR_BENEFICIARIES,
          variables: { ids: [5], serviceIds: [3] },
        },
        result: {
          data: {
            registerServicesForBeneficiaries: {
              __typename: "BeneficiariesServicesOperationResult",
              updatedBeneficiaries: [{ __typename: "Beneficiary", id: "5" }],
              invalidBeneficiaryIds: [],
              serviceErrorInfo: null,
            },
          },
        },
      },
      {
        request: { query: BENEFICIARY_DETAILS_QUERY, variables: { id: "5" } },
        result: {
          data: {
            beneficiary: beneficiary({
              serviceUsages: [
                usage,
                { ...usage, usedOn: "2026-04-03T10:00:00Z", registeredBy: null },
              ],
            }),
          },
        },
      },
    ]);

    await user.click(await screen.findByRole("tab", { name: "SERVICES (1)" }));
    expect(columnValues("services-table", 0)).toEqual(["Haircut"]);
    await user.click(screen.getByTestId("use-services-button"));
    await user.click(await screen.findByText("Type to find services"));
    await user.click(await screen.findByRole("option", { name: "Haircut" }));
    await user.click(screen.getByTestId("use-services-button-confirm"));

    expect(await screen.findByRole("tab", { name: "SERVICES (2)" })).toBeInTheDocument();
    expect(columnValues("services-table", 1)).toEqual(["Apr 3rd, 2026", "Mar 3rd, 2026"]);
  });
});

describe("Privacy declaration tab", () => {
  const mockCanvas = () => {
    HTMLCanvasElement.prototype.getContext = vi.fn(() => ({
      clearRect: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      stroke: vi.fn(),
    })) as any;
  };
  // jsdom pointer events do not support coordinates, mouse events with the pointer event type do
  const draw = (canvas: HTMLElement) => {
    const pointerEvent = (type: string, clientX: number, clientY: number) =>
      fireEvent(canvas, new MouseEvent(type, { bubbles: true, clientX, clientY }));
    pointerEvent("pointerdown", 10, 20);
    pointerEvent("pointermove", 30, 40);
    pointerEvent("pointerup", 30, 40);
  };

  it("fills in the names of the organisation and the beneficiary", async () => {
    const user = userEvent.setup();
    renderEdit(beneficiary());

    await user.click(await screen.findByRole("tab", { name: "PRIVACY DECLARATION" }));
    const declaration = screen.getByTestId("privacy-declaration");
    expect(declaration).toHaveTextContent("I, Zoe Adams, agree");
    expect(declaration).toHaveTextContent("Boxcare does not share your personal information");
    expect(screen.getByRole("option", { name: "English" })).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: "PROFILE" }));
    await user.clear(screen.getByLabelText(/first name/i));
    await user.clear(screen.getByLabelText(/surname/i));
    await user.click(screen.getByRole("tab", { name: "PRIVACY DECLARATION" }));
    expect(screen.getByTestId("privacy-declaration")).toHaveTextContent("I, ***, agree");
  });

  it("shows the stored signature of a signed beneficiary without clear button", async () => {
    mockCanvas();
    const user = userEvent.setup();
    renderEdit(
      beneficiary({
        signed: true,
        signature: JSON.stringify({
          lines: [
            [
              [1, 2],
              [3, 4],
            ],
          ],
        }),
        dateOfSignature: "2026-12-01",
      }),
    );

    await user.click(await screen.findByRole("tab", { name: "PRIVACY DECLARATION" }));
    expect(screen.getByText("Signed on: Dec 1st, 2026")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Signature" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Clear" })).not.toBeInTheDocument();
  });

  it("sends the drawn signature with the update", async () => {
    mockCanvas();
    const user = userEvent.setup();
    renderEdit(beneficiary(), [
      {
        request: { query: UPDATE_BENEFICIARY_MUTATION },
        variableMatcher: (variables) =>
          variables.updateInput.signature ===
          JSON.stringify({
            lines: [
              [
                [10, 20],
                [30, 40],
              ],
            ],
          }),
        result: { data: { updateBeneficiary: { __typename: "Beneficiary", id: "5" } } },
      },
    ]);

    await user.click(await screen.findByRole("tab", { name: "PRIVACY DECLARATION" }));
    draw(screen.getByRole("img", { name: "Signature pad" }));
    await user.click(screen.getByRole("button", { name: /^save$/i }));

    expect(
      await screen.findByRole("heading", { name: "/bases/2/beneficiaries" }),
    ).toBeInTheDocument();
  });

  it("uses the entered name and sends the signature when creating a beneficiary", async () => {
    mockCanvas();
    const user = userEvent.setup();
    renderCreate([
      {
        request: { query: CREATE_BENEFICIARY_MUTATION },
        variableMatcher: (variables) =>
          variables.creationInput.firstName === "Ann" &&
          variables.creationInput.signature ===
            JSON.stringify({
              lines: [
                [
                  [10, 20],
                  [30, 40],
                ],
              ],
            }),
        result: { data: { createBeneficiary: { __typename: "Beneficiary", id: "99" } } },
      },
    ]);

    await user.click(await screen.findByLabelText("Head of household"));
    await user.type(screen.getByLabelText(/first name/i), "Ann");
    await user.type(screen.getByLabelText(/surname/i), "Lee");
    await user.type(screen.getByLabelText(/case number/i), "123");
    await user.click(screen.getByRole("tab", { name: "PRIVACY DECLARATION" }));
    expect(screen.getByTestId("privacy-declaration")).toHaveTextContent("I, Ann Lee, agree");
    draw(screen.getByRole("img", { name: "Signature pad" }));
    await user.click(screen.getByRole("button", { name: /^save$/i }));

    expect(
      await screen.findByRole("heading", { name: "/bases/2/beneficiaries" }),
    ).toBeInTheDocument();
  });

  it("returns to the profile tab if the form is invalid", async () => {
    mockCanvas();
    const user = userEvent.setup();
    renderCreate([]);

    await user.click(await screen.findByRole("tab", { name: "PRIVACY DECLARATION" }));
    await user.click(screen.getByRole("button", { name: /^save$/i }));
    expect(await screen.findAllByText("This field is required.")).not.toHaveLength(0);
    expect(screen.getByRole("tab", { name: "PROFILE" })).toHaveAttribute("aria-selected", "true");
  });

  it("does not send a cleared signature", async () => {
    mockCanvas();
    const user = userEvent.setup();
    renderEdit(beneficiary(), [
      {
        request: { query: UPDATE_BENEFICIARY_MUTATION },
        variableMatcher: (variables) => !("signature" in variables.updateInput),
        result: { data: { updateBeneficiary: { __typename: "Beneficiary", id: "5" } } },
      },
    ]);

    await user.click(await screen.findByRole("tab", { name: "PRIVACY DECLARATION" }));
    draw(screen.getByRole("img", { name: "Signature pad" }));
    await user.click(screen.getByRole("button", { name: "Clear" }));
    await user.click(screen.getByRole("button", { name: /^save$/i }));

    expect(
      await screen.findByRole("heading", { name: "/bases/2/beneficiaries" }),
    ).toBeInTheDocument();
  });
});
