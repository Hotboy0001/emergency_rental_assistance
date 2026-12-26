import { ArrowRight } from "lucide-react";
import { housingResources } from "@/lib/housing-resources";
import { HomeStateSelect } from "./home-state-select";

export function ResourceSearch({ state = "", compact = false }: { state?: string; compact?: boolean }) {
  const id = compact ? "directory-state" : "home-state";
  return (
    <form method="get" action={compact ? "/find-assistance" : "/pilot/sign-up"} className={`resource-search${compact ? "" : " resource-search-home"}`}>
      {compact && <label htmlFor={id}>Choose your state</label>}
      <div>
        {!compact && <label htmlFor={id}>Choose your state</label>}
        {compact ? <select id={id} name="state" defaultValue={state}>
          <option value="">{compact ? "All listed states" : "All states"}</option>
          {housingResources.map(({ code, state }) => <option key={code} value={code}>{state}</option>)}
        </select> : <HomeStateSelect states={housingResources.map(({ code, state }) => ({ code, state }))} />}
        {!compact && <input type="hidden" name="topic" value="rent" />}
        <button className="button" type="submit">
          {compact ? "Filter resources" : "Continue to sign up"} <ArrowRight size={18} aria-hidden />
        </button>
      </div>
      {!compact && <p className="field-hint" id="home-state-hint">Selecting a state opens sign up. You can also sign in there.</p>}
    </form>
  );
}
