import { ArrowRight } from "lucide-react";
import { housingResources } from "@/lib/housing-resources";

export function ResourceSearch({ state = "", compact = false }: { state?: string; compact?: boolean }) {
  const id = compact ? "directory-state" : "home-state";
  return (
    <form method="get" action="/find-assistance" className={`resource-search${compact ? "" : " resource-search-home"}`}>
      {compact && <label htmlFor={id}>Choose your state</label>}
      <div>
        {!compact && <label htmlFor={id}>Choose your state</label>}
        <select id={id} name="state" defaultValue={state}>
          <option value="">{compact ? "All listed states" : "All states"}</option>
          {housingResources.map(({ code, state }) => <option key={code} value={code}>{state}</option>)}
        </select>
        <button className="button" type="submit">
          {compact ? "Filter resources" : "Find rental help"} <ArrowRight size={18} aria-hidden />
        </button>
      </div>
    </form>
  );
}
