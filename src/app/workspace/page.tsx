import { redirect } from "next/navigation";
import { requireSandboxAccount } from "@/features/accounts/session";

export const dynamic = "force-dynamic";

export default async function WorkspaceIndexPage() {
  const { account } = await requireSandboxAccount();
  redirect(`/workspace/${account.role}`);
}
