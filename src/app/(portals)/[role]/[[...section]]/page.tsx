import { Suspense } from "react";
import Link from "next/link";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { Bell } from "lucide-react";
import { Profile } from "@/components/demo";
import { PublicPage, publicStaticParams } from "@/components/public-page";
import { Support } from "@/components/support";
import { Action, Empty } from "@/components/ui";
import { requireSandboxAccount } from "@/features/accounts/session";
import { agencies, draftCompletion } from "@/features/drafts/config";
import { draftCookie } from "@/features/drafts/messages";
import { draftStore } from "@/features/drafts/store";
import { DraftWorkspace } from "@/features/drafts/workspace";
import {
  applicationStatuses,
  applicationSteps,
  hasKey,
  roles,
  slug,
} from "@/lib/catalog";
import { getSupportedDraftProgramId } from "@/lib/programs";

const examples = {
  landlord: ["Tenant assistance requests", "One sample request is awaiting a rent confirmation.", "tenant-assistance-requests"],
  support: ["Assigned cases", "One sample inquiry about assisted verification.", "assigned-cases"],
  agency: ["Application review", "One synthetic rental assistance case is under review.", "applications"],
  platform: ["Agency management", "Two fictional tenant records illustrate the multi-agency model.", "agency-management"],
} as const;

export function generateStaticParams() {
  return [
    ...publicStaticParams().map((item) => ({ ...item, section: [] })),
    ...Object.entries(roles).flatMap(([role, item]) =>
      item.sections.map((section, index) => ({ role, section: index ? [slug(section)] : [] }))
    ),
  ];
}

function ApplicationStatus({ details = false }: { details?: boolean }) {
  return (
    <section className="card stack">
      <div className="split">
        <h2>Sample application</h2>
        <span className="badge">{applicationStatuses[4]}</span>
      </div>
      <p>HB-DEMO-001 · Avery Morgan</p>
      {details ? (
        <ol className="timeline">
          {[1, 2, 4].map((index) => (
            <li key={index}>{applicationStatuses[index]}</li>
          ))}
        </ol>
      ) : (
        <Link href="/applicant/application-details">View application timeline</Link>
      )}
    </section>
  );
}

async function SessionDraftSummary() {
  const token = (await cookies()).get(draftCookie)?.value;
  if (!token) return null;
  const store = draftStore();
  const actor = await store.session(token);
  if (!actor) return null;
  const draft = await store.read(token);
  const policy = agencies[actor.tenant];
  const progress = draftCompletion(draft);

  return (
    <section className="card stack">
      <div className="split">
        <h2>Your browser session draft</h2>
        <span className={`badge ${draft?.status === "submitted" ? "status-open" : "status-limited"}`}>
          {draft?.status === "submitted" ? "Submitted (Demo)" : `Draft · ${progress.percent}%`}
        </span>
      </div>
      <p>
        <strong>Fictional agency:</strong> {policy.name}
        {draft ? (
          <>
            {" "}
            · <strong>Reference:</strong> <code>{draft.id}</code>
          </>
        ) : null}
      </p>
      {draft?.confirmationCode && (
        <p>
          <strong>Simulated confirmation:</strong> <code>{draft.confirmationCode}</code>
        </p>
      )}
      <Link href="/applicant/new-application">
        {draft?.status === "submitted" ? "View simulated confirmation" : "Continue saved draft"}
      </Link>
    </section>
  );
}

export default async function PortalPage({
  params,
  searchParams,
}: {
  params: Promise<{ role: string; section?: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { role, section = [] } = await params;
  if (section.length > 1) notFound();
  if (!hasKey(roles, role)) {
    if (section.length) notFound();
    if (role === "verify-email" || role === "verify-phone" || role === "sessions") {
      await requireSandboxAccount();
    }
    const query = await searchParams;
    const reason = typeof query.reason === "string" ? query.reason : undefined;
    const notice = typeof query.notice === "string" ? query.notice : undefined;
    const program = getSupportedDraftProgramId(query.program ?? query.agency);
    return <PublicPage page={role} reason={reason} notice={notice} program={program} />;
  }
  const portal = roles[role];
  const active = section[0] ?? "overview";
  const label = portal.sections.find((name) => slug(name) === active);
  if (!label) notFound();
  const base = "/" + role;
  const overview = active === "overview";
  let content: React.ReactNode = (
    <Empty>
      <span>
        This section is available for navigation. Operational records will appear after the corresponding integration is built.
      </span>
    </Empty>
  );

  if (role === "applicant") {
    if (overview) {
      content = (
        <div className="portal-grid">
          <Profile />
          <div className="stack">
            <ApplicationStatus />
            <section className="card">
              <h2>Outstanding actions</h2>
              <p>Identity verification is incomplete in this sample profile.</p>
              <Link href="/applicant/identity-verification">Review identity verification</Link>
            </section>
            <section className="card">
              <h2>Recent notifications</h2>
              <p>Your sample application moved to review.</p>
              <Link href="/applicant/notifications">See notifications</Link>
              <p>
                <Link href="/demo-programmes">Search fictional assistance programmes</Link>
              </p>
            </section>
          </div>
        </div>
      );
    }
    if (active === "my-profile") content = <Profile />;
    if (active === "identity-verification") content = <Profile interactive />;
    if (active === "application-details") {
      content = (
        <div className="stack">
          <Suspense fallback={<p className="card" role="status">Loading HousingBridge…</p>}>
            <SessionDraftSummary />
          </Suspense>
          <ApplicationStatus details />
        </div>
      );
    }
    if (active === "my-applications") {
      content = (
        <div className="stack">
          <Suspense fallback={<p className="card" role="status">Loading HousingBridge…</p>}>
            <SessionDraftSummary />
          </Suspense>
          <ApplicationStatus />
          <Action href="/applicant/new-application" secondary>
            Open sample draft workspace
          </Action>
        </div>
      );
    }
    if (active === "new-application") {
      const { lang, result, agency } = await searchParams;
      content = (
        <div className="stack">
          <Suspense fallback={<p className="card" role="status">Loading HousingBridge…</p>}>
            <DraftWorkspace lang={lang} result={result} agency={agency} />
          </Suspense>
          <section className="card">
            <h2>Sample application steps</h2>
            <ol className="flow">
              {applicationSteps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </section>
        </div>
      );
    }
    if (active === "notifications") {
      content = (
        <section className="card">
          <h2>Sample notification</h2>
          <p>Your sample application moved to review.</p>
          <Link href="/applicant/application-details">View the timeline</Link>
        </section>
      );
    }
    if (active === "help-and-support") content = <Action href="/contact">Open support resources</Action>;
    if (active === "payment-status") {
      content = <Empty title="No sample payment scheduled">The sample application is under review.</Empty>;
    }
  } else {
    const [title, description, target] = examples[role];
    if (overview || active === target) {
      content = (
        <section className="card">
          <h2>{title}</h2>
          <p>{description}</p>
          {overview && <Action href={base + "/" + target}>Open sample section</Action>}
        </section>
      );
    }
    if (role === "support" && (active === "active-conversations" || active === "conversation-history")) {
      content = (
        <section className="card">
          <h2>Sample conversation</h2>
          <p>
            <strong>Applicant:</strong> I need help with verification.
          </p>
          <p>
            <strong>Agent:</strong> We can review assisted verification options with you.
          </p>
        </section>
      );
    }
  }

  return (
    <div className="container portal">
      <aside className="sidebar">
        <p className="eyebrow">{portal.title} portal</p>
        <nav aria-label={portal.title + " navigation"}>
          {portal.sections.map((name, index) => (
            <Link
              key={name}
              aria-current={name === label ? "page" : undefined}
              href={index ? base + "/" + slug(name) : base}
            >
              {name}
            </Link>
          ))}
        </nav>
        <Link href="/demo-portals">Switch demo portal</Link>
      </aside>
      <div className="portal-body">
        <div className="split portal-header">
          <span className="badge">Sample workspace</span>
          <div className="account">
            {role === "applicant" && (
              <Link href="/applicant/notifications" aria-label="Notifications, one sample update">
                <Bell size={19} aria-hidden />
                <span className="dot" />
              </Link>
            )}
            <details>
              <summary>{role === "applicant" ? "Avery Morgan" : "Demo account"}</summary>
              <Link href="/account">Sandbox account</Link>
              <Link href="/sessions">Session management</Link>
              <Link href="/sign-in">Back to sign in</Link>
            </details>
          </div>
        </div>
        <h1>{overview && role === "applicant" ? "Welcome, Avery" : label}</h1>
        {content}
      </div>
      <Support />
    </div>
  );
}
