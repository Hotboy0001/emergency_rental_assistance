import Image from "next/image";
import Link from "next/link";
import { ArrowDownRight, ArrowRight, ArrowUpRight, Compass, FileText, House, MapPin, Phone } from "lucide-react";
import { ResourceSearch } from "@/components/resource-search";
import { HousingHelpTopics } from "@/components/housing-help-topics";
import { HomepageMotion } from "@/components/motion/homepage-motion";
import { HomeSceneSlot } from "@/components/motion/home-scene-slot";
import { housingHelpUrl, housingResources } from "@/lib/housing-resources";
import entrance from "../../public/housing-entrance.webp";

const featuredStates = new Set(["AK", "CA", "NE", "NY", "TX", "WA"]);

export default function Home() {
  return (
    <HomepageMotion>
      <section className="housing-hero">
        <div className="container housing-hero-grid">
          <div className="housing-intro">
            <h1>Find help<br />with rent.</h1>
            <p>Find rental assistance, housing counseling, and local support in the state where you live.</p>
            <ResourceSearch />
            <Link className="housing-hero-guide" href="#start-here">How to get started <ArrowDownRight size={17} aria-hidden /></Link>
          </div>
          <div className="housing-hero-art">
            <div className="housing-photo">
              <Image src={entrance} alt="" preload sizes="(max-width: 579px) 92vw, (max-width: 760px) 37vw, 48vw" />
            </div>
            <Link href="/find-assistance" className="housing-coverage">
              <span>Resources in <strong>{housingResources.length} states</strong></span>
              <ArrowUpRight size={19} aria-hidden />
            </Link>
          </div>
        </div>
      </section>

      <div className="housing-urgent">
        <div className="container">
          <p><strong>Need a place to stay tonight?</strong> Find local shelter and temporary housing.</p>
          <a href="https://www.usa.gov/emergency-housing">Find emergency shelter <ArrowUpRight size={17} aria-hidden /></a>
        </div>
      </div>

      <HousingHelpTopics />

      <section className="container housing-states" aria-labelledby="browse-states">
        <div className="housing-section-heading">
          <h2 id="browse-states">Browse by state</h2>
          <Link href="/find-assistance">See the full directory <ArrowRight size={17} aria-hidden /></Link>
        </div>
        <ul className="housing-state-grid">
          {housingResources.filter(({ code }) => featuredStates.has(code)).map(({ code, state }) => (
            <li key={code}>
              <Link href={`/find-assistance?state=${code}`}>
                {state} <ArrowDownRight size={17} aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="container housing-start" id="start-here" aria-labelledby="start-here-title">
        <div className="housing-start-intro">
          <div>
            <div className="housing-section-heading">
              <h2 id="start-here-title">Start here</h2>
              <Link href="/how-it-works">Read the renter’s guide <ArrowRight size={17} aria-hidden /></Link>
            </div>
            <p>Anyone can browse. Here’s how to get from a state listing to a provider that can answer your questions.</p>
          </div>
          <HomeSceneSlot><House size={42} strokeWidth={1.45} /></HomeSceneSlot>
        </div>
        <div className="housing-guide-grid">
          <article className="housing-guide-card">
            <div className="housing-guide-icon" aria-hidden="true"><MapPin /></div>
            <h3><Link href="/find-assistance">Choose your state</Link></h3>
            <p>Open Find assistance, pick where you live, and select Filter resources. You’ll see where to start locally.</p>
          </article>
          <article className="housing-guide-card">
            <div className="housing-guide-icon" aria-hidden="true"><Compass /></div>
            <h3><Link href="/how-it-works#ask-provider">Check what’s available</Link></h3>
            <p>Open the provider’s page to ask what’s open, whether they serve your ZIP code, and how to apply.</p>
          </article>
          <article className="housing-guide-card">
            <div className="housing-guide-icon" aria-hidden="true"><FileText /></div>
            <h3><Link href="/how-it-works#prepare">Get ready to contact them</Link></h3>
            <p>Keep your lease, rent balance, and any notice handy. Ask the provider how to send any documents they request.</p>
          </article>
        </div>
      </section>

      <section className="container housing-callout" aria-labelledby="local-help">
        <div>
          <Phone size={22} aria-hidden />
          <h2 id="local-help">Talk to someone near you</h2>
          <p>Call 211 or visit its housing resource directory to ask about rent, utilities, and other services near you.</p>
        </div>
        <div className="actions">
          <a className="button" href="tel:211">Call 211</a>
          <a href={housingHelpUrl}>Find your local 211 <ArrowRight size={17} aria-hidden /></a>
        </div>
      </section>
    </HomepageMotion>
  );
}
