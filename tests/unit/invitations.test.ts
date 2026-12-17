import { describe, it, expect } from "vitest";
import {
  invitationFile,
  replyPayload,
  whatsappLink,
} from "../../src/features/guest-invitation/presentation";

describe("invitation presentation", () => {
  it("preserves the secret fragment within a prefilled WhatsApp message", () => {
    const guestLink = "https://casuum.example/en/i#" + "a".repeat(64);
    const target = new URL(whatsappLink(guestLink, "en"));
    expect(target.origin).toBe("https://wa.me");
    expect(target.searchParams.get("text")).toContain(guestLink);
  });
  it("escapes personalized content in a standalone invitation file", () => {
    const file = invitationFile({
      title: "Dinner <script>",
      guest: "Asha & Hanad",
      when: "2028-01-01T12:00:00Z",
      timezone: "Africa/Mogadishu",
      venue: "",
      paper: "#ffffff",
      ink: "#202020",
      lang: "en",
    });
    expect(file).toContain("Dinner &lt;script&gt;");
    expect(file).toContain("Asha &amp; Hanad");
    expect(file).not.toContain("<script>");
  });
});
describe("reply choices", () => {
  it("uses an explicit decline without carrying pending extra places", () => {
    const form = new FormData();
    form.set("decision", "decline");
    form.set("count", "3");
    form.set("extra", "2");
    expect(replyPayload(form)).toEqual({ count: 0, extra: 0 });
  });
  it("requires a positive headcount and a bounded number of extra places", () => {
    const form = new FormData();
    form.set("count", "2");
    form.set("extra", "1");
    expect(replyPayload(form)).toEqual({ count: 2, extra: 1 });
    form.set("extra", "101");
    expect(replyPayload(form)).toBeNull();
    form.set("count", "");
    form.set("extra", "0");
    expect(replyPayload(form)).toBeNull();
  });
});
