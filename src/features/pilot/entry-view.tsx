import Link from "next/link";
import { notFound } from "next/navigation";
import { Brand } from "@/components/ui";
import { signInWithPilotFacebook, signInWithPilotGoogle } from "./actions";
import { PilotCodeForm } from "./code-form";
import { getPilotSettings } from "./config";
import { pilotContextUrl, pilotEntryContext } from "./entry-context";
import { PilotProviderButton } from "./provider-button";
import { HousingElevation } from "@/components/housing-elevation";

export function PilotEntryView({ signUp = false, notice, state, topic }: { signUp?: boolean; notice?: string; state?: string; topic?: string }) {
  const settings = getPilotSettings();
  if (!settings) notFound();
  const context = pilotEntryContext(state, topic);

  return (
    <div className="pilot-entry">
      <div className="pilot-entry-brand"><Brand /><Link href="/find-assistance" aria-label="Browse housing resources without an account">Browse resources</Link></div>
      <div className="pilot-entry-frame">
      <aside className="pilot-entry-art" aria-hidden="true">
        <div className="pilot-art-intro">
          <p className="pilot-art-label">HousingBridge account</p>
          <div className="pilot-art-heading">Housing assistance and resources</div>
        </div>
        <div className="pilot-art-drawing"><HousingElevation /></div>
        <div className="pilot-art-caption"><span>HousingBridge</span><span>Residential elevation</span></div>
      </aside>
      <section className="pilot-entry-card glass-entry" aria-labelledby="pilot-entry-title">
        <h1 id="pilot-entry-title">{signUp ? "Create an account" : "Sign in"}</h1>
        <p className="pilot-entry-switch">
          {signUp ? <>Already have an account? <Link href={pilotContextUrl("/pilot", context.state, context.topic)}>Sign in</Link></> : <>Don’t have an account? <Link href={pilotContextUrl("/pilot/sign-up", context.state, context.topic)}>Sign up</Link></>}
        </p>
        {notice === "google" && <p className="alert-banner" role="alert">Google sign-in could not be completed. Try again.</p>}
        {notice === "facebook" && <p className="alert-banner" role="alert">Facebook sign-in could not be completed. Try again.</p>}
        {notice === "oauth" && <p className="alert-banner" role="alert">Social sign-in could not be completed. Try again.</p>}
        {notice === "unavailable" && <p className="alert-banner" role="alert">Open the configured HousingBridge address to continue.</p>}
        {context.topic && <p>Continue to {context.topic === "rent" ? "rental assistance" : context.topic === "shelter" ? "emergency shelter resources" : "affordable housing resources"}{context.state ? ` in ${context.state}` : ""}.</p>}
        {context.topic === "shelter" && <p>Need shelter now? <a href="https://www.usa.gov/emergency-housing">Find emergency housing without signing in</a> or <a href="tel:211">call 211</a>.</p>}
        {settings.emailEnabled && (
          <>
            <PilotCodeForm signUp={signUp} stateCode={context.state} topic={context.topic} />
            <div className="pilot-entry-divider" aria-hidden="true">or</div>
          </>
        )}
        <form className="pilot-google-form" action={signInWithPilotGoogle.bind(null, signUp, context.state, context.topic)}>
          <PilotProviderButton>
            <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#4285F4" d="M21.6 12.23c0-.71-.06-1.39-.18-2.05H12v3.88h5.38a4.6 4.6 0 0 1-2 3.02v2.52h3.24c1.9-1.75 2.98-4.32 2.98-7.37Z" />
              <path fill="#34A853" d="M12 22c2.7 0 4.96-.9 6.62-2.4l-3.24-2.52a6 6 0 0 1-8.92-3.14H3.12v2.6A10 10 0 0 0 12 22Z" />
              <path fill="#FBBC05" d="M6.46 13.94a6 6 0 0 1 0-3.88v-2.6H3.12a10 10 0 0 0 0 9.08l3.34-2.6Z" />
              <path fill="#EA4335" d="M12 5.02c1.47 0 2.79.51 3.83 1.5l2.87-2.87A9.6 9.6 0 0 0 12 2a10 10 0 0 0-8.88 5.46l3.34 2.6A5.98 5.98 0 0 1 12 5.02Z" />
            </svg>
            Continue with Google
          </PilotProviderButton>
        </form>
        {settings.facebookEnabled && (
          <form className="pilot-google-form" action={signInWithPilotFacebook.bind(null, signUp, context.state, context.topic)}>
            <PilotProviderButton>
              <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#1877F2" d="M24 12a12 12 0 1 0-13.875 11.855v-8.383H7.078V12h3.047V9.356c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.49 0-1.955.925-1.955 1.874V12h3.328l-.532 3.472h-2.796v8.383A12 12 0 0 0 24 12Z" />
              </svg>
              Continue with Facebook
            </PilotProviderButton>
          </form>
        )}
        {signUp && <p className="pilot-entry-hint">Your first authorized social sign-in creates your HousingBridge account.</p>}
      </section>
      </div>
    </div>
  );
}
