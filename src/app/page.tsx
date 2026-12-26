import Link from "next/link";
import { ArrowDownRight, ArrowRight } from "lucide-react";
import { ResourceSearch } from "@/components/resource-search";
import { HousingHelpTopics } from "@/components/housing-help-topics";
import { housingHelpUrl, housingResources } from "@/lib/housing-resources";

const featuredStates = new Set(["AK", "CA", "NE", "NY", "TX", "WA"]);

export default function Home() {
  return (
    <div className="housing-public housing-home">
      <section className="housing-hero">
        <div className="container housing-home-hero">
          <div className="housing-intro">
            <h1>Help with rent,<br /><em>close to home.</em></h1>
            <p>Find rental assistance, housing counseling, and other local resources. Browse all {housingResources.length} states without an account.</p>
            <ResourceSearch />
            <Link className="housing-hero-guide" href="#start-here">How to get started <ArrowDownRight size={17} aria-hidden /></Link>
          </div>
        </div>
      </section>

      <div className="housing-urgent">
        <div className="container">
          <p><strong>Need a place to stay tonight?</strong> Find local shelter and temporary housing.</p>
          <Link href="/pilot/sign-up?topic=shelter">Find emergency shelter <ArrowRight size={17} aria-hidden /></Link>
        </div>
      </div>

      <section className="container housing-purpose" aria-labelledby="housing-purpose-title">
        <div>
          <h2 id="housing-purpose-title">Why HousingBridge exists</h2>
        </div>
        <div className="housing-purpose-copy">
          <p>When rent becomes difficult to pay, finding the right help can be difficult too. Resources are spread across agencies, and each provider has its own eligibility rules and application process. HousingBridge brings housing resources together so renters can find where to start and connect with the people who can help.</p>
          <p>During the COVID-19 pandemic, the U.S. Treasury’s Emergency Rental Assistance programs provided more than $46 billion to support eligible households with rent, utilities, and housing stability services. That history shows the importance of connecting people with assistance. Today, availability varies by location and provider.</p>
          <p><a href="https://home.treasury.gov/system/files/136/ARP_Housing_Investment_Impact_Stories.pdf">Read Treasury’s housing investment stories <ArrowRight size={17} aria-hidden /></a></p>
          <p className="field-hint">HousingBridge is an independent resource directory. Providers determine eligibility and funding.</p>
        </div>
      </section>

      <HousingHelpTopics />

      <section className="container housing-states" aria-labelledby="browse-states">
        <div className="housing-section-heading">
          <h2 id="browse-states">Browse by state</h2>
          <Link href="/find-assistance">See all {housingResources.length} states <ArrowRight size={17} aria-hidden /></Link>
        </div>
        <ul className="housing-state-grid">
          {housingResources.filter(({ code }) => featuredStates.has(code)).map(({ code, state }) => (
            <li key={code}>
              <Link href={`/find-assistance?state=${code}`}>
                <span className="housing-state-code" aria-hidden="true">{code}</span> {state} <ArrowDownRight size={17} aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="container housing-start" id="start-here" aria-labelledby="start-here-title">
        <div className="housing-section-heading">
          <h2 id="start-here-title">Start here</h2>
          <Link href="/how-it-works">Read the renter’s guide <ArrowRight size={17} aria-hidden /></Link>
        </div>
        <ol className="housing-steps" role="list">
          <li>
            <h3><Link href="/find-assistance">Choose your state</Link></h3>
            <p>Open the directory and pick where you live to find local providers.</p>
          </li>
          <li>
            <h3><Link href="/how-it-works#ask-provider">Check what’s available</Link></h3>
            <p>Open the provider’s page to ask what’s open, whether they serve your ZIP code, and how to apply.</p>
          </li>
          <li>
            <h3><Link href="/how-it-works#prepare">Get ready to contact them</Link></h3>
            <p>Keep your lease, rent balance, and any notice handy. Ask the provider how to send any documents they request.</p>
          </li>
        </ol>
      </section>

      <section className="container housing-callout" aria-labelledby="local-help">
        <div>
          <h2 id="local-help">Not sure where to start?</h2>
          <p>Call 211 or visit its housing resource directory to ask about rent, utilities, and other services near you.</p>
        </div>
        <div className="actions">
          <a className="button" href="tel:211">Call 211</a>
          <a href={housingHelpUrl}>Find your local 211 <ArrowRight size={17} aria-hidden /></a>
        </div>
      </section>
    </div>
  );
}
