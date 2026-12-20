import { PilotEntryView } from "@/features/pilot/entry-view";

export const dynamic = "force-dynamic";

export default async function PilotSignInPage({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const { notice } = await searchParams;
  return <PilotEntryView notice={notice} />;
}
