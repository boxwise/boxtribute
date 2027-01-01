// jest-dom adds custom jest matchers for asserting on DOM nodes.
// allows you to do things like:
// expect(element).toHaveTextContent(/react/i)
// learn more: https://github.com/testing-library/jest-dom
import "@testing-library/jest-dom";
import "@boxtribute/shared-components/utils/i18n";
import { vi } from "vitest";

Object.defineProperty(window, "matchMedia", {
  // workaround for window.matchMedia not found used by chakraUI, see https://github.com/vitest-dev/vitest/issues/821 for more information
  writable: true,
  value: vi.fn().mockImplementation((query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(), // deprecated
    removeListener: vi.fn(), // deprecated
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});

// needed to avoid "running clear() on undefined" when executing `pnpm test` outside docker or CI
const mockLocalStorage = (() => {
  let store = {} as Storage;

  return {
    getItem(key: string) {
      return store[key];
    },

    setItem(key: string, value: string) {
      store[key] = value;
    },

    removeItem(key: string) {
      delete store[key];
    },

    clear() {
      store = {} as Storage;
    },
  };
})();

Object.defineProperty(window, "localStorage", {
  value: mockLocalStorage,
});
