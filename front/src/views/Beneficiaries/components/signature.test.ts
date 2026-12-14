import { describe, expect, it } from "vitest";
import { parseSignature, serializeSignature } from "./signature";

// Signature "Test" as stored by jquery.signature.js (shortened)
const LEGACY = '{"lines":[[[79,66.93],[79,67.93]],[[43,84.93],[46,83.93],[51,83.93]]]}';

describe("signature format", () => {
  it("reads and writes the format of jquery.signature.js", () => {
    const lines = parseSignature(LEGACY);
    expect(lines).toHaveLength(2);
    expect(lines[1][2]).toEqual([51, 83.93]);
    expect(serializeSignature(lines)).toBe(LEGACY);
  });

  it("treats missing and malformed signatures as blank", () => {
    expect(parseSignature(null)).toEqual([]);
    expect(parseSignature("")).toEqual([]);
    expect(parseSignature("not json")).toEqual([]);
    expect(parseSignature('{"lines":[[["a",1]]]}')).toEqual([]);
    expect(serializeSignature([])).toBeNull();
  });
});
