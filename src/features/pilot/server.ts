import { createServerClient } from "@supabase/ssr";
import { cookies, headers } from "next/headers";
import { cache } from "react";
import { getPilotSettings, hasPilotSessionCookie, pilotCookieOptions } from "./config";

export async function getPilotAuth(writeCookies: boolean) {
  let settings = getPilotSettings();
  if (!settings) return null;

  // Local development may run on a different port from the configured example.
  // Keep the exact origin check for actions and never infer a hosted origin.
  if (process.env.NODE_ENV === "development") {
    const configured = new URL(settings.origin);
    const host = (await headers()).get("host") ?? "";
    const localHost = /^(localhost|127\.0\.0\.1)(?::(\d{1,5}))?$/.exec(host);
    if (configured.protocol === "http:" && ["localhost", "127.0.0.1"].includes(configured.hostname) &&
        localHost && (!localHost[2] || Number(localHost[2]) <= 65535)) {
      settings = { ...settings, origin: new URL("http://" + host).origin };
    }
  }

  const jar = await cookies();
  const supabase = createServerClient(settings.projectUrl, settings.publishableKey, {
    cookieOptions: pilotCookieOptions(settings.secure),
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (values) => {
        if (!writeCookies) return;
        for (const { name, value, options } of values) jar.set(name, value, options);
      },
    },
  });
  return { supabase, settings };
}

export async function getPilotActionAuth() {
  const pilot = await getPilotAuth(true);
  if (!pilot || (await headers()).get("origin") !== pilot.settings.origin) return null;
  return pilot;
}

export const getPilotUser = cache(async () => {
  try {
    if (!hasPilotSessionCookie((await cookies()).getAll())) return null;
    const pilot = await getPilotAuth(false);
    if (!pilot) return null;
    const { data: { user }, error } = await pilot.supabase.auth.getUser();
    return error ? null : user;
  } catch {
    return null;
  }
});

export async function isPilotAuthenticated() {
  return Boolean(await getPilotUser());
}
