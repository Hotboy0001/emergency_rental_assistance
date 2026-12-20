import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";
import { getPilotSettings, pilotCookieOptions } from "@/features/pilot/config";

export async function proxy(request: NextRequest) {
  if (process.env.VERCEL === "1" && process.env.HB_STAGING_PUBLIC !== "1") {
    return new NextResponse("HousingBridge staging is being prepared.", {
      status: 503,
      headers: { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow" },
    });
  }
  if (request.nextUrl.pathname !== "/pilot/account" && request.nextUrl.pathname !== "/pilot/proofbench") return NextResponse.next();

  const settings = getPilotSettings();
  if (!settings || request.method !== "GET") return NextResponse.next();

  let response = NextResponse.next({ request });
  const supabase = createServerClient(settings.projectUrl, settings.publishableKey, {
    cookieOptions: pilotCookieOptions(settings.secure),
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (values) => {
        for (const { name, value } of values) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of values) response.cookies.set(name, value, options);
      },
    },
  });
  await supabase.auth.getClaims();
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = { matcher: ["/:path*"] };
