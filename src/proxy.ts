import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";
import { getPilotSettings, hasPilotSessionCookie, pilotCookieOptions } from "./features/pilot/config";

export async function proxy(request: NextRequest) {
  if (process.env.VERCEL === "1" && process.env.HB_STAGING_PUBLIC !== "1") {
    return new NextResponse("HousingBridge staging is being prepared.", {
      status: 503,
      headers: { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow" },
    });
  }
  const path = request.nextUrl.pathname;
  if (path !== "/pilot" && !path.startsWith("/pilot/")) return NextResponse.next();

  const privateResponse = () => {
    const response = NextResponse.next({ request });
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  };
  let response = privateResponse();

  const settings = getPilotSettings();
  if (!settings || request.method !== "GET" || path === "/pilot/callback" ||
      !hasPilotSessionCookie(request.cookies.getAll())) return response;

  const supabase = createServerClient(settings.projectUrl, settings.publishableKey, {
    cookieOptions: pilotCookieOptions(settings.secure),
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (values, headers) => {
        for (const { name, value } of values) request.cookies.set(name, value);
        const previousCookies = response.cookies.getAll();
        response = privateResponse();
        for (const cookie of previousCookies) response.cookies.set(cookie);
        for (const [name, value] of Object.entries(headers)) response.headers.set(name, value);
        for (const { name, value, options } of values) response.cookies.set(name, value, options);
      },
    },
  });
  try {
    await supabase.auth.getClaims();
  } catch {
    // Protected pages still verify the user with Supabase.
  }
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = { matcher: ["/:path*"] };
