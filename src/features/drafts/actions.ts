"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isAgency, parseDraft } from "./config";
import { draftCookie, draftLocale, draftPath } from "./messages";
import { draftStore, sessionLifetime } from "./store";

function resultLocation(form: FormData, status?: string) {
  const query = new URLSearchParams({ lang: draftLocale(form.get("lang")) });
  if (status) query.set("result", status);
  return draftPath + "?" + query.toString();
}

export async function startDraft(form: FormData) {
  const agency = form.get("agency");
  if (!isAgency(agency)) redirect(resultLocation(form, "invalid"));
  const jar = await cookies();
  const store = draftStore();
  const previous = jar.get(draftCookie)?.value;
  if (!previous || !store.session(previous)) {
    jar.set(draftCookie, store.start(agency), {
      httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production",
      path: "/", maxAge: sessionLifetime,
    });
  }
  redirect(resultLocation(form));
}

export async function saveDraft(form: FormData) {
  const token = (await cookies()).get(draftCookie)?.value ?? "";
  const store = draftStore();
  const actor = store.session(token);
  if (!actor) redirect(resultLocation(form, "expired"));

  const draft = parseDraft(actor.tenant, form.get("months"), form.get("reason"));
  const revision = form.get("revision");
  if (!draft || typeof revision !== "string" || !/^\d{1,15}$/.test(revision)) {
    redirect(resultLocation(form, "invalid"));
  }
  const result = store.save(token, Number(revision), draft);
  redirect(resultLocation(form, result === "session" ? "expired" : result));
}
