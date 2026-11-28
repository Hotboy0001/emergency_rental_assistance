import Link from "next/link";
import { cookies } from "next/headers";
import { saveDraft, startDraft } from "./actions";
import { agencies } from "./config";
import { draftCookie, draftLocale, draftMessages, draftPath } from "./messages";
import { draftStore } from "./store";

export async function DraftWorkspace({ lang, result }: { lang: unknown; result: unknown }) {
  const locale = draftLocale(lang);
  const copy = draftMessages[locale];
  const token = (await cookies()).get(draftCookie)?.value;
  const store = token ? draftStore() : undefined;
  const actor = token ? store?.session(token) : undefined;
  const draft = token && actor ? store?.read(token) : undefined;
  const policy = actor && agencies[actor.tenant];
  const status = result === "saved" && draft ? copy.saved
    : result === "invalid" || result === "conflict" || result === "expired" ? copy[result] : undefined;

  return <section className="card stack" lang={locale}>
    <div className="split"><h2>{copy.title}</h2>
      <Link lang={locale === "es-US" ? "en-US" : "es-US"} href={draftPath + "?lang=" + (locale === "es-US" ? "en-US" : "es-US")}>{copy.language}</Link>
    </div>
    <p>{copy.intro}</p>
    {status && <p role={result === "saved" ? "status" : "alert"}>{status}</p>}
    {!policy ? <form className="stack" action={startDraft}>
      <input type="hidden" name="lang" value={locale}/>
      <div className="draft-field"><label htmlFor="draft-agency">{copy.agency}</label>
        <select id="draft-agency" name="agency">{Object.entries(agencies).map(([id, agency]) => <option key={id} value={id}>{agency.name}</option>)}</select>
      </div>
      <button type="submit" className="button">{copy.start}</button>
    </form> : <form className="stack" action={saveDraft}>
      <p><strong>{copy.agency}</strong> {policy.name}</p>
      {draft && <p><strong>{copy.reference}</strong> <code>{draft.id}</code></p>}
      <input type="hidden" name="lang" value={locale}/>
      <input type="hidden" name="revision" value={draft?.revision ?? 0}/>
      <div className="draft-field"><label htmlFor="draft-months">{copy.months}</label>
        <select id="draft-months" name="months" defaultValue={draft?.months ?? ""}>
          <option value="">{copy.unset}</option>
          {Array.from({length: policy.maxMonths}, (_, index) => <option key={index} value={index + 1}>{index + 1}</option>)}
        </select>
      </div>
      <div className="draft-field"><label htmlFor="draft-reason">{copy.reason}</label>
        <select id="draft-reason" name="reason" defaultValue={draft?.reason ?? ""}>
          <option value="">{copy.unset}</option>
          {policy.reasons.map(reason => <option key={reason} value={reason}>{copy[reason]}</option>)}
        </select>
      </div>
      <button type="submit" className="button">{copy.save}</button>
    </form>}
  </section>;
}
