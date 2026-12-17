"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, CheckCircle2, XCircle } from "lucide-react";
import { useHydrated } from "@/components/use-hydrated";
import {
  evaluateEligibility,
  fictionalPrograms,
  getProgramById,
  shortProgramSelectLabels,
  parseScreeningFormValues,
  type ProgramId,
  type ScreeningHardship,
  type ScreeningResult,
} from "@/lib/programs";

const shortHardshipSelectLabels: Record<ScreeningHardship, string> = {
  "lost-income": "Lost income / reduced hours",
  "unexpected-expense": "Unexpected household expense",
  "housing-cost-increase": "Housing / utility cost increase",
  none: "No qualifying hardship",
};

export function EligibilityScreener() {
  const searchParams = useSearchParams();
  const initialProgram = getProgramById(searchParams.get("program"))?.id ?? "harbor";
  return <EligibilityScreenerInner key={initialProgram} initialProgram={initialProgram} />;
}

function EligibilityScreenerInner({ initialProgram }: { initialProgram: ProgramId }) {
  const hydrated = useHydrated();
  const [jurisdiction, setJurisdiction] = useState<ProgramId | "other">(initialProgram);
  const [householdSize, setHouseholdSize] = useState("2");
  const [monthlyIncome, setMonthlyIncome] = useState("3200");
  const [hardship, setHardship] = useState<ScreeningHardship>("lost-income");
  const [monthsOwed, setMonthsOwed] = useState("2");
  const [arrearsAmount, setArrearsAmount] = useState("2400");

  const [validationError, setValidationError] = useState<string | null>(null);
  const [result, setResult] = useState<ScreeningResult | null>(null);

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();

    const parsed = parseScreeningFormValues({
      householdSize,
      monthlyIncome,
      monthsOwed,
      arrearsAmount,
    });

    if (!parsed.ok) {
      setValidationError(parsed.error);
      setResult(null);
      return;
    }

    setValidationError(null);
    setResult(
      evaluateEligibility({
        jurisdiction,
        householdSize: parsed.householdSize,
        monthlyIncome: parsed.monthlyIncome,
        hardship,
        monthsOwed: parsed.monthsOwed,
        arrearsAmount: parsed.arrearsAmount,
      })
    );
  }

  return (
    <div className="stack">
      <div className="notice-banner" role="note">
        <strong>Demonstration screener only:</strong> Uses fictional agency policies and synthetic thresholds. Do not enter real personal or financial data. Results are not official government eligibility determinations.
      </div>

      <section className="card stack" aria-labelledby="screener-heading">
        <h2 id="screener-heading">Sample preliminary eligibility check</h2>
        <p>
          Test how different fictional agency rules respond to household size, income, hardship, and past-due rent balances.
        </p>

        <form className="filter-grid" onSubmit={handleSubmit} noValidate>
          <div className="draft-field">
            <label htmlFor="screen-jurisdiction">Residential jurisdiction (fictional agency)</label>
            <select
              id="screen-jurisdiction"
              value={jurisdiction}
              onChange={(e) => setJurisdiction(e.target.value as ProgramId | "other")}
            >
              {fictionalPrograms.map((program) => (
                <option key={program.id} value={program.id}>
                  {shortProgramSelectLabels[program.id]}
                </option>
              ))}
              <option value="other">Other U.S. area (not in demo)</option>
            </select>
          </div>

          <div className="draft-field">
            <label htmlFor="screen-size">Household size (people)</label>
            <select
              id="screen-size"
              value={householdSize}
              onChange={(e) => setHouseholdSize(e.target.value)}
            >
              {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                <option key={n} value={String(n)}>
                  {n} {n === 1 ? "person" : "people"}
                </option>
              ))}
            </select>
          </div>

          <div className="draft-field">
            <label htmlFor="screen-income">Sample monthly gross income (USD)</label>
            <input
              id="screen-income"
              type="number"
              min={0}
              max={50000}
              step={50}
              value={monthlyIncome}
              onChange={(e) => setMonthlyIncome(e.target.value)}
            />
          </div>

          <div className="draft-field">
            <label htmlFor="screen-hardship">Rental hardship reason</label>
            <select
              id="screen-hardship"
              value={hardship}
              onChange={(e) => setHardship(e.target.value as ScreeningHardship)}
            >
              {(
                Object.entries(shortHardshipSelectLabels) as [ScreeningHardship, string][]
              ).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div className="draft-field">
            <label htmlFor="screen-months">Months of outstanding rent</label>
            <input
              id="screen-months"
              type="number"
              min={0}
              max={12}
              step={1}
              value={monthsOwed}
              onChange={(e) => setMonthsOwed(e.target.value)}
            />
          </div>

          <div className="draft-field">
            <label htmlFor="screen-arrears">Estimated past-due rent balance (USD)</label>
            <input
              id="screen-arrears"
              type="number"
              min={0}
              max={50000}
              step={50}
              value={arrearsAmount}
              onChange={(e) => setArrearsAmount(e.target.value)}
            />
          </div>

          <div className="actions filter-actions">
            <button type="submit" className="button" disabled={!hydrated}>
              Check sample eligibility
            </button>
            <Link className="button secondary" href="/find-assistance">
              Browse directory
            </Link>
          </div>
        </form>
      </section>

      {validationError && (
        <div className="card alert-card" role="alert">
          <h2>Check your sample entries</h2>
          <p>{validationError}</p>
        </div>
      )}

      {result && (
        <section
          className={`card stack ${result.outcome === "likely-match" ? "result-match" : result.outcome === "partial-match" ? "result-partial" : "result-none"}`}
          role="status"
          aria-live="polite"
        >
          <div className="split">
            <span className="eyebrow">Demonstration screening output</span>
            <span
              className={`badge ${
                result.outcome === "likely-match"
                  ? "status-open"
                  : result.outcome === "partial-match"
                    ? "status-limited"
                    : "status-closed"
              }`}
            >
              {result.outcome === "likely-match"
                ? "Preliminary match (Demo)"
                : result.outcome === "partial-match"
                  ? "Partial match (Demo)"
                  : "Not matched (Demo)"}
            </span>
          </div>

          <h2>{result.headline}</h2>
          <p>{result.summary}</p>

          {result.capNotice && (
            <div className="notice-banner" role="note">
              <strong>Advertised award cap notice:</strong> {result.capNotice}
            </div>
          )}

          <ul className="rows screening-checks">
            {result.checks.map((check) => (
              <li key={check.id}>
                <div className="check-row">
                  {check.passed ? (
                    <CheckCircle2 size={18} className="icon-pass" aria-hidden />
                  ) : (
                    <XCircle size={18} className="icon-fail" aria-hidden />
                  )}
                  <div>
                    <strong>{check.label}</strong>
                    <p>{check.detail}</p>
                  </div>
                </div>
                <span className={`badge ${check.passed ? "status-open" : "status-closed"}`}>
                  {check.passed ? "Meets sample rule" : "Outside sample rule"}
                </span>
              </li>
            ))}
          </ul>

          <p className="field-hint">
            Reminder: This tool demonstrates prototype rules using synthetic thresholds. Only an authorized local agency can issue a real eligibility decision. To submit a sample receipt and share lease details with a landlord, create a sample account or sign in.
          </p>

          <div className="actions">
            {result.canStartDraft && result.program && (
              <>
                <Link className="button" href={`/register?program=${result.program.id}`}>
                  Create sample account to apply <ArrowRight size={17} aria-hidden />
                </Link>
                <Link
                  className="button secondary"
                  href={`/workspace/applicant/draft?agency=${result.program.id}`}
                >
                  Open protected draft (signed in)
                </Link>
                <Link
                  className="button secondary"
                  href={`/applicant/new-application?agency=${result.program.id}`}
                >
                  Try anonymous draft demo
                </Link>
              </>
            )}
            {result.program && (
              <Link className="button secondary" href={`/program-details?program=${result.program.id}`}>
                View {result.program.name} details
              </Link>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
