import { beforeEach, describe, expect, it, vi } from "vitest";
import { signInWithPilotEmail, signInWithPilotFacebook, signInWithPilotGoogle, signUpWithPilotEmail, signOutPilot, verifyPilotPhone } from "../../src/features/pilot/actions";

const { auth, getPilotSettings, headers, setCookie } = vi.hoisted(() => ({
  auth: {
    signInWithOAuth: vi.fn(),
    signInWithOtp: vi.fn(),
    verifyOtp: vi.fn(),
    getUser: vi.fn(),
    signOut: vi.fn(),
    mfa: { enroll: vi.fn(), challenge: vi.fn(), verify: vi.fn() },
  },
  getPilotSettings: vi.fn(),
  headers: vi.fn(),
  setCookie: vi.fn(),
}));

vi.mock("next/headers", () => ({ headers, cookies: async () => ({ set: setCookie }) }));
vi.mock("@supabase/ssr", () => ({ createServerClient: () => ({ auth }) }));
vi.mock("../../src/features/pilot/config", async (importOriginal) => ({
  ...await importOriginal<typeof import("../../src/features/pilot/config")>(),
  getPilotSettings,
}));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => { throw new Error(`Redirect to ${path}`); },
}));

function form(fields: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

const origin = "http://localhost:3108";
const email = "tester@example.test";
const phone = "+12025550123";

describe("pilot sign-in actions", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    headers.mockResolvedValue(new Headers({ origin }));
    getPilotSettings.mockReturnValue({ origin, emailEnabled: true, phoneEnabled: true });
  });

  it("starts Google with a callback at the configured origin", async () => {
    auth.signInWithOAuth.mockResolvedValue({ data: { url: "https://accounts.google.com/example" }, error: null });
    await expect(signInWithPilotGoogle()).rejects.toThrow("Redirect to https://accounts.google.com/example");
    expect(auth.signInWithOAuth).toHaveBeenCalledWith({
      provider: "google",
      options: { redirectTo: `${origin}/pilot/callback`, skipBrowserRedirect: true },
    });
  });

  it("keeps only validated resource context during Google sign-in", async () => {
    auth.signInWithOAuth.mockResolvedValue({ data: { url: "https://accounts.google.com/example" }, error: null });
    await expect(signInWithPilotGoogle(true, "NE", "rent")).rejects.toThrow("Redirect to https://accounts.google.com/example");
    expect(setCookie).toHaveBeenCalledWith("hb_pilot_intent", JSON.stringify({ state: "NE", topic: "rent" }),
      expect.objectContaining({ httpOnly: true, sameSite: "lax", path: "/pilot" }));
  });

  it("starts Facebook only when enabled and preserves the resource context", async () => {
    await expect(signInWithPilotFacebook(true, "NE", "rent")).rejects.toThrow("Redirect to /pilot/sign-up?notice=unavailable");
    expect(auth.signInWithOAuth).not.toHaveBeenCalled();
    getPilotSettings.mockReturnValue({ origin, facebookEnabled: true });
    auth.signInWithOAuth.mockResolvedValue({ data: { url: "https://www.facebook.com/example" }, error: null });
    await expect(signInWithPilotFacebook(true, "NE", "rent")).rejects.toThrow("Redirect to https://www.facebook.com/example");
    expect(auth.signInWithOAuth).toHaveBeenCalledWith({
      provider: "facebook", options: { redirectTo: `${origin}/pilot/callback`, skipBrowserRedirect: true },
    });
    expect(setCookie).toHaveBeenCalledWith("hb_pilot_intent", JSON.stringify({ state: "NE", topic: "rent" }),
      expect.objectContaining({ httpOnly: true, path: "/pilot" }));
  });

  it("sends email and requires a provider-confirmed code before opening the account", async () => {
    auth.signInWithOtp.mockResolvedValue({ error: null });
    await expect(signInWithPilotEmail({}, form({ email, intent: "send" })))
      .resolves.toMatchObject({ contact: email, pending: true });
    expect(auth.signInWithOtp).toHaveBeenCalledWith({ email, options: { shouldCreateUser: false } });

    const verification = form({ email, code: "123456", intent: "verify" });
    auth.verifyOtp.mockResolvedValueOnce({ error: new Error(), data: {} });
    await expect(signInWithPilotEmail({}, verification)).resolves.toMatchObject({ pending: true });
    auth.verifyOtp.mockResolvedValueOnce({ error: null, data: { session: {} } });
    await expect(signInWithPilotEmail({}, verification)).rejects.toThrow("Redirect to /pilot/account");
    expect(auth.verifyOtp).toHaveBeenCalledWith({ email, token: "123456", type: "email" });
  });

  it("starts passwordless enrolment only through the sign-up action", async () => {
    auth.signInWithOtp.mockResolvedValue({ error: null });
    await expect(signUpWithPilotEmail({}, form({ email, intent: "send" })))
      .resolves.toMatchObject({ contact: email, pending: true });
    expect(auth.signInWithOtp).toHaveBeenCalledWith({ email, options: { shouldCreateUser: true } });
  });

  it("keeps unconfigured and wrong-origin requests from reaching the provider", async () => {
    getPilotSettings.mockReturnValueOnce(null);
    await expect(signInWithPilotGoogle()).rejects.toThrow("Redirect to /pilot?notice=unavailable");
    headers.mockResolvedValueOnce(new Headers({ origin: "https://unrelated.example.test" }));
    await expect(signInWithPilotEmail({}, form({ email }))).resolves.toHaveProperty("message");
    expect(auth.signInWithOAuth).not.toHaveBeenCalled();
    expect(auth.signInWithOtp).not.toHaveBeenCalled();
  });

  it("keeps disabled email sign-in from sending or verifying a code", async () => {
    getPilotSettings.mockReturnValue({ origin, emailEnabled: false });

    await expect(signInWithPilotEmail({}, form({ email, intent: "send" })))
      .resolves.toMatchObject({ message: "Email code sign-in is unavailable." });
    await expect(signInWithPilotEmail({}, form({ email, code: "123456", intent: "verify" })))
      .resolves.toMatchObject({ message: "Email code sign-in is unavailable." });
    expect(auth.signInWithOtp).not.toHaveBeenCalled();
    expect(auth.verifyOtp).not.toHaveBeenCalled();
  });

  it("signs out only the current pilot session and rejects stale or missing-origin requests", async () => {
    auth.getUser.mockResolvedValue({ error: null, data: { user: { id: "current-user" } } });
    headers.mockResolvedValueOnce(new Headers());
    await expect(signOutPilot(form({ userId: "current-user" }))).rejects.toThrow("Redirect to /pilot");
    await expect(signOutPilot(form({ userId: "old-user" }))).rejects.toThrow("Redirect to /pilot");
    expect(auth.signOut).not.toHaveBeenCalled();
    auth.signOut.mockResolvedValue({ error: null });
    await expect(signOutPilot(form({ userId: "current-user" }))).rejects.toThrow("Redirect to /pilot");
    expect(auth.signOut).toHaveBeenCalledExactlyOnceWith({ scope: "local" });
  });

  it("binds the SMS challenge to a phone factor on the signed-in account", async () => {
    auth.getUser.mockResolvedValue({ error: null, data: { user: { id: "current-user" } } });
    await expect(verifyPilotPhone({}, form({ phone, userId: "previous-user" }))).resolves.toHaveProperty("message");
    expect(auth.mfa.enroll).not.toHaveBeenCalled();
    auth.mfa.enroll.mockResolvedValue({ error: null, data: { id: "factor" } });
    auth.mfa.challenge.mockResolvedValue({ error: null, data: { id: "challenge" } });
    const pending = await verifyPilotPhone({}, form({ phone, userId: "current-user" }));
    expect(pending).toMatchObject({ pending: true, contact: phone, factorId: "factor", challengeId: "challenge" });
    expect(auth.mfa.enroll).toHaveBeenCalledWith({
      factorType: "phone", phone, friendlyName: "HousingBridge pilot phone",
    });
    expect(auth.mfa.challenge).toHaveBeenCalledWith({ factorId: "factor" });
    const verification = form({ userId: "current-user", phone, code: "123456", intent: "verify" });
    await expect(verifyPilotPhone(pending, verification)).resolves.toMatchObject({
      message: "Request a new code for this phone number.",
    });
    expect(auth.mfa.verify).not.toHaveBeenCalled();

    auth.getUser.mockResolvedValue({
      error: null,
      data: { user: { id: "current-user", factors: [{
        id: "factor", factor_type: "phone", status: "unverified", friendly_name: "HousingBridge pilot phone",
      }] } },
    });
    auth.mfa.verify.mockResolvedValue({ error: null });
    await expect(verifyPilotPhone(pending, verification)).rejects.toThrow("Redirect to /pilot/account");
    expect(auth.mfa.verify).toHaveBeenCalledWith({ factorId: "factor", challengeId: "challenge", code: "123456" });
  });
});
