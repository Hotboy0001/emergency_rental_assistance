import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { ResourceSearch } from "@/components/resource-search";
import { housingHelpUrl, housingResources } from "@/lib/housing-resources";

export const metadata: Metadata = { title: "Find rental assistance" };

export default async function FindAssistance({
  searchParams,
}: {
  searchParams: Promise<{ state?: string | string[] }>;
}) {
  const { state } = await searchParams;
  const requestedState = typeof state === "string" ? state.trim().toUpperCase() : undefined;
  const selected = housingResources.find((resource) => resource.code === requestedState);
  const resources = selected ? [selected] : housingResources;
  return (
    <div className="housing-public housing-directory">
      <section className="housing-directory-intro">
        <div className="container">
          <div>
            <h1>Find rental assistance</h1>
            <p className="lede">Choose a state to find local resources. Providers can explain who qualifies, what’s available, and how to apply.</p>
          </div>
          <div className="housing-directory-filter">
            <ResourceSearch key={selected?.code ?? "all"} compact state={selected?.code} />
            <Link className="housing-directory-guide" href="/how-it-works">How to use this directory</Link>
          </div>
        </div>
      </section>
      <section className="container housing-directory-results" aria-labelledby="resource-results">
        <div className="housing-section-heading">
          <h2 id="resource-results">{selected ? `Resources in ${selected.state}` : `State resources · ${housingResources.length} states`}</h2>
          {selected && <Link href="/find-assistance">View all states</Link>}
        </div>
        {state && !selected && <p className="notice-banner">We couldn’t find that state in the directory. Browse the listings below or use 211 for local help.</p>}
        <ul className="housing-resource-grid">
          {resources.map(({ code, state, provider, description, url }) => (
            <li key={code}>
              <article className="housing-resource">
                <p className="housing-resource-state">{state}</p>
                <div>
                  <h3><a href={url}>{provider} <ArrowUpRight size={17} aria-hidden /></a></h3>
                  <p>{description}</p>
                </div>
              </article>
            </li>
          ))}
        </ul>
        <p className="housing-directory-help">Need more local options? <a href={housingHelpUrl}>Find your local 211</a> or <a href="tel:211">call 211</a>.</p>
      </section>
    </div>
  );
}
