import Link from "next/link";
import { ArrowRight, ClipboardList, FileCheck2, House, MapPin, MessageCircle } from "lucide-react";
import { Action } from "@/components/ui";
import { getStates } from "@/lib/programs";

const steps = [
  {
    icon: MapPin,
    title: "Find local assistance",
    text: "Filter fictional sample programmes by state, county, or ZIP code.",
    url: "/find-assistance",
  },
  {
    icon: ClipboardList,
    title: "Check preliminary eligibility",
    text: "Test household size, income, hardship, and arrears against sample agency rules.",
    url: "/eligibility",
  },
  {
    icon: FileCheck2,
    title: "Draft and track a sample request",
    text: "Save a synthetic draft application and follow simulated status updates.",
    url: "/applicant/new-application",
  },
];

export default function Home() {
  const states = getStates();

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <p className="eyebrow">Emergency rental assistance · Prototype</p>
            <h1>Find a path to rental assistance</h1>
            <p className="lede">
              Explore fictional rental assistance programmes by location, check preliminary sample eligibility, and try a saved draft application.
            </p>
            <div className="actions">
              <Action href="/find-assistance">Find assistance</Action>
              <Action href="/eligibility" secondary>
                Check sample eligibility
              </Action>
            </div>
            <p className="hero-note">
              Want to explore the sample applicant portal? <Link href="/sign-in">Sign in to the demo</Link> or{" "}
              <Link href="/register">create a sample account</Link>.
            </p>
          </div>

          <aside className="hero-card stack">
            <span className="illustration">
              <House size={38} strokeWidth={1.5} aria-hidden />
            </span>
            <h2>Start with your location</h2>
            <p>Search fictional programmes by state or 5-digit ZIP code to see sample availability and policy rules.</p>
            <form className="stack location-form" action="/find-assistance" method="get">
              <div className="draft-field">
                <label htmlFor="home-state">State (optional)</label>
                <select id="home-state" name="state" defaultValue="">
                  <option value="">All sample states</option>
                  {states.map((s) => (
                    <option key={s.code} value={s.code}>
                      {s.name} ({s.code})
                    </option>
                  ))}
                </select>
              </div>
              <div className="draft-field">
                <label htmlFor="home-zip">ZIP code (optional)</label>
                <input
                  id="home-zip"
                  name="zip"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]{5}"
                  maxLength={5}
                  placeholder="e.g. 98520"
                />
              </div>
              <button className="button" type="submit">
                Search sample programmes <ArrowRight size={16} aria-hidden />
              </button>
            </form>
            <Link href="/find-assistance">
              Browse all sample programmes <ArrowRight size={16} aria-hidden />
            </Link>
          </aside>
        </div>
      </section>

      <section className="container home-section">
        <h2>How it works</h2>
        <div className="step-grid">
          {steps.map(({ icon: Icon, title, text, url }) => (
            <article className="card step" key={title}>
              <Icon size={24} aria-hidden />
              <h3>
                <Link href={url}>{title}</Link>
              </h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="container home-section resource-grid">
        <div className="card">
          <h2>Common questions</h2>
          <details>
            <summary>Do I need an account to browse?</summary>
            <p>You can search fictional programmes and run the preliminary eligibility screener without an account.</p>
          </details>
          <details>
            <summary>Can I submit a real request?</summary>
            <p>No. This prototype uses fictional agencies, synthetic records, and simulated submissions only.</p>
          </details>
          <Link href="/faq">View all questions</Link>
        </div>
        <div className="card">
          <MessageCircle size={24} aria-hidden />
          <h2>Need help getting started?</h2>
          <p>Try the support widget, read about server-side draft privacy, or explore assisted verification.</p>
          <div className="actions">
            <Action href="/contact" secondary>
              Get support
            </Action>
            <Link href="/privacy">Privacy &amp; draft storage</Link>
          </div>
        </div>
      </section>
    </>
  );
}
