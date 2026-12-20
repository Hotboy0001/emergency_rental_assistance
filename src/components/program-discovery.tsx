"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, MapPin, Search } from "lucide-react";
import { useHydrated } from "@/components/use-hydrated";
import {
  fictionalPrograms,
  filterPrograms,
  getCounties,
  getStates,
  hardshipLabels,
  type AvailabilityStatus,
} from "@/lib/programs";

const statusClass: Record<AvailabilityStatus, string> = {
  open: "badge status-open",
  limited: "badge status-limited",
  waitlist: "badge status-waitlist",
  closed: "badge status-closed",
};

export function ProgramDirectory() {
  const searchParams = useSearchParams();
  const initialState = (searchParams.get("state") ?? "").toUpperCase();
  const initialCounty = searchParams.get("county") ?? "";
  const initialZip = searchParams.get("zip") ?? "";

  return (
    <ProgramDirectoryInner
      initialState={initialState}
      initialCounty={initialCounty}
      initialZip={initialZip}
    />
  );
}

function ProgramDirectoryInner({
  initialState,
  initialCounty,
  initialZip,
}: {
  initialState: string;
  initialCounty: string;
  initialZip: string;
}) {
  const hydrated = useHydrated();
  const [stateInput, setStateInput] = useState(initialState);
  const [countyInput, setCountyInput] = useState(initialCounty);
  const [zipInput, setZipInput] = useState(initialZip);

  const [applied, setApplied] = useState({
    state: initialState,
    county: initialCounty,
    zip: initialZip,
  });
  const [isFiltering, setIsFiltering] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const states = getStates();
  const counties = getCounties(stateInput || undefined);
  const { programs, zipError } = filterPrograms(applied);

  function syncUrl(next: { state: string; county: string; zip: string }) {
    const query = new URLSearchParams();
    if (next.state) query.set("state", next.state);
    if (next.county) query.set("county", next.county);
    if (next.zip) query.set("zip", next.zip);
    const qs = query.toString();
    const target = qs ? `/demo-programmes?${qs}` : "/demo-programmes";
    window.history.replaceState(null, "", target);
  }

  function applyFilters(next: { state: string; county: string; zip: string }) {
    if (timerRef.current) clearTimeout(timerRef.current);
    setIsFiltering(true);
    timerRef.current = setTimeout(() => {
      setApplied(next);
      syncUrl(next);
      setIsFiltering(false);
    }, 120);
  }

  function handleStateChange(nextState: string) {
    setStateInput(nextState);
    const validCounties = getCounties(nextState || undefined);
    const nextCounty = validCounties.includes(countyInput) ? countyInput : "";
    setCountyInput(nextCounty);
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    applyFilters({
      state: stateInput,
      county: countyInput,
      zip: zipInput.trim(),
    });
  }

  function handleReset() {
    setStateInput("");
    setCountyInput("");
    setZipInput("");
    applyFilters({ state: "", county: "", zip: "" });
  }

  return (
    <div className="stack">
      <div className="notice-banner" role="note">
        <strong>Prototype directory notice:</strong> All agencies, service areas, ZIP codes, and availability statuses below are fictional sample data for demonstration only.
      </div>

      <section className="card stack" aria-labelledby="directory-filter-heading">
        <h2 id="directory-filter-heading">Search fictional programmes by location</h2>
        <form className="filter-grid" onSubmit={handleSubmit} noValidate>
          <div className="draft-field">
            <label htmlFor="filter-state">State</label>
            <select
              id="filter-state"
              name="state"
              value={stateInput}
              onChange={(e) => handleStateChange(e.target.value)}
            >
              <option value="">All sample states ({states.length})</option>
              {states.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.name} ({s.code})
                </option>
              ))}
            </select>
          </div>

          <div className="draft-field">
            <label htmlFor="filter-county">County</label>
            <select
              id="filter-county"
              name="county"
              value={countyInput}
              onChange={(e) => setCountyInput(e.target.value)}
            >
              <option value="">All counties ({counties.length})</option>
              {counties.map((county) => (
                <option key={county} value={county}>
                  {county}
                </option>
              ))}
            </select>
          </div>

          <div className="draft-field">
            <label htmlFor="filter-zip">ZIP code (5 digits)</label>
            <input
              id="filter-zip"
              name="zip"
              type="text"
              inputMode="numeric"
              maxLength={10}
              placeholder="e.g. 98520"
              value={zipInput}
              aria-describedby={zipError ? "zip-error" : "zip-hint"}
              aria-invalid={zipError ? "true" : undefined}
              onChange={(e) => setZipInput(e.target.value)}
            />
            <small id="zip-hint" className="field-hint">
              Sample ZIPs: 98520 (WA), 84720 (UT), 43215 (OH), 85001 (AZ)
            </small>
          </div>

          <div className="actions filter-actions">
            <button type="submit" className="button" disabled={!hydrated}>
              <Search size={17} aria-hidden />
              Search programmes
            </button>
            <button type="button" className="button secondary" disabled={!hydrated} onClick={handleReset}>
              Clear filters
            </button>
          </div>
        </form>
      </section>

      {isFiltering && (
        <div className="card" role="status" aria-live="polite">
          <p>Searching fictional programmes…</p>
        </div>
      )}

      {!isFiltering && zipError && (
        <div id="zip-error" className="card alert-card" role="alert">
          <h2>Invalid ZIP code format</h2>
          <p>{zipError}</p>
          <button type="button" className="button secondary" onClick={handleReset}>
            Reset search filters
          </button>
        </div>
      )}

      {!isFiltering && !zipError && programs.length === 0 && (
        <div className="card empty" role="status">
          <h2>No fictional programmes match that location</h2>
          <p>
            No sample programme is configured for{" "}
            {[applied.zip && `ZIP ${applied.zip}`, applied.county, applied.state]
              .filter(Boolean)
              .join(", ")}
            . Try clearing one or more filters to browse all {fictionalPrograms.length} sample programmes.
          </p>
          <div className="actions">
            <button type="button" className="button" onClick={handleReset}>
              Show all sample programmes
            </button>
            <Link className="button secondary" href="/eligibility">
              Try preliminary eligibility
            </Link>
          </div>
        </div>
      )}

      {!isFiltering && !zipError && programs.length > 0 && (
        <section className="stack" aria-live="polite" aria-label="Matching sample programmes">
          <div className="split">
            <h2>
              {programs.length === fictionalPrograms.length
                ? `All sample programmes (${programs.length})`
                : `Matching sample programmes (${programs.length})`}
            </h2>
            <Link href="/eligibility">Check preliminary eligibility</Link>
          </div>

          <div className="program-grid">
            {programs.map((program) => (
              <article className="card stack program-card" key={program.id}>
                <div className="split">
                  <span className="eyebrow">{program.agencyName}</span>
                  <span className={statusClass[program.status]}>{program.availabilityLabel}</span>
                </div>
                <h3>{program.name}</h3>
                <p>{program.summary}</p>

                <dl className="meta-list">
                  <div>
                    <dt>Service area</dt>
                    <dd>
                      <MapPin size={15} aria-hidden /> {program.county}, {program.stateName} ({program.stateCode}) · ZIPs:{" "}
                      {program.zipCodes.join(", ")}
                    </dd>
                  </div>
                  <div>
                    <dt>Eligibility summary</dt>
                    <dd>{program.eligibilitySummary}</dd>
                  </div>
                  <div>
                    <dt>Sample assistance cap</dt>
                    <dd>
                      {program.maxAwardSummary} · Qualifying hardships:{" "}
                      {program.reasons.map((r) => hardshipLabels[r]).join("; ")}
                    </dd>
                  </div>
                </dl>

                <div className="actions">
                  <Link className="button secondary" href={`/program-details?program=${program.id}`}>
                    Programme details
                  </Link>
                  <Link className="button secondary" href={`/eligibility?program=${program.id}`}>
                    Check eligibility
                  </Link>
                  {program.draftSupported && (
                    <Link className="button" href={`/applicant/new-application?agency=${program.id}`}>
                      Start sample draft <ArrowRight size={16} aria-hidden />
                    </Link>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
