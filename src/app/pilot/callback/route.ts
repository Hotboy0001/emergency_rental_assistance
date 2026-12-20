import { NextRequest, NextResponse } from "next/server";
import { getPilotAuth } from "@/features/pilot/server";

export async function GET(request: NextRequest) {
  const pilot = await getPilotAuth(true);
  if (!pilot) return new NextResponse("Pilot sign-in is unavailable.", { status: 404 });

  const code = request.nextUrl.searchParams.get("code");
  if (code) {
    const { data, error } = await pilot.supabase.auth.exchangeCodeForSession(code);
    if (!error && data.session) {
      return NextResponse.redirect(new URL("/pilot/account", pilot.settings.origin));
    }
  }
  return NextResponse.redirect(new URL("/pilot?notice=google", pilot.settings.origin));
}
