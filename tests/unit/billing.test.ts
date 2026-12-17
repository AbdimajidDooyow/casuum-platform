import { it, expect } from "vitest";
import { parsePrice, price, priceInput } from "@/features/billing/price";
import { simulationAllowed } from "@/features/billing/terms";

it("converts catalog prices exactly and rejects rounding and malformed values", () => {
  expect(parsePrice("10.09")).toBe(1009);
  expect(parsePrice("0.1")).toBe(10);
  expect(parsePrice("999999999.99")).toBe(99999999999);
  expect(price(101, "USD", "en")).toContain("1.01");
  for (const v of ["", "-1", "2.345", "1e5", "1000000000", "NaN", "0x20"])
    expect(parsePrice(v)).toBeNull();
});
it("keeps Somali shilling prices in whole units from entry to display", () => {
  expect(parsePrice("12000", "SOS")).toBe(12000);
  expect(parsePrice("12.55", "SOS")).toBeNull();
  expect(priceInput(12000, "SOS")).toBe("12000");
  expect(price(12000, "SOS", "en")).toContain("12,000");
  expect(priceInput(12000, "USD")).toBe("120.00");
});
it("only enables simulation in development against the exact local gateway", () => {
  const url = "http://127.0.0.1:57421";
  expect(simulationAllowed("development", url)).toBe(true);
  for (const env of ["production", "test", undefined])
    expect(simulationAllowed(env, url)).toBe(false);
  for (const target of ["https://example.org", url + "@example.org", undefined])
    expect(simulationAllowed("development", target)).toBe(false);
});
