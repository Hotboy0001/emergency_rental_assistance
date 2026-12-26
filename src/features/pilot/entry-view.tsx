import Image from "next/image";
import Link from "next/link";
import { ArrowRight, House, LockKeyhole } from "lucide-react";
import { notFound } from "next/navigation";
import { signInWithPilotGoogle } from "./actions";
import { PilotCodeForm } from "./code-form";
import { getPilotSettings } from "./config";
import { pilotContextUrl, pilotEntryContext } from "./entry-context";

export function PilotEntryView({ signUp = false, notice, state, topic }: { signUp?: boolean; notice?: string; state?: string; topic?: string }) {
  const settings = getPilotSettings();
  if (!settings) notFound();
  const context = pilotEntryContext(state, topic);

  return (
    <div className="container page pilot-entry">
      <aside className="pilot-entry-aside">
        <div>
          <House size={28} aria-hidden />
          <h2>Housing help starts here.</h2>
          <p>Explore local rental resources and contact providers directly. You can browse the directory without an account.</p>
          <Link href="/find-assistance">Browse rental resources <ArrowRight size={17} aria-hidden /></Link>
        </div>
        <p><LockKeyhole size={17} aria-hidden /> {settings.emailEnabled ? "Your account uses Google or a one-time code." : "Use your Google account to continue."}</p>
      </aside>
      <section className="card pilot-entry-card" aria-labelledby="pilot-entry-title">
        <h1 id="pilot-entry-title">{signUp ? "Create your account" : "Sign in to HousingBridge"}</h1>
        <p>{signUp ? "Set up your HousingBridge account." : "Access your HousingBridge account."}</p>
        {notice === "google" && <p className="alert-banner" role="alert">Google sign-in could not be completed. Try again.</p>}
        {notice === "unavailable" && <p className="alert-banner" role="alert">Open the configured HousingBridge address to continue.</p>}
        {context.topic && <p>Continue to {context.topic === "rent" ? "rental assistance" : context.topic === "shelter" ? "emergency shelter resources" : "affordable housing resources"}{context.state ? ` in ${context.state}` : ""}.</p>}
        {context.topic === "shelter" && <p>Need shelter now? <a href="https://www.usa.gov/emergency-housing">Find emergency housing without signing in</a> or <a href="tel:211">call 211</a>.</p>}
        <form action={signInWithPilotGoogle.bind(null, signUp, context.state, context.topic)}>
          <button className="pilot-google" type="submit" aria-label="Sign in with Google">
            <Image src="/google-sign-in.png" alt="" width={180} height={40} unoptimized />
          </button>
        </form>
        {signUp && <p className="pilot-entry-hint">Your first Google sign-in creates your HousingBridge account.</p>}
        {settings.emailEnabled && (
          <>
            <div className="pilot-entry-divider">or use your email</div>
            <PilotCodeForm signUp={signUp} stateCode={context.state} topic={context.topic} />
          </>
        )}
        <p className="pilot-entry-switch">
          {signUp ? <>Already have an account? <Link href={pilotContextUrl("/pilot", context.state, context.topic)}>Sign in</Link></> : <>New to HousingBridge? <Link href={pilotContextUrl("/pilot/sign-up", context.state, context.topic)}>Sign up</Link></>}
        </p>
      </section>
    </div>
  );
}
