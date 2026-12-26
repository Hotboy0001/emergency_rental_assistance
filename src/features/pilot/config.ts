export function getPilotSettings() {
  if (process.env.HB_PILOT_ENABLED !== "1") return null;

  const projectUrl = process.env.HB_SUPABASE_URL;
  const publishableKey = process.env.HB_SUPABASE_PUBLISHABLE_KEY;
  const siteUrl = process.env.HB_PILOT_SITE_URL;
  if (!projectUrl || !publishableKey || !siteUrl) return null;

  try {
    const project = new URL(projectUrl);
    const site = new URL(siteUrl);
    const local = site.hostname === "localhost" || site.hostname === "127.0.0.1";
    if (
      project.protocol !== "https:" ||
      project.href !== project.origin + "/" ||
      site.href !== site.origin + "/" ||
      (site.protocol !== "https:" && !(local && site.protocol === "http:"))
    ) {
      return null;
    }
    return {
      projectUrl: project.origin,
      publishableKey,
      origin: site.origin,
      secure: site.protocol === "https:",
      emailEnabled: process.env.HB_PILOT_EMAIL_ENABLED !== "0",
      facebookEnabled: process.env.HB_PILOT_FACEBOOK_ENABLED === "1",
      phoneEnabled: process.env.HB_PILOT_PHONE_VERIFICATION === "1",
    };
  } catch {
    return null;
  }
}

export const pilotCookieName = "hb_pilot_auth";

export function hasPilotSessionCookie(cookies: readonly { name: string; value: string }[]) {
  return cookies.some(({ name, value }) => Boolean(value) &&
    (name === pilotCookieName || /^hb_pilot_auth\.\d+$/.test(name)));
}

export function pilotCookieOptions(secure: boolean) {
  return { name: pilotCookieName, path: "/pilot", httpOnly: true, sameSite: "lax" as const, secure };
}
