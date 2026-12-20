"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight } from "lucide-react";
import {
  fictionalPrograms,
  getProgramById,
  hardshipLabels,
  incomeLimitForHousehold,
  type AvailabilityStatus,
} from "@/lib/programs";

const statusClass: Record<AvailabilityStatus, string> = {
  open: "badge status-open",
  limited: "badge status-limited",
  waitlist: "badge status-waitlist",
  closed: "badge status-closed",
};

export function ProgramDetailsView() {
  const searchParams = useSearchParams();
  const programParam = searchParams.get("program");
  const selected = programParam ? getProgramById(programParam) : fictionalPrograms[0];

  if (programParam && !selected) {
    return (
      <div className="stack">
        <div className="card alert-card" role="alert">
          <h2>Fictional programme not found</h2>
          <p>
            No sample programme matches identifier <code>{programParam}</code>. Choose one of the configured demonstration programmes below or return to the directory.
          </p>
          <div className="actions">
            <Link className="button" href="/demo-programmes">
              Return to directory
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const program = selected ?? fictionalPrograms[0];

  return (
    <div className="stack">
      <div className="notice-banner" role="note">
        <strong>Fictional agency specification:</strong> Service areas, income limits, and documentation rules shown here are synthetic demonstration policies, not live government programme terms.
      </div>

      <nav className="card stack" aria-label="Select a sample programme">
        <h2>Browse sample programmes</h2>
        <div className="actions">
          {fictionalPrograms.map((item) => (
            <Link
              key={item.id}
              href={`/program-details?program=${item.id}`}
              className={item.id === program.id ? "button compact" : "button secondary compact"}
              aria-current={item.id === program.id ? "page" : undefined}
            >
              {item.name}
            </Link>
          ))}
        </div>
      </nav>

      <article className="card stack">
        <div className="split">
          <span className="eyebrow">{program.agencyName}</span>
          <span className={statusClass[program.status]}>{program.availabilityLabel}</span>
        </div>

        <h2>{program.name}</h2>
        <p>{program.summary}</p>

        <dl className="meta-list">
          <div>
            <dt>Jurisdiction &amp; ZIP coverage (Fictional)</dt>
            <dd>
              {program.county}, {program.stateName} ({program.stateCode}) — ZIP codes:{" "}
              {program.zipCodes.join(", ")}
            </dd>
          </div>
          <div>
            <dt>Intake timeline</dt>
            <dd>{program.deadlineSummary}</dd>
          </div>
          <div>
            <dt>Maximum sample assistance</dt>
            <dd>{program.maxAwardSummary}</dd>
          </div>
          <div>
            <dt>Qualifying rental hardships</dt>
            <dd>{program.reasons.map((r) => hardshipLabels[r]).join(" · ")}</dd>
          </div>
          <div>
            <dt>Fictional monthly income limits by household size</dt>
            <dd>
              1 person: ${incomeLimitForHousehold(program, 1).toLocaleString("en-US")}/mo · 2 people: $
              {incomeLimitForHousehold(program, 2).toLocaleString("en-US")}/mo · 4 people: $
              {incomeLimitForHousehold(program, 4).toLocaleString("en-US")}/mo
            </dd>
          </div>
        </dl>

        <h3>Sample documentation checklist</h3>
        <ul>
          {program.requiredDocuments.map((doc) => (
            <li key={doc}>{doc}</li>
          ))}
        </ul>

        <div className="actions">
          <Link className="button" href={`/eligibility?program=${program.id}`}>
            Check preliminary eligibility <ArrowRight size={17} aria-hidden />
          </Link>
          {program.draftSupported ? (
            <>
              <Link className="button secondary" href={`/register?program=${program.id}`}>
                Create sample account to apply
              </Link>
              <Link className="button secondary" href={`/applicant/new-application?agency=${program.id}`}>
                Try anonymous draft demo
              </Link>
            </>
          ) : (
            <Link className="button secondary" href="/demo-programmes">
              Browse open sample programmes
            </Link>
          )}
        </div>
      </article>
    </div>
  );
}
