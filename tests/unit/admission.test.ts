import { describe, expect, it } from "vitest";
import { parseEntryCode, validAdmissionCount } from "../../src/features/admission/entry-code";

describe("entry pass input", () => {
  it("preserves the pass from the expected QR format", () => {
    expect(parseEntryCode("casuum:entry:" + "d".repeat(64))).toBe("d".repeat(64));
  });
  it("rejects unrelated QR codes and incomplete or padded tokens", () => {
    for (const value of [
      "https://example.test",
      "casuum:entry:abc",
      "casuum:entry:" + "z".repeat(64),
      "casuum:entry:" + "d".repeat(64) + " ",
    ])
      expect(parseEntryCode(value)).toBeNull();
  });
  it("only accepts whole positive quantities within the displayed maximum", () => {
    expect(validAdmissionCount(1, 2)).toBe(true);
    expect(validAdmissionCount(2, 2)).toBe(true);
    for (const count of [0, -1, 3, 1.5, Infinity, NaN])
      expect(validAdmissionCount(count, 2)).toBe(false);
  });
});
