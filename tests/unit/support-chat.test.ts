import { describe, expect, it } from "vitest";
import { isPublicChatPath, parseTawkSettings, supportPhoneHref } from "../../src/lib/support-chat";

describe("customer support configuration", () => {
  it("accepts only public embed identifiers", () => {
    expect(parseTawkSettings("0123456789abcdef01234567", "widget123")).toEqual({
      propertyId: "0123456789abcdef01234567", widgetId: "widget123",
    });
    expect(parseTawkSettings(undefined, "widget123")).toBeNull();
    expect(parseTawkSettings("0123456789abcdef01234567", "../other")).toBeNull();
  });

  it("limits the hosted widget to public resource pages", () => {
    expect(isPublicChatPath("/")).toBe(true);
    expect(isPublicChatPath("/contact")).toBe(true);
    for (const path of ["/pilot", "/pilot/sign-up", "/account", "/workspace/applicant", "/sign-in", "/demo-programmes"]) {
      expect(isPublicChatPath(path)).toBe(false);
    }
    expect(supportPhoneHref).toBe("tel:+19163884931");
  });
});
