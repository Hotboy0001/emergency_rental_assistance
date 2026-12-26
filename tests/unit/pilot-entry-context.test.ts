import { describe, expect, it } from "vitest";
import { pilotContextUrl, pilotEntryContext } from "../../src/features/pilot/entry-context";

describe("pilot resource entry context", () => {
  it("preserves only supported states and topics across account entry", () => {
    expect(pilotEntryContext("NE", "rent")).toEqual({ state: "NE", topic: "rent" });
    expect(pilotContextUrl("/pilot", "AK", "shelter")).toBe("/pilot?state=AK&topic=shelter");
    expect(pilotContextUrl("/pilot/account", undefined, "affordable")).toBe("/pilot/account?topic=affordable");
  });

  it("discards arbitrary redirects, duplicate parameters and invalid values", () => {
    expect(pilotContextUrl("/pilot/account", ["NE"], "https://example.com")).toBe("/pilot/account");
    expect(pilotContextUrl("/pilot", "../admin", "rent&next=https://example.com")).toBe("/pilot");
  });
});
