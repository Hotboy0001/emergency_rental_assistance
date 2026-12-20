"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isAgency, isUuid, parseExtendedDraft, type Agency } from "./config";
import { draftCookie, draftLocale, draftPath } from "./messages";
import { draftStore, sessionLifetime } from "./store";

function resultLocation(form: FormData, status?: string) {
  const query = new URLSearchParams({ lang: draftLocale(form.get("lang")) });
  if (status) query.set("result", status);
  return draftPath + "?" + query.toString();
}

function readDraftFormFields(agency: Agency, form: FormData) {
  return parseExtendedDraft(agency, {
    months: form.get("months") ?? "",
    reason: form.get("reason") ?? "",
    householdSize: form.get("householdSize") ?? "",
    incomeBand: form.get("incomeBand") ?? "",
    rentArrears: form.get("rentArrears") ?? "",
    applicantPreset: form.get("applicantPreset") ?? "",
    landlordPreset: form.get("landlordPreset") ?? "",
    declaration: form.get("declaration") ?? "",
  });
}

function readDraftBinding(form: FormData) {
  const sessionOwner = form.get("sessionOwner");
  const draftId = form.get("draftId");
  const revision = form.get("revision");
  if (
    !isUuid(sessionOwner) ||
    typeof draftId !== "string" ||
    (draftId !== "" && !isUuid(draftId)) ||
    typeof revision !== "string" ||
    !/^\d{1,15}$/.test(revision)
  ) {
    return null;
  }
  return { sessionOwner, draftId, revision: Number(revision) };
}

export async function startDraft(form: FormData) {
  const agency = form.get("agency");
  if (!isAgency(agency)) redirect(resultLocation(form, "invalid"));
  const jar = await cookies();
  const store = draftStore();
  const previous = jar.get(draftCookie)?.value;
  if (!previous || !await store.session(previous)) {
    jar.set(draftCookie, await store.start(agency), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: sessionLifetime,
    });
  }
  redirect(resultLocation(form));
}

export async function saveDraft(form: FormData) {
  const token = (await cookies()).get(draftCookie)?.value ?? "";
  const store = draftStore();
  const actor = await store.session(token);
  if (!actor) redirect(resultLocation(form, "expired"));

  const binding = readDraftBinding(form);
  if (!binding) redirect(resultLocation(form, "invalid"));
  if (binding.sessionOwner !== actor.owner) redirect(resultLocation(form, "conflict"));

  const draft = readDraftFormFields(actor.tenant, form);
  if (!draft) redirect(resultLocation(form, "invalid"));

  const result = await store.save(token, binding.revision, draft, {
    owner: binding.sessionOwner,
    draftId: binding.draftId,
  });
  redirect(resultLocation(form, result === "session" ? "expired" : result));
}

export async function submitDraft(form: FormData) {
  const token = (await cookies()).get(draftCookie)?.value ?? "";
  const store = draftStore();
  const actor = await store.session(token);
  if (!actor) redirect(resultLocation(form, "expired"));

  const binding = readDraftBinding(form);
  if (!binding) redirect(resultLocation(form, "invalid"));
  if (binding.sessionOwner !== actor.owner) redirect(resultLocation(form, "conflict"));

  const draft = readDraftFormFields(actor.tenant, form);
  if (!draft) redirect(resultLocation(form, "invalid"));

  const result = await store.submit(token, binding.revision, draft, {
    owner: binding.sessionOwner,
    draftId: binding.draftId,
  });
  redirect(resultLocation(form, result === "session" ? "expired" : result));
}

export async function resetDraft(form: FormData) {
  const jar = await cookies();
  const token = jar.get(draftCookie)?.value ?? "";
  const result = await draftStore().clearBound(token, form.get("sessionOwner"));
  if (result === "session") redirect(resultLocation(form, "expired"));
  if (result === "invalid") redirect(resultLocation(form, "invalid"));
  if (result === "conflict") redirect(resultLocation(form, "conflict"));
  jar.delete(draftCookie);
  redirect(resultLocation(form));
}
