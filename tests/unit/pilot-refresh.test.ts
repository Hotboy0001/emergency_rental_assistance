import { NextRequest } from "next/server";
import { beforeEach, expect, it, vi } from "vitest";
import { proxy } from "../../src/proxy";

const { createServerClient, getClaims } = vi.hoisted(() => ({
  createServerClient: vi.fn(),
  getClaims: vi.fn(),
}));

vi.mock("@supabase/ssr", () => ({ createServerClient }));
vi.mock("../../src/features/pilot/config", async (importOriginal) => ({
  ...await importOriginal<typeof import("../../src/features/pilot/config")>(),
  getPilotSettings: () => ({
    projectUrl: "https://auth.example.test",
    publishableKey: "fixture",
    secure: true,
  }),
}));

beforeEach(() => {
  vi.resetAllMocks();
  createServerClient.mockReturnValue({ auth: { getClaims } });
});

function request(path: string, cookie = "", method = "GET") {
  return new NextRequest(`https://app.example.test${path}`, { method, headers: { cookie } });
}

it("refreshes pilot page reads and returns rotated and cleared cookies with the original scope", async () => {
  createServerClient.mockImplementation((_url, _key, { cookieOptions, cookies }) => ({
    auth: {
      getClaims: async () => {
        expect(cookies.getAll()).toContainEqual({ name: "hb_pilot_auth.0", value: "fixture-old" });
        const { name, ...scope } = cookieOptions;
        expect(name).toBe("hb_pilot_auth");
        cookies.setAll([
          { name: "hb_pilot_auth", value: "fixture-new", options: scope },
          { name: "hb_pilot_auth.0", value: "", options: { ...scope, maxAge: 0 } },
        ], { Pragma: "no-cache" });
      },
    },
  }));
  const incoming = request("/pilot", "hb_pilot_auth.0=fixture-old");
  const response = await proxy(incoming);
  expect(incoming.cookies.get("hb_pilot_auth")?.value).toBe("fixture-new");
  expect(response.cookies.get("hb_pilot_auth")).toMatchObject({
    value: "fixture-new", path: "/pilot", secure: true, httpOnly: true, sameSite: "lax",
  });
  expect(response.cookies.get("hb_pilot_auth")?.domain).toBeUndefined();
  expect(response.cookies.get("hb_pilot_auth.0")).toMatchObject({ path: "/pilot", maxAge: 0 });
  expect(response.headers.get("cache-control")).toBe("private, no-store");
  expect(response.headers.get("pragma")).toBe("no-cache");
});

it("skips provider refresh for callbacks, writes, and visits without a pilot session", async () => {
  for (const incoming of [
    request("/pilot/callback", "hb_pilot_auth=fixture"),
    request("/pilot/proofbench", "hb_pilot_auth=fixture", "POST"),
    request("/pilot/account", "hb_account_session=fixture; hb_pilot_auth-code-verifier=fixture"),
  ]) {
    expect((await proxy(incoming)).headers.get("cache-control")).toBe("private, no-store");
  }
  await proxy(request("/find-assistance", "hb_pilot_auth=fixture"));
  expect(createServerClient).not.toHaveBeenCalled();
});

it("leaves user verification to the protected route when the refresh request throws", async () => {
  getClaims.mockRejectedValue(new Error("Fixture provider unavailable"));
  const response = await proxy(request("/pilot/account", "hb_pilot_auth=fixture"));
  expect(getClaims).toHaveBeenCalledOnce();
  expect(response.headers.get("cache-control")).toBe("private, no-store");
});
