import { describe, expect, it } from "vitest";
import { extractQrCodeFromUrl } from "./useQrResolver";

describe("extractQrCodeFromUrl", () => {
  it("extracts the barcode when other query parameters follow it", () => {
    expect(
      extractQrCodeFromUrl("https://staging.boxwise.co/mobile.php?barcode=abc123&source=qr"),
    ).toBe("abc123");
  });

  it("decodes and trims the barcode parameter", () => {
    expect(extractQrCodeFromUrl("?barcode=%20abc%20123%20")).toBe("abc 123");
  });

  it("accepts a barcode-only scan and rejects missing or empty values", () => {
    expect(extractQrCodeFromUrl("barcode=abc123")).toBe("abc123");
    expect(extractQrCodeFromUrl("https://example.com/?other=value")).toBeUndefined();
    expect(extractQrCodeFromUrl("?barcode=%20%20")).toBeUndefined();
  });
});
