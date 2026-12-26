export function getSupportChatUrl() {
  const websiteId = process.env.HB_CRISP_WEBSITE_ID?.trim();
  if (!websiteId || !/^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(websiteId)) return null;
  const url = new URL("https://go.crisp.chat/chat/embed/");
  url.searchParams.set("website_id", websiteId);
  return url.href;
}
