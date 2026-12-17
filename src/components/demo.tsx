"use client";
import { useState } from "react";
import Link from "next/link";
import { useHydrated } from "@/components/use-hydrated";
import { enrollSandboxAccount } from "@/features/accounts/actions";
import {
  accountPresets,
  authProviders,
  type AccountPresetId,
  type AuthProviderId,
} from "@/features/accounts/config";
import { getProgramById, type SupportedDraftProgramId } from "@/lib/programs";
import { completion, profileTasks, sampleProfile, type VerificationState } from "@/lib/profile";

export function Profile({interactive=false}: {interactive?:boolean}) {
  const [state, setState] = useState<VerificationState>("Incomplete");
  const states = [...sampleProfile.slice(0,6),state,state];
  const percent = completion(states);
  return <section className="card">
    <div className="split"><h2>Profile completion</h2><strong aria-live="polite">{percent}%</strong></div>
    <progress value={percent} max={100} aria-label="Sample profile completion" />
    <ul className="rows">{profileTasks.map(([title, weight], index) => <li key={title}><span>{title} <small>({weight}%)</small></span><span className="badge">{states[index]}</span></li>)}</ul>
    {interactive ? <div className="stack"><label htmlFor="scenario">Simulated identity verification result</label><select id="scenario" value={state} onChange={event => setState(event.target.value as VerificationState)}>{["Incomplete","Pending","Unsuccessful","Manual review","Complete"].map(item => <option key={item}>{item}</option>)}</select><Link href="/contact">Ask about assisted verification</Link></div> : <Link href="/applicant/identity-verification">Continue identity verification</Link>}
  </section>;
}

const providerEntries = Object.entries(authProviders) as Array<[AuthProviderId, string]>;
const presetEntries = Object.entries(accountPresets) as Array<
  [AccountPresetId, (typeof accountPresets)[AccountPresetId]]
>;

export function AuthDemo({
  register,
  program,
}: {
  register: boolean;
  program?: SupportedDraftProgramId;
}) {
  const hydrated = useHydrated();
  const [cleared, setCleared] = useState(false);
  const [preset, setPreset] = useState<AccountPresetId>("avery-morgan");
  const [provider, setProvider] = useState<AuthProviderId | "">("");
  const chosenPreset = accountPresets[preset];
  const selectedProgram = program ? getProgramById(program) : undefined;
  const programQuery = program ? `?program=${program}` : "";

  return <section className="card stack">
    {selectedProgram && (
      <div className="notice-banner" role="note">
        <strong>Selected sample programme:</strong> {selectedProgram.name} ({selectedProgram.county}).
        Complete onboarding and open a new protected applicant draft to preselect it automatically.
      </div>
    )}
    {!cleared ? <>
      <h2>Simulated security check</h2>
      <p>Try the sandbox checkpoint to start a fresh sample account. To return to an existing sample account instead, use a single-use sandbox return key on Sign in (key loss recovery is deferred).</p>
      <button className="button" type="button" disabled={!hydrated} onClick={() => setCleared(true)}>Continue past demo check</button>
    </> : <>
      <h2>{register ? "Create a fresh sample account" : "Start a fresh demo account"}</h2>
      <p className="field-hint">
        Clearly labelled synthetic presets only. Each enrolment starts a fresh sample account with its own server-generated account ID, even if you pick the same preset again. Reusing a synthetic preset or account ID never grants access to an existing account; returning requires a single-use sandbox return key on Sign in, and key loss recovery is deferred.
      </p>
      <div className="draft-field">
        <label htmlFor="synthetic-account-preset">Synthetic account preset</label>
        <select
          id="synthetic-account-preset"
          value={preset}
          onChange={(event) => setPreset(event.target.value as AccountPresetId)}
        >
          {presetEntries.map(([id, item]) => (
            <option key={id} value={id}>
              {item.displayName} · {item.roleLabel}
            </option>
          ))}
        </select>
      </div>
      <div className="provider-grid">
        {providerEntries.map(([id, label]) => (
          <button
            className={provider === id ? "button" : "button secondary"}
            key={id}
            type="button"
            onClick={() => setProvider(id)}
          >
            {label} · Demo
          </button>
        ))}
      </div>
      {provider && (
        <div className="stack" role="status">
          <p>{authProviders[provider]} selected in the sandbox.</p>
          <p>
            Sample preset: <strong>{chosenPreset.displayName}</strong> ({chosenPreset.roleLabel}) ·{" "}
            {chosenPreset.syntheticEmail} · {chosenPreset.syntheticPhone}
          </p>
          <form action={enrollSandboxAccount}>
            <input type="hidden" name="mode" value={register ? "register" : "sign-in"} />
            <input type="hidden" name="preset" value={preset} />
            <input type="hidden" name="provider" value={provider} />
            <input type="hidden" name="program" value={program ?? ""} />
            <button className="button" type="submit">
              {register ? "Create fresh sample account" : "Start fresh sample account"}
            </button>
          </form>
        </div>
      )}
    </>}
    <div className="actions">
      <Link href={(register ? "/sign-in" : "/register") + programQuery}>{register ? "Sign in" : "Create an account"}</Link>
      <Link href="/forgot-password">Account recovery</Link>
      <Link href={"/account" + programQuery}>Account page</Link>
    </div>
  </section>;
}
