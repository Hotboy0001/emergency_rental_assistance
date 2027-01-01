"use server";

import { redirect } from "next/navigation";
import { getPilotActionAuth } from "./server";
import { cookies } from "next/headers";
import { pilotContextUrl, pilotEntryContext } from "./entry-context";

export type PilotFormState = {
  contact?: string;
  pending?: boolean;
  message?: string;
  factorId?: string;
  challengeId?: string;
};

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phonePattern = /^\+[1-9]\d{7,14}$/;
const codePattern = /^\d{6}$/;
const pilotPhoneFactorName = "HousingBridge pilot phone";

export async function signInWithPilotGoogle(signUp = false, state?: string, topic?: string) {
  return signInWithPilotProvider("google", signUp, state, topic);
}

export async function signInWithPilotFacebook(signUp = false, state?: string, topic?: string) {
  return signInWithPilotProvider("facebook", signUp, state, topic);
}

async function signInWithPilotProvider(provider: "google" | "facebook", signUp: boolean, state?: string, topic?: string) {
  const entryPath = signUp === true ? "/pilot/sign-up" : "/pilot";
  const pilot = await getPilotActionAuth();
  if (!pilot) redirect(`${entryPath}?notice=unavailable`);
  if (provider === "facebook" && !pilot.settings.facebookEnabled) redirect(`${entryPath}?notice=unavailable`);
  const context = pilotEntryContext(state, topic);
  (await cookies()).set("hb_pilot_intent", JSON.stringify(context), {
    httpOnly: true, secure: pilot.settings.secure, sameSite: "lax", path: "/pilot", maxAge: 600,
  });

  const { data, error } = await pilot.supabase.auth.signInWithOAuth({
    provider,
    options: { redirectTo: `${pilot.settings.origin}/pilot/callback`, skipBrowserRedirect: true },
  });
  if (error || !data.url) redirect(`${entryPath}?notice=${provider}`);
  redirect(data.url);
}

export async function signInWithPilotEmail(
  previous: PilotFormState,
  form: FormData
): Promise<PilotFormState> {
  return handlePilotEmailCode(false, previous, form);
}

export async function signUpWithPilotEmail(
  previous: PilotFormState,
  form: FormData
): Promise<PilotFormState> {
  return handlePilotEmailCode(true, previous, form);
}

async function handlePilotEmailCode(
  shouldCreateUser: boolean,
  previous: PilotFormState,
  form: FormData
): Promise<PilotFormState> {
  const pilot = await getPilotActionAuth();
  if (!pilot) return { message: "Pilot sign-in is unavailable. Open the configured pilot address." };
  if (!pilot.settings.emailEnabled) return { message: "Email code sign-in is unavailable." };

  const contact = String(form.get("email") ?? "").trim().toLowerCase();
  if (contact.length > 254 || !emailPattern.test(contact)) {
    return { message: "Enter a valid email address." };
  }
  if (form.get("intent") !== "verify") {
    try {
      const { error } = await pilot.supabase.auth.signInWithOtp({ email: contact, options: { shouldCreateUser } });
      return {
        contact,
        pending: !error || previous.pending,
        message: error
          ? "A code could not be sent. Check the address and wait before trying again."
          : "Check your email for the six-digit code.",
      };
    } catch {
      return { contact, pending: previous.pending, message: "Email sign-in is temporarily unavailable. Please try again." };
    }
  }

  const token = String(form.get("code") ?? "").trim();
  if (!codePattern.test(token)) return { contact, pending: true, message: "Enter the six-digit code." };
  let result;
  try {
    result = await pilot.supabase.auth.verifyOtp({ email: contact, token, type: "email" });
  } catch {
    return { contact, pending: true, message: "Code verification is temporarily unavailable. Please try again." };
  }
  const { error, data } = result;
  if (error || !data.session) {
    return { contact, pending: true, message: "That code could not be verified. Try again or request a new code." };
  }
  redirect(pilotContextUrl("/pilot/account", form.get("state"), form.get("topic")));
}

export async function verifyPilotPhone(
  previous: PilotFormState,
  form: FormData
): Promise<PilotFormState> {
  const pilot = await getPilotActionAuth();
  if (!pilot?.settings.phoneEnabled) return { message: "SMS verification is unavailable." };

  const { data: { user }, error: userError } = await pilot.supabase.auth.getUser();
  if (userError || !user) redirect("/pilot");
  if (form.get("userId") !== user.id) return { message: "Your sign-in changed. Reload before continuing." };

  const phoneFactors = user.factors?.filter((factor) => factor.factor_type === "phone") ?? [];
  if (phoneFactors.some((factor) => factor.status === "verified")) redirect("/pilot/account");

  const contact = String(form.get("phone") ?? "").trim();
  if (!phonePattern.test(contact)) return { message: "Enter your phone number with its country code, such as +12025550123." };

  const { mfa } = pilot.supabase.auth;
  const currentFactor = phoneFactors.find((factor) => factor.friendly_name === pilotPhoneFactorName);
  const sameRequest = Boolean(currentFactor && previous.factorId === currentFactor.id && previous.contact === contact);
  if (form.get("intent") === "verify") {
    if (!sameRequest || !currentFactor || !previous.challengeId) {
      return { contact, message: "Request a new code for this phone number." };
    }
    const token = String(form.get("code") ?? "").trim();
    if (!codePattern.test(token)) return { ...previous, message: "Enter the six-digit code." };
    const { error } = await mfa.verify({
      factorId: currentFactor.id,
      challengeId: previous.challengeId,
      code: token,
    });
    if (error) {
      return { ...previous, message: "That code could not be verified. Try again or request a new code." };
    }
    redirect("/pilot/account");
  }

  let factorId = sameRequest ? currentFactor?.id : undefined;
  if (!factorId) {
    if (currentFactor) {
      const { error } = await mfa.unenroll({ factorId: currentFactor.id });
      if (error) return { contact, message: "A new text could not be requested. Try again." };
    }
    const { data, error } = await mfa.enroll({
      factorType: "phone",
      phone: contact,
      friendlyName: pilotPhoneFactorName,
    });
    if (error) return { contact, message: "The phone number could not be registered for verification." };
    factorId = data.id;
  }
  const { data, error } = await mfa.challenge({ factorId });
  if (error) return { contact, factorId, message: "A text could not be sent. Wait before trying again." };
  return {
    contact,
    factorId,
    challengeId: data.id,
    pending: true,
    message: "Enter the six-digit code from the text message.",
  };
}

export async function signOutPilot(form: FormData) {
  const pilot = await getPilotActionAuth();
  if (!pilot) redirect("/pilot");
  const { data: { user }, error: userError } = await pilot.supabase.auth.getUser();
  if (userError || !user || user.id !== form.get("userId")) redirect("/pilot");
  const { error } = await pilot.supabase.auth.signOut({ scope: "local" });
  if (error) redirect("/pilot/account?notice=sign-out");
  redirect("/pilot");
}
