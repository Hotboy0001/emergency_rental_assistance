import { PilotEntryView } from "@/features/pilot/entry-view";
import { redirect } from "next/navigation";
import { getPilotUser } from "@/features/pilot/server";
import { pilotContextUrl } from "@/features/pilot/entry-context";

export const dynamic = "force-dynamic";

export default async function PilotSignUpPage({ searchParams }: { searchParams: Promise<{ notice?: string; state?: string; topic?: string }> }) {
  const { notice, state, topic } = await searchParams;
  if (await getPilotUser()) redirect(pilotContextUrl("/pilot/account", state, topic));
  return <PilotEntryView signUp notice={notice} state={state} topic={topic} />;
}
