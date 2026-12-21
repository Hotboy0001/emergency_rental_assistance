import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getPilotSettings, pilotCookieOptions } from "./config";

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

export async function isPilotAuthenticated() {
  const pilot = await getPilotAuth(false);
  if (!pilot) return false;
  const { data: { user } } = await pilot.supabase.auth.getUser();
  return Boolean(user);
}
