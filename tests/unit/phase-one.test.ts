import { describe, expect, it } from "vitest";
import { canViewApplication } from "../../src/lib/access";
import { completion, sampleProfile } from "../../src/lib/profile";

describe("profile progress", () => {
  it("credits only completed checks", () => {
    expect(completion(sampleProfile)).toBe(60);
    expect(completion([...sampleProfile.slice(0,6),"Pending","Manual review"])).toBe(60);
    expect(completion([...sampleProfile.slice(0,6),"Complete","Complete"])).toBe(100);
  });
});

describe("scoped application access", () => {
  const record = {tenantId:"north",applicantId:"applicant-1",landlordIds:["landlord-1"],caseworkerIds:["reviewer-1"]};
  it("denies cross-tenant and unassigned landlord access", () => {
    expect(canViewApplication({tenantId:"south",userId:"landlord-1",role:"landlord"},record)).toBe(false);
    expect(canViewApplication({tenantId:"north",userId:"landlord-2",role:"landlord"},record)).toBe(false);
    expect(canViewApplication({tenantId:"north",userId:"landlord-1",role:"landlord"},record)).toBe(true);
  });
  it("does not give a platform administrator implicit application access", () => {
    expect(canViewApplication({tenantId:"north",userId:"operator",role:"platform-admin"},record)).toBe(false);
  });
});