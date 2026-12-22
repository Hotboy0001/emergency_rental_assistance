import { createServerClient } from "@supabase/ssr";
import { cookies, headers } from "next/headers";
import { cache } from "react";
import { getPilotSettings, hasPilotSessionCookie, pilotCookieOptions } from "./config";

export async function getPilotAuth(writeCookies: boolean) {
  const settings = getPilotSettings();
  if (!settings) return null;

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
