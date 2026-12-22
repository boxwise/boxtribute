import { vi, it, describe, expect, beforeEach } from "vitest";
import { screen, render, waitFor } from "tests/test-utils";
import { userEvent } from "@testing-library/user-event";
import { useAuth0 } from "@auth0/auth0-react";
import { mockAuthenticatedUser } from "mocks/hooks";
import { cache, tableConfigsVar } from "queries/cache";
import ProductsView from "./ProductsView";
import StandardProductsView from "./StandardProductsView";
import { PRODUCTS_QUERY } from "./components/ProductsContainer";
import { STANDARD_PRODUCTS_FOR_PRODUCTVIEW_QUERY } from "./components/StandardProductsContainer";

vi.setConfig({ testTimeout: 40_000 });

vi.mock("@auth0/auth0-react");
const mockedUseAuth0 = vi.mocked(useAuth0);

vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual("react-router-dom");
  return {
    ...actual,
    useNavigate: vi.fn(),
    Link: ({ to, children, ...props }: any) => (
      <a href={to} {...props}>
        {children}
      </a>
    ),
  };
});

const mockNavigate = vi.fn();

beforeEach(async () => {
  mockAuthenticatedUser(mockedUseAuth0, "dev_coordinator@boxaid.org");
  mockNavigate.mockClear();
  void cache.reset();
  tableConfigsVar(new Map());
  const { useNavigate } = await import("react-router-dom");
  vi.mocked(useNavigate).mockReturnValue(mockNavigate);
});

const clothes = { __typename: "ProductCategory", id: "1", name: "Clothes" };
const hygiene = { __typename: "ProductCategory", id: "2", name: "Hygiene" };
const sizeRange = { __typename: "SizeRange", id: "1", label: "Adults", sizes: [] };
const creator = { __typename: "User", id: "1", name: "Alice" };

const productElement = (overrides: Record<string, unknown>) => ({
  __typename: "Product",
  type: "Custom",
  gender: "none",
  deletedOn: null,
  category: clothes,
  standardProduct: null,
  sizeRange,
  base: { __typename: "Base", id: "1" },
  instockItemsCount: 5,
  transferItemsCount: 0,
  price: null,
  comment: null,
  inShop: false,
  createdOn: "2023-01-01T00:00:00.000Z",
  createdBy: creator,
  lastModifiedOn: null,
  lastModifiedBy: null,
  ...overrides,
});

const productsMock = {
  request: { query: PRODUCTS_QUERY, variables: { baseId: "1" } },
  result: {
    data: {
      products: {
        __typename: "ProductPage",
        totalCount: 3,
        elements: [
          productElement({ id: "1", name: "Hoodie", price: 12.5 }),
          productElement({
            id: "2",
            name: "T-Shirt",
            type: "StandardInstantiation",
            standardProduct: { __typename: "StandardProduct", id: "10" },
          }),
          productElement({
            id: "3",
            name: "Diapers",
            category: hygiene,
            createdOn: "2024-06-01T00:00:00.000Z",
          }),
        ],
      },
    },
  },
};

const enabledInstantiation = {
  __typename: "Product",
  id: "100",
  instockItemsCount: 2,
  transferItemsCount: 0,
  price: null,
  inShop: false,
  comment: null,
  createdOn: "2023-01-01T00:00:00.000Z",
  createdBy: creator,
  deletedOn: null,
};

const standardProductElement = (overrides: Record<string, unknown>) => ({
  __typename: "StandardProduct",
  gender: "none",
  category: clothes,
  sizeRange,
  version: 1,
  instantiation: null,
  ...overrides,
});

const standardProductsMock = {
  request: { query: STANDARD_PRODUCTS_FOR_PRODUCTVIEW_QUERY, variables: { baseId: "1" } },
  result: {
    data: {
      standardProducts: {
        __typename: "StandardProductPage",
        totalCount: 2,
        elements: [
          standardProductElement({
            id: "10",
            name: "Standard Shirt",
            instantiation: enabledInstantiation,
          }),
          standardProductElement({ id: "11", name: "Standard Pants" }),
        ],
      },
    },
  },
};

// Asserts that the given texts appear in the document in the given order
const expectInOrder = (texts: string[]) => {
  const elements = texts.map((text) => screen.getByText(text));
  elements.slice(1).forEach((element, index) => {
    expect(elements[index].compareDocumentPosition(element)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });
};

describe("ProductsView", () => {
  const renderProductsView = () =>
    render(<ProductsView />, {
      routePath: "/bases/:baseId/products",
      initialUrl: "/bases/1/products",
      mocks: [productsMock],
      addTypename: true,
    });

  it("groups products by category, sorts names within groups and hides default columns", async () => {
    renderProductsView();

    await screen.findByText("Clothes (2)");
    expectInOrder(["Clothes (2)", "Hoodie", "T-Shirt", "Hygiene (1)", "Diapers"]);
    expect(screen.queryByRole("columnheader", { name: /In Shop/ })).not.toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: /Name/ })).toBeInTheDocument();
  });

  it("searches the price and the created date columns", async () => {
    const user = userEvent.setup();
    renderProductsView();

    const searchInput = await screen.findByPlaceholderText(/search/i);
    await user.type(searchInput, "12.5");
    await waitFor(() => expect(screen.queryByText("Diapers")).not.toBeInTheDocument());
    expect(screen.getByText("Hoodie")).toBeInTheDocument();

    await user.clear(searchInput);
    await user.type(searchInput, "jun 2024");
    await waitFor(() => expect(screen.queryByText("Hoodie")).not.toBeInTheDocument());
    expect(screen.getByText("Diapers")).toBeInTheDocument();
  });

  it("filters rows with the global search", async () => {
    const user = userEvent.setup();
    renderProductsView();

    const searchInput = await screen.findByPlaceholderText(/search/i);
    await user.type(searchInput, "diap");

    await waitFor(() => expect(screen.queryByText("Hoodie")).not.toBeInTheDocument());
    expect(screen.getByText("Diapers")).toBeInTheDocument();
  });

  it("navigates to the edit page of custom and standard products on row click", async () => {
    const user = userEvent.setup();
    renderProductsView();

    await user.click(await screen.findByText("Hoodie"));
    expect(mockNavigate).toHaveBeenLastCalledWith("/bases/1/products/edit/1");

    await user.click(screen.getByText("T-Shirt"));
    expect(mockNavigate).toHaveBeenLastCalledWith("/bases/1/products/edit/standard/10");
  });
});

describe("StandardProductsView", () => {
  it("groups standard products and shows Disable or Enable depending on their state", async () => {
    render(<StandardProductsView />, {
      routePath: "/bases/:baseId/products/assort",
      initialUrl: "/bases/1/products/assort",
      mocks: [standardProductsMock],
      addTypename: true,
    });

    await screen.findByText("Clothes (2)");
    expect(screen.getByRole("button", { name: "Disable" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Enable" })).toBeInTheDocument();
  });
});
