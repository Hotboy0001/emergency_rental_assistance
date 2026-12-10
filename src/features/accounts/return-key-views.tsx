"use client";

import { useActionState } from "react";
import type { SupportedDraftProgramId } from "@/lib/programs";
import {
  issueSandboxReturnKey,
  returnWithSandboxKey,
  type ReturnKeyIssueState,
  type ReturnKeySignInState,
} from "./actions";

const initialIssueState: ReturnKeyIssueState = { status: "idle" };
const initialSignInState: ReturnKeySignInState = { status: "idle" };

export function ReturnKeyIssuer({
  sessionId,
  hasActiveKey,
}: {
  sessionId: string;
  hasActiveKey: boolean;
}) {
  const [state, action, pending] = useActionState(issueSandboxReturnKey, initialIssueState);
  const keyActive = hasActiveKey || state.status === "issued";

  return (
    <section className="card stack" aria-labelledby="return-key-heading">
      <div className="split">
        <h2 id="return-key-heading">Single-use sandbox return key</h2>
        <span className={`badge ${keyActive ? "status-open" : ""}`}>
          {keyActive ? "Unused key active" : "None issued"}
        </span>
      </div>
      <p className="field-hint">
        Generate a single-use sandbox key (valid for 7 days) to return to this exact sample account after signing out. Only its cryptographic digest is stored on the server; generating a replacement key revokes any previous unused key, and lost keys cannot be recovered.
      </p>

      {state.status === "stale" && (
        <div className="alert-banner" role="alert">
          That form came from an earlier or signed-out session. No sandbox return key was issued.
        </div>
      )}

      {state.status === "issued" && (
        <div className="notice-banner stack" role="status">
          <strong>Save this sandbox return key now (shown once):</strong>
          <p>
            <code data-testid="issued-return-key">{state.returnKey}</code>
          </p>
          <p>
            Expires at (UTC):{" "}
            <code data-testid="issued-return-key-expiry">
              {new Date(state.expiresAt * 1000).toISOString()}
            </code>
          </p>
          <p className="field-hint">
            The plaintext key is never stored on the server or placed in URLs. It will disappear when you reload or leave this page, expires after 7 days if unused, and is consumed upon one successful return.
          </p>
        </div>
      )}

      <form action={action}>
        <input type="hidden" name="sessionId" value={sessionId} />
        <button className="button secondary" type="submit" disabled={pending}>
          {keyActive ? "Replace sandbox return key" : "Generate sandbox return key"}
        </button>
      </form>
    </section>
  );
}

export function ReturnKeySignIn({ program }: { program?: SupportedDraftProgramId }) {
  const [state, action, pending] = useActionState(returnWithSandboxKey, initialSignInState);

  return (
    <section className="card stack" aria-labelledby="returning-signin-heading">
      <h2 id="returning-signin-heading">Return to an existing sample account</h2>
      <p className="field-hint">
        Enter a single-use sandbox return key issued while signed in. Reusing a public preset or account ID is never sufficient, and key loss recovery is deferred.
      </p>

      {state.status === "error" && (
        <div className="alert-banner" role="alert">
          {state.message}
        </div>
      )}

      <form className="stack" action={action}>
        <input type="hidden" name="program" value={program ?? ""} />
        <div className="draft-field">
          <label htmlFor="sandbox-return-key">Sandbox return key</label>
          <input
            id="sandbox-return-key"
            name="returnKey"
            type="text"
            autoComplete="off"
            spellCheck={false}
            placeholder="HBRK-..."
            required
          />
        </div>
        <button className="button" type="submit" disabled={pending}>
          Return with sandbox key
        </button>
      </form>
    </section>
  );
}
