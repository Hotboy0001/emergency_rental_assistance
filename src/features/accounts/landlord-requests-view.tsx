import { cookies } from "next/headers";
import Link from "next/link";
import { forbidden, redirect } from "next/navigation";
import { agencies } from "@/features/drafts/config";
import { draftMessages } from "@/features/drafts/messages";
import { getProgramById } from "@/lib/programs";
import { respondToLandlordVerificationRequest, signOutAccount } from "./actions";
import {
  accountCookie,
  accountPresets,
  landlordResponseNotePresets,
  type LandlordRequestStatus,
} from "./config";
import { LandlordResponseForm } from "./landlord-response-form";
import { requireSandboxRole } from "./session";
import { accountStore } from "./store";

const copy = draftMessages["en-US"];

const statusBadge: Record<LandlordRequestStatus, { label: string; className: string }> = {
  pending: { label: "Pending review", className: "status-limited" },
  confirmed: { label: "Confirmed", className: "status-open" },
  discrepancy: { label: "Discrepancy flagged", className: "status-closed" },
  withdrawn: { label: "Withdrawn by applicant", className: "status-closed" },
};

const detailNoticeMessages: Record<string, { text: string; alert?: boolean }> = {
  confirmed: {
    text: "Saved your confirmation of the sample lease and arrears details. The applicant's receipt remains unchanged.",
  },
  discrepancy: {
    text: "Saved your discrepancy flag for this sample landlord request. The applicant can now see your updated status.",
  },
  conflict: {
    text: "This request was updated in another tab or session. Your latest recorded decision was preserved—review it below before submitting again.",
    alert: true,
  },
  invalid: {
    text: "Select a compatible decision and synthetic response note option. Incompatible combinations do not change the recorded response.",
    alert: true,
  },
  "stale-session": {
    text: "That response came from an earlier or signed-out session. No decision was changed.",
    alert: true,
  },
};

function formatCurrencyUsd(amount: number): string {
  return `$${amount.toLocaleString("en-US")}`;
}

export async function LandlordRequestsListView() {
  await requireSandboxRole("landlord");
  const token = (await cookies()).get(accountCookie)?.value ?? "";
  const result = await accountStore().listLandlordVerificationRequests(token);

  if (!result.ok) {
    if (result.reason === "role") {
      forbidden();
    }
    redirect("/sign-in?reason=signin-required");
  }

  const { account, session, requests } = result;
  const preset = accountPresets[account.presetId];

  return (
    <div className="container narrow page stack">
      <div className="split">
        <div>
          <p className="eyebrow">Protected landlord workspace · Synthetic requests</p>
          <h1>Landlord verification requests</h1>
        </div>
        <span className="badge">{preset.roleLabel}</span>
      </div>

      <div>
        <Link className="button secondary compact" href="/workspace/landlord">
          Back to landlord workspace
        </Link>
      </div>

      <div className="notice-banner" role="note">
        <strong>Scoped synthetic view only:</strong> Showing verification requests addressed solely
        to your landlord account (<code>{account.id}</code>). Only sample lease and past-due arrears
        fields appear here; applicant income, household size, hardship reason, and non-lease
        documents stay private.
      </div>

      <section className="card stack" aria-labelledby="landlord-requests-heading">
        <div className="split">
          <h2 id="landlord-requests-heading">Requests shared with your account</h2>
          <span className="badge status-limited" data-testid="landlord-requests-total">
            {requests.length} total
          </span>
        </div>

        {requests.length === 0 ? (
          <p className="field-hint" data-testid="landlord-requests-empty">
            No submitted sample applications have been shared with your sandbox landlord account yet.
            An applicant must explicitly share their submitted application with{" "}
            <code>{account.id}</code>.
          </p>
        ) : (
          <ul className="rows" aria-label="Linked landlord verification requests">
            {requests.map((req) => {
              const policy = agencies[req.agency];
              const program = getProgramById(req.agency);
              const badge = statusBadge[req.status];
              return (
                <li key={req.id} data-testid={`landlord-request-row-${req.id}`}>
                  <div className="stack">
                    <strong>
                      {program?.name ?? policy.name} ({policy.name})
                    </strong>
                    <span>
                      {copy[req.propertyPreset]} · {req.months} months ·{" "}
                      {formatCurrencyUsd(req.rentArrears)} past due
                    </span>
                    <small>
                      {req.leaseDocumentTitle ?? "No sample lease attached"} · Ref{" "}
                      <code>{req.confirmationCode}</code> · <code>v{req.revision}</code>
                    </small>
                  </div>
                  <div className="actions">
                    <span
                      className={`badge ${badge.className}`}
                      data-testid={`landlord-request-status-${req.id}`}
                    >
                      {badge.label}
                    </span>
                    <Link
                      className="button compact"
                      href={`/workspace/landlord/requests/${req.id}`}
                    >
                      Review request
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="card stack">
        <h2>Related pages</h2>
        <div className="actions">
          <Link className="button secondary" href="/workspace/landlord">
            Back to protected landlord workspace
          </Link>
          <Link className="button secondary" href="/landlord/tenant-assistance-requests">
            Browse public landlord demo portal
          </Link>
          <form action={signOutAccount}>
            <input type="hidden" name="sessionId" value={session.sessionId} />
            <input type="hidden" name="returnTo" value="/workspace/landlord/requests" />
            <button className="button secondary" type="submit">
              Sign out
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}

export async function LandlordRequestDetailView({
  requestId,
  notice,
}: {
  requestId: string;
  notice?: string;
}) {
  await requireSandboxRole("landlord");
  const token = (await cookies()).get(accountCookie)?.value ?? "";
  const result = await accountStore().getLandlordVerificationRequest(token, requestId);

  if (!result.ok) {
    if (result.reason === "role" || result.reason === "forbidden") {
      forbidden();
    }
    redirect("/sign-in?reason=signin-required");
  }

  const { account, session, request } = result;
  const preset = accountPresets[account.presetId];
  const policy = agencies[request.agency];
  const program = getProgramById(request.agency);
  const badge = statusBadge[request.status];
  const noticeEntry =
    notice && Object.hasOwn(detailNoticeMessages, notice)
      ? detailNoticeMessages[notice]
      : undefined;

  return (
    <div className="container narrow page stack">
      <div className="split">
        <div>
          <p className="eyebrow">Protected landlord workspace · Request detail</p>
          <h1>Sample lease and arrears verification</h1>
        </div>
        <span className="badge">{preset.roleLabel}</span>
      </div>

      <div>
        <Link className="button secondary compact" href="/workspace/landlord/requests">
          Back to request list
        </Link>
      </div>

      {noticeEntry && (
        <div
          className={noticeEntry.alert ? "alert-banner" : "status-banner"}
          role={noticeEntry.alert ? "alert" : "status"}
        >
          {noticeEntry.text}
        </div>
      )}

      <div className="notice-banner" role="note">
        <strong>Minimal lease &amp; arrears view only:</strong> Linked solely to your landlord account (
        <code>{account.id}</code>). Only sample tenancy and arrears details are shared; income band,
        household size, hardship reason, and non-lease documents are excluded, and your response does
        not alter the applicant&apos;s immutable submission receipt.
      </div>

      <section className="card stack" aria-labelledby="landlord-detail-heading">
        <div className="split">
          <div>
            <h2 id="landlord-detail-heading">{program?.name ?? policy.name}</h2>
            <p className="field-hint">
              {policy.name} · Confirmation reference <code>{request.confirmationCode}</code>
            </p>
          </div>
          <span className={`badge ${badge.className}`} data-testid="landlord-detail-status">
            {badge.label}
          </span>
        </div>

        <dl className="meta-list">
          <div>
            <dt>Request reference</dt>
            <dd>
              <code data-testid="landlord-detail-request-id">{request.id}</code> ·{" "}
              <code data-testid="landlord-detail-revision">v{request.revision}</code>
            </dd>
          </div>
          <div>
            <dt>Scoped fictional agency</dt>
            <dd data-testid="landlord-detail-agency">{policy.name}</dd>
          </div>
          <div>
            <dt>Sample landlord / property preset</dt>
            <dd data-testid="landlord-detail-property">{copy[request.propertyPreset]}</dd>
          </div>
          <div>
            <dt>Sample household preset</dt>
            <dd data-testid="landlord-detail-applicant">
              {request.applicantPreset ? copy[request.applicantPreset] : "Synthetic applicant"}
            </dd>
          </div>
          <div>
            <dt>Months of outstanding rent</dt>
            <dd data-testid="landlord-detail-months">{request.months}</dd>
          </div>
          <div>
            <dt>Sample past-due rent balance</dt>
            <dd data-testid="landlord-detail-arrears">
              {formatCurrencyUsd(request.rentArrears)}
            </dd>
          </div>
          <div>
            <dt>Attached sample lease fixture</dt>
            <dd data-testid="landlord-detail-lease">
              {request.leaseDocumentTitle ?? "Not attached (optional)"}
            </dd>
          </div>
          <div>
            <dt>Recorded synthetic response note</dt>
            <dd data-testid="landlord-detail-note">
              {landlordResponseNotePresets[request.landlordNotePreset].label}
            </dd>
          </div>
          <div>
            <dt>Responded at (UTC)</dt>
            <dd data-testid="landlord-detail-responded-at">
              {request.respondedAt ? <code>{request.respondedAt}</code> : "Awaiting decision"}
            </dd>
          </div>
        </dl>
      </section>

      <section className="card stack" aria-labelledby="landlord-respond-heading">
        <h2 id="landlord-respond-heading">Confirm details or flag a discrepancy</h2>
        <p className="field-hint">
          Submit a synthetic verification decision for this linked request. Stale tabs from earlier
          revisions are rejected cleanly so newer decisions stay intact.
        </p>

        <LandlordResponseForm
          key={`${request.id}:v${request.revision}:${request.updatedAt}`}
          sessionId={session.sessionId}
          requestId={request.id}
          applicantAccountId={request.applicantAccountId}
          draftId={request.draftId}
          agency={request.agency}
          revision={request.revision}
          currentStatus={request.status}
          currentNotePreset={request.landlordNotePreset}
          submitAction={respondToLandlordVerificationRequest}
        />
      </section>

      <section className="card stack">
        <h2>Related pages</h2>
        <div className="actions">
          <Link className="button secondary" href="/workspace/landlord">
            Back to protected landlord workspace
          </Link>
          <form action={signOutAccount}>
            <input type="hidden" name="sessionId" value={session.sessionId} />
            <input type="hidden" name="returnTo" value="/workspace/landlord/requests" />
            <button className="button secondary" type="submit">
              Sign out
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
