"use client";
import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { completion, profileTasks, sampleProfile, type VerificationState } from "@/lib/profile";

const emptySubscribe = () => () => {};
function useHydrated() {
  return useSyncExternalStore(emptySubscribe, () => true, () => false);
}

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

export function AuthDemo({register}: {register:boolean}) {
  const hydrated = useHydrated();
  const [cleared, setCleared] = useState(false);
  const [method, setMethod] = useState("");
  return <section className="card stack">
    {!cleared ? <><h2>Simulated security check</h2><p>Try the sandbox checkpoint to see the account options.</p><button className="button" type="button" disabled={!hydrated} onClick={() => setCleared(true)}>Continue past demo check</button></> : <>
      <h2>{register ? "Try account setup" : "Choose a demo sign-in method"}</h2>
      <div className="provider-grid">{["Login.gov","Google","Microsoft","Facebook","X","Email and password"].map(item => <button className="button secondary" key={item} type="button" onClick={() => setMethod(item)}>{item} · Demo</button>)}</div>
      {method && <div className="stack" role="status"><p>{method} selected in the sandbox.</p>{register && method === "Email and password" && <p>Sample account: Avery J. Morgan · avery@example.test · 202-555-0100</p>}<Link href={register && method === "Email and password" ? "/verify-email" : "/applicant"}>Continue with sample account</Link></div>}
    </>}
    <Link href={register ? "/sign-in" : "/register"}>{register ? "Sign in" : "Create an account"}</Link><Link href="/forgot-password">Account recovery</Link>
  </section>;
}
