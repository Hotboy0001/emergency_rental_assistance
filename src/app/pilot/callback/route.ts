import { NextRequest, NextResponse } from "next/server";
import { getPilotAuth } from "@/features/pilot/server";
import { pilotContextUrl } from "@/features/pilot/entry-context";

export async function GET(request: NextRequest) {
  const headers = { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" };
  const pilot = await getPilotAuth(true);
  if (!pilot) return new NextResponse("Pilot sign-in is unavailable.", { status: 404, headers });

  const codes = request.nextUrl.searchParams.getAll("code");
  if (codes.length === 1 && codes[0]) {
    try {
      const { data, error } = await pilot.supabase.auth.exchangeCodeForSession(codes[0]);
      if (!error && data.session) {
        let context: { state?: unknown; topic?: unknown } = {};
        try {
          context = JSON.parse(request.cookies.get("hb_pilot_intent")?.value ?? "{}") ?? {};
        } catch { /* Ignore malformed context. */ }
        const response = NextResponse.redirect(new URL(pilotContextUrl("/pilot/account", context.state, context.topic), pilot.settings.origin), { headers });
        response.cookies.set("hb_pilot_intent", "", { path: "/pilot", maxAge: 0, httpOnly: true, sameSite: "lax", secure: pilot.settings.secure });
        return response;
      }
    } catch {
      // A failed exchange returns to sign-in without exposing provider details.
    }
  }
  return NextResponse.redirect(new URL("/pilot?notice=google", pilot.settings.origin), { headers });
}
