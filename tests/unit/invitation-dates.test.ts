import { expect, test } from "vitest";
import { invitationStamp } from "@/i18n/locale";

test("Somali invitation dates and time periods preserve the event timezone", () => {
  const zone = "Africa/Mogadishu";
  const midnight = "2028-06-30T21:00:00Z";
  expect(invitationStamp(midnight, "so", zone, "date")).toBe("Luulyo 1, 2028");
  expect(invitationStamp(midnight, "so", zone, "time")).toBe("12:00 GH");
  expect(invitationStamp("2028-06-15T15:00:00Z", "so", zone, "date")).toBe("Juun 15, 2028");
  expect(invitationStamp("2028-06-15T15:00:00Z", "so", zone, "time")).toBe("6:00 GD");
  expect(invitationStamp(midnight, "en", zone, "date")).toBe("July 1, 2028");
});
