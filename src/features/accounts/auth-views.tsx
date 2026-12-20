import { cookies } from "next/headers";
import Link from "next/link";
import { AuthDemo } from "@/components/demo";
import { Action } from "@/components/ui";
import { getPilotSettings } from "@/features/pilot/config";
import type { SupportedDraftProgramId } from "@/lib/programs";
import {
  confirmSampleEmail,
  confirmSamplePhone,
  revokeAccountSession,
  signOutAccount,
} from "./actions";
import { accountCookie, accountPresets } from "./config";
import { ReturnKeySignIn } from "./return-key-views";
import { getCurrentSandboxAccount, requireSandboxAccount } from "./session";
import { accountStore } from "./store";

const reasonMessages: Record<string, string> = {
  "signin-required": "Sign in required. Your sandbox account session is missing, expired, or signed out.",
  "signed-out": "You have signed out and your server-side sandbox account session was revoked.",
  "active-session":
    "An active sandbox account session is already signed in. Open your account page or sign out before starting a fresh sample account or using a return key.",
  invalid: "Select a valid synthetic preset and demo provider.",
};

const noticeMessages: Record<string, string> = {
  enrolled: "New sandbox account created on the server. Confirm your sample contact channels below.",
  "email-verified": "Sample email verified on the server.",
  "email-already-verified": "Sample email was already verified on the server.",
  "phone-verified": "Sample phone verified on the server.",
  "phone-already-verified": "Sample phone was already verified on the server.",
  "session-revoked": "Session revoked on the server.",
  "invalid-session": "Select a valid active session to revoke.",
  "stale-session":
    "That form came from an earlier or signed-out session. Your current account session and verification state were not changed.",
};

export async function AccountAuthView({
  page,
  reason,
  notice,
  program,
}: {
  page: "sign-in" | "register" | "verify-email" | "verify-phone" | "sessions";
  reason?: string;
  notice?: string;
  program?: SupportedDraftProgramId;
}) {
  const programQuery = program ? `?program=${program}` : "";

  if (page === "sign-in" || page === "register") {
    const current = await getCurrentSandboxAccount();
    const reasonText = reason && Object.hasOwn(reasonMessages, reason) ? reasonMessages[reason] : "";
    const noticeText = notice && Object.hasOwn(noticeMessages, notice) ? noticeMessages[notice] : "";
    const workspaceHref =
      current?.account.role === "applicant" && program
        ? `/workspace/applicant?program=${program}`
        : current
          ? `/workspace/${current.account.role}`
          : "/workspace";

    return (
      <div className="stack">
        {getPilotSettings() && (
          <section className="card stack">
            <h2>HousingBridge sign-in pilot</h2>
            <p>Sign in with Google or an email code to try the pilot account.</p>
            <div className="actions"><Action href="/pilot">Open pilot sign-in</Action></div>
          </section>
        )}
        {reasonText && (
          <div
            className={reason === "invalid" || reason === "active-session" ? "alert-banner" : "notice-banner"}
            role="status"
          >
            {reasonText}
          </div>
        )}
        {noticeText && (
          <div
            className={notice === "stale-session" ? "alert-banner" : "status-banner"}
            role="status"
          >
            {noticeText}
          </div>
        )}
        {current ? (
          <section className="card stack">
            <div className="split">
              <h2>Signed in as {current.account.displayName}</h2>
              <span className="badge">{accountPresets[current.account.presetId].roleLabel}</span>
            </div>
            <p>
              Account ID: <code>{current.account.id}</code>
            </p>
            <p className="field-hint">
              Your current sandbox session is active. Starting a fresh sample account or submitting a return key will not replace this session while signed in; sign out first to enrol a new account or return with a key.
            </p>
            <div className="actions">
              <Action href={"/account" + programQuery}>Open protected account page</Action>
              <Link className="button secondary" href={workspaceHref}>
                Open protected {current.account.role} workspace
              </Link>
              <form action={signOutAccount}>
                <input type="hidden" name="sessionId" value={current.session.sessionId} />
                <input type="hidden" name="returnTo" value={`/${page}`} />
                <button className="button secondary" type="submit">
                  Sign out
                </button>
              </form>
            </div>
          </section>
        ) : (
          <div className="stack">
            <AuthDemo register={page === "register"} program={program} />
            {page === "sign-in" && <ReturnKeySignIn program={program} />}
          </div>
        )}
      </div>
    );
  }

  const current = await requireSandboxAccount();
  const noticeText = notice && Object.hasOwn(noticeMessages, notice) ? noticeMessages[notice] : "";

  if (page === "verify-email") {
    return (
      <section className="card stack">
        {noticeText && (
          <div
            className={notice === "stale-session" ? "alert-banner" : "status-banner"}
            role="status"
          >
            {noticeText}
          </div>
        )}
        <div className="split">
          <h2>Simulated email verification</h2>
          <span className={`badge ${current.account.emailVerified ? "status-open" : "status-limited"}`}>
            {current.account.emailVerified ? "Verified" : "Pending"}
          </span>
        </div>
        <p>
          Account <code>{current.account.id}</code> · Sample email:{" "}
          <strong>{current.account.syntheticEmail}</strong>
        </p>
        <p className="field-hint">
          No email is sent and no verification code is collected. Confirming again is harmless.
        </p>
        <div className="actions">
          <form action={confirmSampleEmail}>
            <input type="hidden" name="sessionId" value={current.session.sessionId} />
            <input type="hidden" name="returnTo" value="/verify-email" />
            <input type="hidden" name="next" value="/verify-phone" />
            <input type="hidden" name="program" value={program ?? ""} />
            <button className="button" type="submit">
              Confirm sample email
            </button>
          </form>
          <Link className="button secondary" href={"/account" + programQuery}>
            View account overview
          </Link>
        </div>
      </section>
    );
  }

  if (page === "verify-phone") {
    return (
      <section className="card stack">
        {noticeText && (
          <div
            className={notice === "stale-session" ? "alert-banner" : "status-banner"}
            role="status"
          >
            {noticeText}
          </div>
        )}
        <div className="split">
          <h2>Simulated phone verification</h2>
          <span className={`badge ${current.account.phoneVerified ? "status-open" : "status-limited"}`}>
            {current.account.phoneVerified ? "Verified" : "Pending"}
          </span>
        </div>
        <p>
          Account <code>{current.account.id}</code> · Sample phone:{" "}
          <strong>{current.account.syntheticPhone}</strong>
        </p>
        <p className="field-hint">
          No SMS or voice call is sent and no verification code is collected. Confirming again is harmless.
        </p>
        <div className="actions">
          <form action={confirmSamplePhone}>
            <input type="hidden" name="sessionId" value={current.session.sessionId} />
            <input type="hidden" name="returnTo" value="/verify-phone" />
            <input type="hidden" name="next" value="/account" />
            <input type="hidden" name="program" value={program ?? ""} />
            <button className="button" type="submit">
              Confirm sample phone
            </button>
          </form>
          <Link className="button secondary" href={"/account" + programQuery}>
            View account overview
          </Link>
        </div>
      </section>
    );
  }

  // page === "sessions"
  const token = (await cookies()).get(accountCookie)?.value ?? "";
  const sessions = await accountStore().listSessions(token) ?? [];

  return (
    <section className="card stack">
      {noticeText && (
        <div
          className={
            notice === "stale-session" || notice === "invalid-session"
              ? "alert-banner"
              : "status-banner"
          }
          role="status"
        >
          {noticeText}
        </div>
      )}
      <div className="split">
        <h2>Server-side sandbox sessions</h2>
        <span className="badge">{accountPresets[current.account.presetId].roleLabel}</span>
      </div>
      <p>
        Active sessions for <strong>{current.account.displayName}</strong> (<code>{current.account.id}</code>).
      </p>
      <ul className="rows">
        {sessions.map((item) => (
          <li key={item.sessionId}>
            <div>
              <code>{item.sessionId}</code>{" "}
              {item.isCurrent && <span className="badge status-open">Current</span>}
              <div>
                <small>Expires {new Date(item.expiresAt * 1000).toISOString()}</small>
              </div>
            </div>
            <form action={revokeAccountSession}>
              <input type="hidden" name="renderingSessionId" value={current.session.sessionId} />
              <input type="hidden" name="sessionId" value={item.sessionId} />
              <input type="hidden" name="next" value="/sessions" />
              <button className="button secondary compact" type="submit">
                {item.isCurrent ? "Sign out (revoke current)" : "Revoke session"}
              </button>
            </form>
          </li>
        ))}
      </ul>
      <div className="actions">
        <form action={signOutAccount}>
          <input type="hidden" name="sessionId" value={current.session.sessionId} />
          <input type="hidden" name="returnTo" value="/sessions" />
          <button className="button" type="submit">
            Sign out
          </button>
        </form>
        <Link className="button secondary" href="/account">
          Return to account page
        </Link>
      </div>
    </section>
  );
}
