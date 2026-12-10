import { describe, expect, it } from "vitest";
import {
  evaluateEligibility,
  filterPrograms,
  getCounties,
  getStates,
  getSupportedDraftProgramId,
  parseScreeningFormValues,
  validateZipInput,
} from "../../src/lib/programs";

describe("fictional programme discovery", () => {
  it("lists unique states and filters counties by state", () => {
    const states = getStates();
    expect(states.map((s) => s.code)).toEqual(["AZ", "OH", "UT", "WA"]);
    expect(getCounties("WA")).toEqual(["Bayview County", "Harbor County"]);
  });

  it("validates 5-digit ZIP codes and rejects malformed values", () => {
    expect(validateZipInput("")).toEqual({ valid: true, normalized: "" });
    expect(validateZipInput(" 98520 ")).toEqual({ valid: true, normalized: "98520" });
    expect(validateZipInput("123").valid).toBe(false);
    expect(validateZipInput("abcde").valid).toBe(false);
  });

  it("filters programmes by state, county, and ZIP code", () => {
    expect(filterPrograms({ state: "WA" }).programs).toHaveLength(2);
    expect(filterPrograms({ state: "WA", county: "Harbor County" }).programs.map((p) => p.id)).toEqual(["harbor"]);
    expect(filterPrograms({ zip: "84720" }).programs.map((p) => p.id)).toEqual(["cedar"]);
    expect(filterPrograms({ zip: "10001" }).programs).toHaveLength(0);
    expect(filterPrograms({ zip: "bad" }).zipError).toBeTruthy();
  });
});

describe("preliminary eligibility demonstration screener", () => {
  it("rejects blank numeric entries and accepts an explicit zero monthly income", () => {
    const blankIncome = parseScreeningFormValues({
      householdSize: "2",
      monthlyIncome: "   ",
      monthsOwed: "2",
      arrearsAmount: "2000",
    });
    expect(blankIncome.ok).toBe(false);

    const zeroIncome = parseScreeningFormValues({
      householdSize: "2",
      monthlyIncome: "0",
      monthsOwed: "2",
      arrearsAmount: "2000",
    });
    expect(zeroIncome).toEqual({
      ok: true,
      householdSize: 2,
      monthlyIncome: 0,
      monthsOwed: 2,
      arrearsAmount: 2000,
    });
  });

  it("returns likely-match when all fictional agency policies are met and explains award caps when exceeded", () => {
    const result = evaluateEligibility({
      jurisdiction: "harbor",
      householdSize: 2,
      monthlyIncome: 3200,
      hardship: "unexpected-expense",
      monthsOwed: 3,
      arrearsAmount: 3000,
    });
    expect(result.outcome).toBe("likely-match");
    expect(result.canStartDraft).toBe(true);
    expect(result.capNotice).toBeNull();
    expect(result.checks.every((c) => c.passed)).toBe(true);

    const overCap = evaluateEligibility({
      jurisdiction: "harbor",
      householdSize: 2,
      monthlyIncome: 3200,
      hardship: "lost-income",
      monthsOwed: 4,
      arrearsAmount: 15000,
    });
    expect(overCap.outcome).toBe("likely-match");
    expect(overCap.canStartDraft).toBe(true);
    expect(overCap.capNotice).toContain("$9,000");
    expect(overCap.capNotice).toContain("$15,000");
    expect(overCap.checks.find((c) => c.id === "expenses")?.detail).toContain("$9,000");
  });

  it("returns partial-match when only the fictional month cap is exceeded", () => {
    const result = evaluateEligibility({
      jurisdiction: "cedar",
      householdSize: 1,
      monthlyIncome: 2800,
      hardship: "lost-income",
      monthsOwed: 5,
      arrearsAmount: 5000,
    });
    expect(result.outcome).toBe("partial-match");
    expect(result.canStartDraft).toBe(true);
    expect(result.capNotice).toContain("$4,500");
  });

  it("rejects disallowed hardship reasons, excess income, or closed programmes", () => {
    const wrongHardship = evaluateEligibility({
      jurisdiction: "cedar",
      householdSize: 2,
      monthlyIncome: 2500,
      hardship: "unexpected-expense",
      monthsOwed: 2,
      arrearsAmount: 2000,
    });
    expect(wrongHardship.outcome).toBe("ineligible");
    expect(wrongHardship.canStartDraft).toBe(false);

    const closedProgram = evaluateEligibility({
      jurisdiction: "bayview",
      householdSize: 1,
      monthlyIncome: 1500,
      hardship: "lost-income",
      monthsOwed: 1,
      arrearsAmount: 1000,
    });
    expect(closedProgram.outcome).toBe("ineligible");

    const outsideArea = evaluateEligibility({
      jurisdiction: "other",
      householdSize: 2,
      monthlyIncome: 2000,
      hardship: "lost-income",
      monthsOwed: 2,
      arrearsAmount: 2000,
    });
    expect(outsideArea.outcome).toBe("ineligible");
  });

  it("allowlists only draft-supported fictional programmes for URL/form handoffs", () => {
    expect(getSupportedDraftProgramId("harbor")).toBe("harbor");
    expect(getSupportedDraftProgramId("cedar")).toBe("cedar");
    expect(getSupportedDraftProgramId("oakridge")).toBe("oakridge");
    expect(getSupportedDraftProgramId("mesa")).toBeUndefined();
    expect(getSupportedDraftProgramId("bayview")).toBeUndefined();
    expect(getSupportedDraftProgramId("other")).toBeUndefined();
    expect(getSupportedDraftProgramId("")).toBeUndefined();
    expect(getSupportedDraftProgramId("https://evil.example")).toBeUndefined();
    expect(getSupportedDraftProgramId(null)).toBeUndefined();
  });
});
