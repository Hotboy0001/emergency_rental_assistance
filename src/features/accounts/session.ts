import { cookies } from "next/headers";
import { forbidden, redirect } from "next/navigation";
import { accountCookie, type AccountRole } from "./config";
import { accountStore, type ResolvedAccountSession } from "./store";

export async function getCurrentSandboxAccount(): Promise<ResolvedAccountSession | undefined> {
  const token = (await cookies()).get(accountCookie)?.value;
  if (!token) return undefined;
  return await accountStore().resolveSession(token);
}

export async function requireSandboxAccount(): Promise<ResolvedAccountSession> {
  const current = await getCurrentSandboxAccount();
  if (!current) {
    redirect("/sign-in?reason=signin-required");
  }
  return current;
}

export async function requireSandboxRole(expectedRole: AccountRole): Promise<ResolvedAccountSession> {
  const current = await requireSandboxAccount();
  if (current.account.role !== expectedRole) {
    forbidden();
  }
  return current;
}
