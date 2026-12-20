import Image from "next/image";
import Link from "next/link";
import { ArrowRight, House, LockKeyhole } from "lucide-react";
import { notFound } from "next/navigation";
import { signInWithPilotGoogle } from "./actions";
import { PilotCodeForm } from "./code-form";
import { getPilotSettings } from "./config";

export function PilotEntryView({ signUp = false, notice }: { signUp?: boolean; notice?: string }) {
  const settings = getPilotSettings();
  if (!settings) notFound();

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
        <form action={signInWithPilotGoogle.bind(null, signUp)}>
          <button className="pilot-google" type="submit" aria-label="Sign in with Google">
            <Image src="/google-sign-in.png" alt="" width={180} height={40} unoptimized />
          </button>
        </form>
        {signUp && <p className="pilot-entry-hint">Your first Google sign-in creates your HousingBridge account.</p>}
        {settings.emailEnabled && (
          <>
            <div className="pilot-entry-divider">or use your email</div>
            <PilotCodeForm signUp={signUp} />
          </>
        )}
        <p className="pilot-entry-switch">
          {signUp ? <>Already have an account? <Link href="/pilot">Sign in</Link></> : <>New to HousingBridge? <Link href="/pilot/sign-up">Sign up</Link></>}
        </p>
      </section>
    </div>
  );
}
