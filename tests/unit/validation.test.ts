import { describe, it, expect } from "vitest";
import { parseGuestCsv, csvLine } from "../../src/features/guests/csv";
import { zonedDateTime } from "../../src/lib/schedule";
describe("guest CSV", () => {
  it("round trips quoted cells and Somali names", () => {
    const text =
      csvLine(["name", "seats", "contact", "group_name"]) +
      csvLine(['Sahra, "Noor"', 2, "", "Qoyska"]);
    expect(parseGuestCsv(text)).toEqual([
      { name: 'Sahra, "Noor"', seats: 2, contact: "", group_name: "Qoyska" },
    ]);
  });
  it("rejects duplicate rows, unclosed quotes and ambiguous headers", () => {
    for (const body of [
      "name,seats,contact,group_name\na,2,,\nA,3,,",
      'name,seats,contact,group_name\n"a,1,,',
      "name,seats,contact,contact\na,2,,",
    ])
      expect(parseGuestCsv(body)).toBeNull();
  });
  it("neutralizes formula-like text in exports", () =>
    expect(csvLine(["=1+1", "@name"])).toBe('"\'=1+1","\'@name"\r\n'));
});
describe("event local time", () => {
  it("converts Mogadishu wall time to UTC", () =>
    expect(zonedDateTime("2027-06-01", "18:30", "Africa/Mogadishu")).toBe(
      "2027-06-01T15:30:00.000Z",
    ));
  it("rejects nonexistent clock and calendar dates", () => {
    expect(zonedDateTime("2027-03-14", "02:30", "America/New_York")).toBeNull();
    expect(zonedDateTime("2027-02-30", "17:00", "UTC")).toBeNull();
  });
});
