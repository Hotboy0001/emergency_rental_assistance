import Link from "next/link";
import { cookies } from "next/headers";
import { resetDraft, saveDraft, startDraft, submitDraft } from "./actions";
import {
  agencies,
  applicantPresets,
  draftCompletion,
  incomeBands,
  isAgency,
  landlordPresets,
} from "./config";
import { draftCookie, draftLocale, draftMessages, draftPath } from "./messages";
import { draftStore } from "./store";

type StatusKey = "saved" | "submitted" | "incomplete" | "invalid" | "conflict" | "expired";

const statusMessages = new Set<StatusKey>([
  "saved",
  "submitted",
  "incomplete",
  "invalid",
  "conflict",
  "expired",
]);

export async function DraftWorkspace({
  lang,
  result,
  agency,
}: {
  lang: unknown;
  result: unknown;
  agency?: unknown;
}) {
  const locale = draftLocale(lang);
  const copy = draftMessages[locale];
  const token = (await cookies()).get(draftCookie)?.value;
  const store = token ? draftStore() : undefined;
  const actor = token ? await store?.session(token) : undefined;
  const draft = token && actor ? await store?.read(token) : undefined;
  const policy = actor && agencies[actor.tenant];
  const completion = draftCompletion(draft);
  const preselectedAgency = isAgency(agency) ? agency : "harbor";

  const statusKey = typeof result === "string" && statusMessages.has(result as StatusKey)
    ? (result as StatusKey)
    : undefined;
  const statusText =
    statusKey === "saved" && draft
      ? copy.saved
      : statusKey === "submitted" && draft?.status === "submitted"
        ? copy.submitted
        : statusKey && statusKey !== "saved" && statusKey !== "submitted"
          ? copy[statusKey]
          : undefined;

  const isSuccessStatus = statusKey === "saved" || statusKey === "submitted";

  return (
    <section className="card stack" lang={locale}>
      <div className="split">
        <h2>{copy.title}</h2>
        <Link
          lang={locale === "es-US" ? "en-US" : "es-US"}
          href={draftPath + "?lang=" + (locale === "es-US" ? "en-US" : "es-US")}
        >
          {copy.language}
        </Link>
      </div>
      <p>{copy.intro}</p>

      {statusText && (
        <p
          className={isSuccessStatus ? "status-banner" : "alert-banner"}
          role={isSuccessStatus ? "status" : "alert"}
        >
          {statusText}
        </p>
      )}

      {!policy ? (
        <form className="stack" action={startDraft}>
          <input type="hidden" name="lang" value={locale} />
          <div className="draft-field">
            <label htmlFor="draft-agency">{copy.agency}</label>
            <select id="draft-agency" name="agency" defaultValue={preselectedAgency}>
              {Object.entries(agencies).map(([id, item]) => (
                <option key={id} value={id}>
                  {item.name}
                </option>
              ))}
            </select>
          </div>
          <button type="submit" className="button">
            {copy.start}
          </button>
        </form>
      ) : draft?.status === "submitted" ? (
        <div className="stack">
          <div className="notice-banner" role="status">
            <strong>{copy.confirmationHeading}</strong>
            <p>{copy.confirmationNote}</p>
          </div>
          <dl className="meta-list">
            <div>
              <dt>{copy.confirmationCode}</dt>
              <dd>
                <code>{draft.confirmationCode}</code>
              </dd>
            </div>
            <div>
              <dt>{copy.agency}</dt>
              <dd>{policy.name}</dd>
            </div>
            <div>
              <dt>{copy.reference}</dt>
              <dd>
                <code>{draft.id}</code>
              </dd>
            </div>
            {draft.submittedAt && (
              <div>
                <dt>{copy.submittedAt}</dt>
                <dd>{new Date(draft.submittedAt).toLocaleString(locale)}</dd>
              </div>
            )}
            <div>
              <dt>{copy.months}</dt>
              <dd>{draft.months}</dd>
            </div>
            <div>
              <dt>{copy.rentArrears}</dt>
              <dd>${draft.rentArrears?.toLocaleString("en-US")}</dd>
            </div>
            <div>
              <dt>{copy.reason}</dt>
              <dd>{draft.reason === "lost-income" ? copy["lost-income"] : copy["unexpected-expense"]}</dd>
            </div>
          </dl>
          <form action={resetDraft}>
            <input type="hidden" name="lang" value={locale} />
            <input type="hidden" name="sessionOwner" value={actor.owner} />
            <button type="submit" className="button">
              {copy.newDraftAfterSubmit}
            </button>
          </form>
        </div>
      ) : (
        <div className="stack">
          <div className="progress-panel">
            <div className="split">
              <strong>{copy.progressLabel}</strong>
              <strong aria-live="polite">{completion.percent}%</strong>
            </div>
            <progress value={completion.percent} max={100} aria-label={copy.progressLabel} />
            <ul className="rows">
              {completion.steps.map((step) => (
                <li key={step.id}>
                  <span>{copy[`step-${step.id}`]}</span>
                  <span className={`badge ${step.done ? "status-open" : ""}`}>
                    {step.done ? copy.stepDone : copy.stepPending}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="split">
            <p>
              <strong>{copy.agency}</strong> {policy.name}
            </p>
            <form action={resetDraft}>
              <input type="hidden" name="lang" value={locale} />
              <input type="hidden" name="sessionOwner" value={actor.owner} />
              <button type="submit" className="button secondary compact">
                {copy.reset}
              </button>
            </form>
          </div>

          {draft && (
            <p>
              <strong>{copy.reference}</strong> <code>{draft.id}</code> ·{" "}
              <small>v{draft.revision}</small>
            </p>
          )}

          <form
            key={`${actor.owner}-${draft?.id ?? "new"}-${draft?.revision ?? 0}-${draft?.status ?? "draft"}`}
            className="stack"
            action={saveDraft}
          >
            <input type="hidden" name="lang" value={locale} />
            <input type="hidden" name="sessionOwner" value={actor.owner} />
            <input type="hidden" name="draftId" value={draft?.id ?? ""} />
            <input type="hidden" name="revision" value={draft?.revision ?? 0} />

            <div className="filter-grid">
              <div className="draft-field">
                <label htmlFor="draft-months">{copy.months}</label>
                <select id="draft-months" name="months" defaultValue={draft?.months ?? ""}>
                  <option value="">{copy.unset}</option>
                  {Array.from({ length: policy.maxMonths }, (_, index) => (
                    <option key={index} value={index + 1}>
                      {index + 1}
                    </option>
                  ))}
                </select>
              </div>

              <div className="draft-field">
                <label htmlFor="draft-reason">{copy.reason}</label>
                <select id="draft-reason" name="reason" defaultValue={draft?.reason ?? ""}>
                  <option value="">{copy.unset}</option>
                  {policy.reasons.map((reason) => (
                    <option key={reason} value={reason}>
                      {copy[reason]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="draft-field">
                <label htmlFor="draft-household-size">{copy.householdSize}</label>
                <select
                  id="draft-household-size"
                  name="householdSize"
                  defaultValue={draft?.householdSize ?? ""}
                >
                  <option value="">{copy.unset}</option>
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
              </div>

              <div className="draft-field">
                <label htmlFor="draft-income-band">{copy.incomeBand}</label>
                <select
                  id="draft-income-band"
                  name="incomeBand"
                  defaultValue={draft?.incomeBand ?? ""}
                >
                  <option value="">{copy.unset}</option>
                  {incomeBands.map((band) => (
                    <option key={band} value={band}>
                      {copy[band]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="draft-field">
                <label htmlFor="draft-arrears">{copy.rentArrears}</label>
                <input
                  id="draft-arrears"
                  name="rentArrears"
                  type="number"
                  min={0}
                  max={25000}
                  step={50}
                  defaultValue={draft?.rentArrears ?? ""}
                  placeholder="e.g. 2400"
                />
              </div>

              <div className="draft-field">
                <label htmlFor="draft-applicant-preset">{copy.applicantPreset}</label>
                <select
                  id="draft-applicant-preset"
                  name="applicantPreset"
                  defaultValue={draft?.applicantPreset ?? ""}
                >
                  <option value="">{copy.unset}</option>
                  {applicantPresets.map((preset) => (
                    <option key={preset} value={preset}>
                      {copy[preset]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="draft-field">
                <label htmlFor="draft-landlord-preset">{copy.landlordPreset}</label>
                <select
                  id="draft-landlord-preset"
                  name="landlordPreset"
                  defaultValue={draft?.landlordPreset ?? ""}
                >
                  <option value="">{copy.unset}</option>
                  {landlordPresets.map((preset) => (
                    <option key={preset} value={preset}>
                      {copy[preset]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="review-box stack">
              <h3>{copy.reviewHeading}</h3>
              <label className="checkbox-field" htmlFor="draft-declaration">
                <input
                  id="draft-declaration"
                  name="declaration"
                  type="checkbox"
                  defaultChecked={draft?.declaration ?? false}
                />
                <span>{copy.declaration}</span>
              </label>
            </div>

            <div className="actions">
              <button type="submit" className="button secondary">
                {copy.save}
              </button>
              <button type="submit" formAction={submitDraft} className="button">
                {copy.submit}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
