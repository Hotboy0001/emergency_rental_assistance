import { NextRequest, NextResponse } from "next/server";
import { getPilotAuth } from "@/features/pilot/server";

export async function GET(request: NextRequest) {
  const headers = { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" };
  const pilot = await getPilotAuth(true);
  if (!pilot) return new NextResponse("Pilot sign-in is unavailable.", { status: 404, headers });

  const codes = request.nextUrl.searchParams.getAll("code");
  if (codes.length === 1 && codes[0]) {
    try {
      const { data, error } = await pilot.supabase.auth.exchangeCodeForSession(codes[0]);
      if (!error && data.session) {
        return NextResponse.redirect(new URL("/pilot/account", pilot.settings.origin), { headers });
      }
    } catch {
      // A failed exchange returns to sign-in without exposing provider details.
    }
  }
  return NextResponse.redirect(new URL("/pilot?notice=google", pilot.settings.origin), { headers });
}
