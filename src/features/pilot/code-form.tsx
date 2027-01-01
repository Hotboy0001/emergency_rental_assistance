"use client";

import { useActionState, useState } from "react";
import { signInWithPilotEmail, signUpWithPilotEmail, verifyPilotPhone } from "./actions";

export function PilotCodeForm({ userId, signUp = false, stateCode, topic }: { userId?: string; signUp?: boolean; stateCode?: string; topic?: string }) {
  const phone = userId !== undefined;
  const submitCode = phone ? verifyPilotPhone : signUp ? signUpWithPilotEmail : signInWithPilotEmail;
  const [state, action, pending] = useActionState(submitCode, {});
  const [contact, setContact] = useState("");
  const label = phone ? "Phone number with country code" : "Email address";

  return (
    <form className={phone ? "stack" : "stack pilot-email-form"} action={action} aria-busy={pending}>
      {phone && <input type="hidden" name="userId" value={userId} />}
      {stateCode && <input type="hidden" name="state" value={stateCode} />}
      {topic && <input type="hidden" name="topic" value={topic} />}
      <div className="draft-field">
        <label htmlFor="pilot-contact">{label}</label>
        <input
          id="pilot-contact"
          name={phone ? "phone" : "email"}
          type={phone ? "tel" : "email"}
          autoComplete={phone ? "tel" : "email"}
          value={contact}
          onChange={(event) => setContact(event.currentTarget.value)}
          maxLength={phone ? 16 : 254}
          required
        />
      </div>
      {state.pending && (
        <div className="draft-field">
          <label htmlFor="pilot-code">Six-digit code</label>
          <input id="pilot-code" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} />
        </div>
      )}
      {state.message && <p role="status">{state.message}</p>}
      <div className="actions">
        {state.pending && (
          <button className="button" name="intent" value="verify" disabled={pending}>Verify code</button>
        )}
        <button className={state.pending ? "button secondary" : "button"} name="intent" value="send" disabled={pending}>
          {state.pending ? "Send a new code" : phone ? "Text me a code" : "Email me a code"}
        </button>
      </div>
    </form>
  );
}
