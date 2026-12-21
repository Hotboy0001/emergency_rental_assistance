"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { forbidden, redirect } from "next/navigation";
import { getSupportedDraftProgramId } from "@/lib/programs";
import {
  accountCookie,
  accountSessionLifetime,
  isAccountPreset,
  isAuthProvider,
  type AccountRole,
} from "./config";
import { readProofbenchStatus } from "./proofbench";
import { accountStore } from "./store";

type SafeAccountPath =
  | "/account"
  | "/verify-phone"
  | "/verify-email"
  | "/sessions"
  | "/sign-in"
  | "/register"
  | "/workspace/applicant"
  | "/workspace/applicant/profile"
  | "/workspace/applicant/identity"
  | "/workspace/applicant/draft"
  | "/workspace/applicant/draft/review"
  | "/workspace/applicant/draft/receipt"
  | "/workspace/landlord"
  | "/workspace/landlord/requests";

function allowlistedNextPath(value: unknown, fallback: SafeAccountPath): SafeAccountPath {
  if (
    value === "/account" ||
    value === "/verify-phone" ||
    value === "/verify-email" ||
    value === "/sessions" ||
    value === "/sign-in" ||
    value === "/register" ||
    value === "/workspace/applicant" ||
    value === "/workspace/applicant/profile" ||
    value === "/workspace/applicant/identity" ||
    value === "/workspace/applicant/draft" ||
    value === "/workspace/applicant/draft/review" ||
    value === "/workspace/applicant/draft/receipt" ||
    value === "/workspace/landlord" ||
    value === "/workspace/landlord/requests"
  ) {
    return value;
  }
  return fallback;
}

export async function enrollSandboxAccount(formData: FormData) {
  const mode = formData.get("mode") === "register" ? "register" : "sign-in";
  const requestedProgram = getSupportedDraftProgramId(formData.get("program"));
  const programQuery = requestedProgram ? `&program=${requestedProgram}` : "";
  const jar = await cookies();
  const existingToken = jar.get(accountCookie)?.value;

  // Prevent a new enrolment from silently replacing an active account session.
  if (existingToken && await accountStore().resolveSession(existingToken)) {
    redirect(`/${mode}?reason=active-session${programQuery}`);
  }

  const preset = formData.get("preset");
  const provider = formData.get("provider");
  if (!isAccountPreset(preset) || !isAuthProvider(provider)) {
    redirect(`/${mode}?reason=invalid${programQuery}`);
  }

  const enrolled = await accountStore().enroll(preset, provider);
  // Set only the account-session cookie; never read or modify hb_draft_session.
  jar.set(accountCookie, enrolled.token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: accountSessionLifetime,
  });

  if (mode === "register") {
    redirect(`/verify-email?notice=enrolled${programQuery}`);
  }
  redirect(`/account?notice=signed-in${programQuery}`);
}

export type ReturnKeyIssueState =
  | { status: "idle" }
  | { status: "issued"; returnKey: string; expiresAt: number }
  | { status: "stale" };

export async function issueSandboxReturnKey(
  _prevState: ReturnKeyIssueState,
  formData: FormData
): Promise<ReturnKeyIssueState> {
  const jar = await cookies();
  const token = jar.get(accountCookie)?.value ?? "";
  const expectedSessionId = formData.get("sessionId");

  const outcome = await accountStore().issueReturnKey(token, expectedSessionId);
  if (!outcome.ok) {
    if (outcome.reason === "session") {
      jar.delete(accountCookie);
      redirect("/sign-in?reason=signin-required");
    }
    return { status: "stale" };
  }

  revalidatePath("/account");
  return {
    status: "issued",
    returnKey: outcome.returnKey,
    expiresAt: outcome.expiresAt,
  };
}

export type ReturnKeySignInState =
  | { status: "idle" }
  | { status: "error"; message: string };

export async function returnWithSandboxKey(
  _prevState: ReturnKeySignInState,
  formData: FormData
): Promise<ReturnKeySignInState> {
  const requestedProgram = getSupportedDraftProgramId(formData.get("program"));
  const programQuery = requestedProgram ? `&program=${requestedProgram}` : "";
  const jar = await cookies();
  const existingToken = jar.get(accountCookie)?.value;

  // Never replace an active session or consume a return key when already signed in.
  if (existingToken && await accountStore().resolveSession(existingToken)) {
    redirect(`/sign-in?reason=active-session${programQuery}`);
  }

  const outcome = await accountStore().consumeReturnKey(formData.get("returnKey"));
  if (!outcome.ok) {
    return {
      status: "error",
      message: "Invalid or already-used sandbox return key.",
    };
  }

  jar.set(accountCookie, outcome.token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: accountSessionLifetime,
  });

  redirect(`/account?notice=returned${programQuery}`);
}

export async function confirmSampleEmail(formData: FormData) {
  const jar = await cookies();
  const token = jar.get(accountCookie)?.value ?? "";
  const expectedSessionId = formData.get("sessionId");
  const target = allowlistedNextPath(formData.get("next"), "/verify-phone");
  const returnPath = allowlistedNextPath(formData.get("returnTo"), "/verify-email");
  const requestedProgram = getSupportedDraftProgramId(formData.get("program"));
  const programQuery = requestedProgram ? `&program=${requestedProgram}` : "";

  const outcome = await accountStore().confirmEmail(token, expectedSessionId);
  if (!outcome.ok) {
    if (outcome.reason === "session") {
      jar.delete(accountCookie);
      redirect("/sign-in?reason=signin-required");
    }
    // Stale or invalid session binding: preserve current session, account state, and cookie.
    redirect(`${returnPath}?notice=stale-session${programQuery}`);
  }

  const notice = outcome.alreadyVerified ? "email-already-verified" : "email-verified";
  redirect(`${target}?notice=${notice}${programQuery}`);
}

export async function confirmSamplePhone(formData: FormData) {
  const jar = await cookies();
  const token = jar.get(accountCookie)?.value ?? "";
  const expectedSessionId = formData.get("sessionId");
  const target = allowlistedNextPath(formData.get("next"), "/account");
  const returnPath = allowlistedNextPath(formData.get("returnTo"), "/verify-phone");
  const requestedProgram = getSupportedDraftProgramId(formData.get("program"));
  const programQuery = requestedProgram ? `&program=${requestedProgram}` : "";

  const outcome = await accountStore().confirmPhone(token, expectedSessionId);
  if (!outcome.ok) {
    if (outcome.reason === "session") {
      jar.delete(accountCookie);
      redirect("/sign-in?reason=signin-required");
    }
    // Stale or invalid session binding: preserve current session, account state, and cookie.
    redirect(`${returnPath}?notice=stale-session${programQuery}`);
  }

  const notice = outcome.alreadyVerified ? "phone-already-verified" : "phone-verified";
  redirect(`${target}?notice=${notice}${programQuery}`);
}

export async function revokeAccountSession(formData: FormData) {
  const jar = await cookies();
  const token = jar.get(accountCookie)?.value ?? "";
  const targetSessionId = formData.get("sessionId");
  const renderingSessionId = formData.get("renderingSessionId");
  const target = allowlistedNextPath(formData.get("next"), "/sessions");

  const outcome = await accountStore().revokeSession(token, targetSessionId, renderingSessionId);

  if (outcome === "session") {
    jar.delete(accountCookie);
    redirect("/sign-in?reason=signin-required");
  }
  if (outcome === "conflict") {
    // Stale form: do not revoke the active session or clear its cookie.
    redirect(`${target}?notice=stale-session`);
  }
  if (outcome === "invalid" || outcome === "not-found") {
    redirect(`${target}?notice=invalid-session`);
  }
  if (outcome === "revoked-current") {
    jar.delete(accountCookie);
    redirect("/sign-in?reason=signed-out");
  }

  redirect(`${target}?notice=session-revoked`);
}

export async function signOutAccount(formData: FormData) {
  const jar = await cookies();
  const token = jar.get(accountCookie)?.value ?? "";
  const expectedSessionId = formData.get("sessionId");
  const returnPath = allowlistedNextPath(formData.get("returnTo"), "/account");

  const outcome = await accountStore().signOut(token, expectedSessionId);
  if (outcome === "session") {
    jar.delete(accountCookie);
    redirect("/sign-in?reason=signin-required");
  }
  if (outcome === "conflict" || outcome === "invalid") {
    // Stale or malformed binding: preserve active session and cookie.
    redirect(`${returnPath}?notice=stale-session`);
  }

  jar.delete(accountCookie);
  redirect("/sign-in?reason=signed-out");
}

async function toggleWorkspaceTourForRole(expectedRole: AccountRole, formData: FormData) {
  const jar = await cookies();
  const token = jar.get(accountCookie)?.value ?? "";
  const expectedSessionId = formData.get("sessionId");
  const rawCompleted = formData.get("completed");
  const targetComplete =
    rawCompleted === "true" ? true : rawCompleted === "false" ? false : undefined;
  const workspacePath = `/workspace/${expectedRole}` as const;

  const outcome = await accountStore().setWorkspaceTour(
    token,
    expectedRole,
    expectedSessionId,
    targetComplete
  );
  if (!outcome.ok) {
    if (outcome.reason === "session") {
      jar.delete(accountCookie);
      redirect("/sign-in?reason=signin-required");
    }
    if (outcome.reason === "role") {
      forbidden();
    }
    // Stale or malformed session binding: leave workspace state, session, and cookie unchanged.
    redirect(`${workspacePath}?notice=stale-session`);
  }

  revalidatePath(workspacePath);
  const notice = outcome.state.tourComplete ? "tour-completed" : "tour-reset";
  redirect(`${workspacePath}?notice=${notice}`);
}

export async function toggleApplicantWorkspaceTour(formData: FormData) {
  await toggleWorkspaceTourForRole("applicant", formData);
}

export async function toggleLandlordWorkspaceTour(formData: FormData) {
  await toggleWorkspaceTourForRole("landlord", formData);
}

export async function saveApplicantProfile(formData: FormData) {
  const jar = await cookies();
  const token = jar.get(accountCookie)?.value ?? "";
  const expectedSessionId = formData.get("sessionId");
  const profilePath = "/workspace/applicant/profile";

  const outcome = await accountStore().saveApplicantProfile(token, expectedSessionId, {
    expectedRevision: formData.get("revision"),
    firstName: formData.get("firstName"),
    lastName: formData.get("lastName"),
    dateOfBirth: formData.get("dateOfBirth"),
    phoneNumber: formData.get("phoneNumber"),
    residentialState: formData.get("residentialState"),
    residentialAddress: formData.get("residentialAddress"),
    personalPreset: formData.get("personalPreset"),
    locationPreset: formData.get("locationPreset"),
    setupPreset: formData.get("setupPreset"),
  });

  if (!outcome.ok) {
    if (outcome.reason === "session") {
      jar.delete(accountCookie);
      redirect("/sign-in?reason=signin-required");
    }
    if (outcome.reason === "role") {
      forbidden();
    }
    if (outcome.reason === "revision-conflict") {
      redirect(`${profilePath}?notice=conflict`);
    }
    if (outcome.reason === "invalid-input") {
      redirect(`${profilePath}?notice=invalid`);
    }
    // Stale or malformed session binding: leave saved profile, active session, and cookie unchanged.
    redirect(`${profilePath}?notice=stale-session`);
  }

  revalidatePath(profilePath);
  revalidatePath("/workspace/applicant");
  redirect(`${profilePath}?notice=saved`);
}

export async function saveApplicantIdentityVerification(formData: FormData) {
  const jar = await cookies();
  const token = jar.get(accountCookie)?.value ?? "";
  const expectedSessionId = formData.get("sessionId");
  const identityPath = "/workspace/applicant/identity";

  const outcome = await accountStore().saveApplicantIdentityVerification(token, expectedSessionId, {
    expectedRevision: formData.get("revision"),
    documentStatus: formData.get("documentStatus"),
    ownershipStatus: formData.get("ownershipStatus"),
  });

  if (!outcome.ok) {
    if (outcome.reason === "session") {
      jar.delete(accountCookie);
      redirect("/sign-in?reason=signin-required");
    }
    if (outcome.reason === "role") {
      forbidden();
    }
    if (outcome.reason === "revision-conflict") {
      redirect(`${identityPath}?notice=conflict`);
    }
    if (outcome.reason === "invalid-input") {
      redirect(`${identityPath}?notice=invalid`);
    }
    redirect(`${identityPath}?notice=stale-session`);
  }

  revalidatePath(identityPath);
  revalidatePath("/workspace/applicant/profile");
  revalidatePath("/workspace/applicant");
  redirect(`${identityPath}?notice=saved`);
}

function handleApplicantDraftOutcome(
  jar: Awaited<ReturnType<typeof cookies>>,
  outcome: Awaited<ReturnType<ReturnType<typeof accountStore>["startApplicantAccountDraft"]>>,
  successNotice: "started" | "saved" | "reset" | "doc-attached" | "doc-removed"
) {
  const draftPath = "/workspace/applicant/draft";
  if (!outcome.ok) {
    if (outcome.reason === "session") {
      jar.delete(accountCookie);
      redirect("/sign-in?reason=signin-required");
    }
    if (outcome.reason === "role") {
      forbidden();
    }
    if (outcome.reason === "revision-conflict") {
      redirect(`${draftPath}?notice=conflict`);
    }
    if (outcome.reason === "already-submitted") {
      redirect(`${draftPath}/receipt?notice=already-submitted`);
    }
    if (outcome.reason === "invalid-input") {
      redirect(`${draftPath}?notice=invalid`);
    }
    redirect(`${draftPath}?notice=stale-session`);
  }

  revalidatePath(draftPath);
  revalidatePath(`${draftPath}/review`);
  revalidatePath(`${draftPath}/receipt`);
  revalidatePath("/workspace/applicant");
  redirect(`${draftPath}?notice=${successNotice}`);
}

export async function startApplicantAccountDraft(formData: FormData) {
  const jar = await cookies();
  const token = jar.get(accountCookie)?.value ?? "";
  const outcome = await accountStore().startApplicantAccountDraft(
    token,
    formData.get("sessionId"),
    formData.get("agency")
  );
  handleApplicantDraftOutcome(jar, outcome, "started");
}

export async function saveApplicantAccountDraft(formData: FormData) {
  const jar = await cookies();
  const token = jar.get(accountCookie)?.value ?? "";
  const outcome = await accountStore().saveApplicantAccountDraft(token, formData.get("sessionId"), {
    expectedDraftId: formData.get("draftId"),
    expectedAgency: formData.get("agency"),
    expectedRevision: formData.get("revision"),
    months: formData.get("months") ?? "",
    reason: formData.get("reason") ?? "",
    householdSize: formData.get("householdSize") ?? "",
    incomeBand: formData.get("incomeBand") ?? "",
    rentArrears: formData.get("rentArrears") ?? "",
    applicantPreset: formData.get("applicantPreset") ?? "",
    landlordPreset: formData.get("landlordPreset") ?? "",
  });
  handleApplicantDraftOutcome(jar, outcome, "saved");
}

export async function resetApplicantAccountDraft(formData: FormData) {
  const jar = await cookies();
  const token = jar.get(accountCookie)?.value ?? "";
  const outcome = await accountStore().resetApplicantAccountDraft(token, formData.get("sessionId"), {
    expectedDraftId: formData.get("draftId"),
    expectedAgency: formData.get("agency"),
    expectedRevision: formData.get("revision"),
  });
  handleApplicantDraftOutcome(jar, outcome, "reset");
}

async function handleApplicantDraftDocumentAction(
  formData: FormData,
  mode: "attach" | "remove"
) {
  const jar = await cookies();
  const token = jar.get(accountCookie)?.value ?? "";
  const payload = {
    expectedDraftId: formData.get("draftId"),
    expectedAgency: formData.get("agency"),
    expectedRevision: formData.get("revision"),
    documentId: formData.get("documentId"),
  };
  const outcome =
    mode === "attach"
      ? await accountStore().attachApplicantAccountDocument(token, formData.get("sessionId"), payload)
      : await accountStore().removeApplicantAccountDocument(token, formData.get("sessionId"), payload);
  handleApplicantDraftOutcome(jar, outcome, mode === "attach" ? "doc-attached" : "doc-removed");
}

export async function attachApplicantAccountDocument(formData: FormData) {
  await handleApplicantDraftDocumentAction(formData, "attach");
}

export async function removeApplicantAccountDocument(formData: FormData) {
  await handleApplicantDraftDocumentAction(formData, "remove");
}

export async function submitApplicantAccountDraft(formData: FormData) {
  const jar = await cookies();
  const token = jar.get(accountCookie)?.value ?? "";
  const store = accountStore();
  const sessionId = formData.get("sessionId");
  const draftId = formData.get("draftId");
  const current = await store.getApplicantAccountDraft(token);
  let proofbenchApprovedAccountId: string | undefined;
  if (current.ok && current.session.sessionId === sessionId && current.draft?.status === "draft" &&
      current.draft.id === draftId && current.account.emailVerified &&
      await readProofbenchStatus(current.account.id) === "approved") {
    proofbenchApprovedAccountId = current.account.id;
  }
  const outcome = await store.submitApplicantAccountDraft(token, sessionId, {
    expectedDraftId: draftId,
    expectedAgency: formData.get("agency"),
    expectedRevision: formData.get("revision"),
    declaration: formData.get("declaration"),
    proofbenchApprovedAccountId,
  });

  const draftPath = "/workspace/applicant/draft";
  const reviewPath = `${draftPath}/review`;
  const receiptPath = `${draftPath}/receipt`;

  if (!outcome.ok) {
    if (outcome.reason === "session") {
      jar.delete(accountCookie);
      redirect("/sign-in?reason=signin-required");
    }
    if (outcome.reason === "role") {
      forbidden();
    }
    if (outcome.reason === "revision-conflict") {
      redirect(`${reviewPath}?notice=conflict`);
    }
    if (outcome.reason === "incomplete") {
      redirect(`${reviewPath}?notice=incomplete`);
    }
    if (outcome.reason === "verification-required") {
      redirect(`${reviewPath}?notice=verification-required`);
    }
    if (outcome.reason === "invalid-input") {
      redirect(`${reviewPath}?notice=invalid`);
    }
    redirect(`${reviewPath}?notice=stale-session`);
  }

  revalidatePath(draftPath);
  revalidatePath(reviewPath);
  revalidatePath(receiptPath);
  revalidatePath("/workspace/applicant");
  const notice = outcome.alreadySubmitted ? "already-submitted" : "submitted";
  redirect(`${receiptPath}?id=${outcome.draft.id}&notice=${notice}`);
}

export async function shareSubmittedDraftWithLandlord(formData: FormData) {
  const jar = await cookies();
  const token = jar.get(accountCookie)?.value ?? "";
  const draftId = formData.get("draftId");
  const outcome = await accountStore().shareDraftWithLandlord(token, formData.get("sessionId"), {
    expectedDraftId: draftId,
    expectedAgency: formData.get("agency"),
    expectedPreviousRequestId: formData.get("expectedPreviousRequestId"),
    expectedPreviousRevision: formData.get("expectedPreviousRevision"),
    landlordAccountId: formData.get("landlordAccountId"),
  });

  const receiptPath = "/workspace/applicant/draft/receipt";
  const idQuery = typeof draftId === "string" && draftId ? `id=${encodeURIComponent(draftId)}&` : "";

  if (!outcome.ok) {
    if (outcome.reason === "session") {
      jar.delete(accountCookie);
      redirect("/sign-in?reason=signin-required");
    }
    if (outcome.reason === "role") {
      forbidden();
    }
    if (outcome.reason === "duplicate-request") {
      redirect(`${receiptPath}?${idQuery}notice=already-shared`);
    }
    if (outcome.reason === "invalid-landlord") {
      redirect(`${receiptPath}?${idQuery}notice=invalid-landlord`);
    }
    if (outcome.reason === "not-submitted") {
      redirect("/workspace/applicant/draft");
    }
    if (outcome.reason === "revision-conflict") {
      redirect(`${receiptPath}?${idQuery}notice=share-conflict`);
    }
    redirect(`${receiptPath}?${idQuery}notice=stale-session`);
  }

  revalidatePath(receiptPath);
  revalidatePath("/workspace/applicant");
  revalidatePath("/workspace/landlord");
  revalidatePath("/workspace/landlord/requests");
  const notice = outcome.isResend ? "resent" : "shared";
  redirect(`${receiptPath}?id=${outcome.request.draftId}&notice=${notice}`);
}

export async function withdrawPendingLandlordRequest(formData: FormData) {
  const jar = await cookies();
  const token = jar.get(accountCookie)?.value ?? "";
  const requestId = formData.get("requestId");
  const draftId = formData.get("draftId");
  const outcome = await accountStore().withdrawApplicantLandlordRequest(token, formData.get("sessionId"), {
    expectedRequestId: requestId,
    expectedDraftId: draftId,
    expectedAgency: formData.get("agency"),
    expectedRevision: formData.get("revision"),
  });

  const receiptPath = "/workspace/applicant/draft/receipt";
  const idQuery = typeof draftId === "string" && draftId ? `id=${encodeURIComponent(draftId)}&` : "";

  if (!outcome.ok) {
    if (outcome.reason === "session") {
      jar.delete(accountCookie);
      redirect("/sign-in?reason=signin-required");
    }
    if (outcome.reason === "role" || outcome.reason === "forbidden") {
      forbidden();
    }
    if (outcome.reason === "revision-conflict" || outcome.reason === "not-pending") {
      redirect(`${receiptPath}?${idQuery}notice=withdraw-conflict`);
    }
    redirect(`${receiptPath}?${idQuery}notice=stale-session`);
  }

  revalidatePath(receiptPath);
  revalidatePath("/workspace/applicant");
  revalidatePath("/workspace/landlord");
  revalidatePath("/workspace/landlord/requests");
  if (typeof requestId === "string" && /^[0-9a-f-]{36}$/i.test(requestId)) {
    revalidatePath(`/workspace/landlord/requests/${requestId}`);
  }
  redirect(`${receiptPath}?id=${outcome.request.draftId}&notice=withdrawn`);
}

export async function respondToLandlordVerificationRequest(formData: FormData) {
  const jar = await cookies();
  const token = jar.get(accountCookie)?.value ?? "";
  const requestId = formData.get("requestId");
  const outcome = await accountStore().respondToLandlordRequest(token, formData.get("sessionId"), {
    expectedRequestId: requestId,
    expectedApplicantId: formData.get("applicantAccountId"),
    expectedDraftId: formData.get("draftId"),
    expectedAgency: formData.get("agency"),
    expectedRevision: formData.get("revision"),
    decision: formData.get("decision"),
    notePreset: formData.get("notePreset"),
  });

  const listPath = "/workspace/landlord/requests";
  const detailPath =
    typeof requestId === "string" && /^[0-9a-f-]{36}$/i.test(requestId)
      ? `${listPath}/${requestId}`
      : listPath;

  if (!outcome.ok) {
    if (outcome.reason === "session") {
      jar.delete(accountCookie);
      redirect("/sign-in?reason=signin-required");
    }
    if (outcome.reason === "role" || outcome.reason === "forbidden") {
      forbidden();
    }
    if (outcome.reason === "revision-conflict") {
      redirect(`${detailPath}?notice=conflict`);
    }
    if (outcome.reason === "invalid-input") {
      redirect(`${detailPath}?notice=invalid`);
    }
    redirect(`${detailPath}?notice=stale-session`);
  }

  revalidatePath(listPath);
  revalidatePath(detailPath);
  revalidatePath("/workspace/landlord");
  revalidatePath("/workspace/applicant");
  revalidatePath("/workspace/applicant/draft/receipt");
  redirect(`${detailPath}?notice=${outcome.request.status}`);
}
