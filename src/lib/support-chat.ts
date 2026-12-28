export type TawkSettings = { propertyId: string; widgetId: string };

/** Only public embed identifiers are accepted. Never pass an API key here. */
export function parseTawkSettings(propertyId?: string, widgetId?: string): TawkSettings | null {
  const property = propertyId?.trim();
  const widget = widgetId?.trim();
  if (!property || !widget || !/^[a-f\d]{24}$/i.test(property) ||
      !/^[a-z\d]{6,40}$/i.test(widget)) return null;
  return { propertyId: property, widgetId: widget };
}

export function getTawkSettings() {
  return parseTawkSettings(process.env.HB_TAWK_PROPERTY_ID, process.env.HB_TAWK_WIDGET_ID);
}

export function getSupportChatUrl() {
  const settings = getTawkSettings();
  return settings ? `https://tawk.to/chat/${settings.propertyId}/${settings.widgetId}` : null;
}

export const supportPhone = "+1-916-388-4931";
export const supportPhoneHref = "tel:+19163884931";

/** Keep the hosted chat away from account, pilot, and application workflows. */
export function isPublicChatPath(path: string) {
  return new Set(["/", "/find-assistance", "/how-it-works", "/about", "/faq",
    "/contact", "/privacy", "/terms", "/accessibility"]).has(path);
}
