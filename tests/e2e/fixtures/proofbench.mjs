import { createHmac, randomUUID } from "node:crypto";
import { createServer } from "node:http";

const checks = new Map();
const statuses = new Set(["approved", "reviewed", "needs_review", "retry_required", "expired"]);

createServer((request, response) => {
  const url = new URL(request.url, "http://127.0.0.1");
  response.setHeader("Content-Type", "application/json");
  if (url.pathname === "/health") return response.end("{}");
  const resultRoute = url.pathname.match(/^\/v1\/checks\/by-reference\/(housingbridge-(acct-[0-9a-f-]+))\/result$/);
  if (resultRoute && request.method === "GET" && request.headers.authorization === "Bearer synthetic-playwright-proofbench") {
    const check = checks.get(resultRoute[2]);
    if (!check) { response.writeHead(404); return response.end("{}"); }
    const now = Math.floor(Date.now() / 1000);
    const payload = Buffer.from(JSON.stringify({ iss: "proofbench-sandbox", aud: "housingbridge-sandbox",
      reference: resultRoute[1], checkId: check.id, status: check.status, iat: now, exp: now + 300 })).toString("base64url");
    const signature = createHmac("sha256", "synthetic-playwright-result-signing-key-0001").update("pb-result-v1." + payload).digest("base64url");
    return response.end(JSON.stringify({ token: "pb-result-v1." + payload + "." + signature }));
  }
  const route = url.pathname.match(/^\/v1\/checks\/by-reference\/housingbridge-(acct-[0-9a-f-]+)$/);
  if (!route || request.headers.authorization !== "Bearer synthetic-playwright-proofbench") {
    response.writeHead(404);
    return response.end("{}");
  }

  const [, accountId] = route;
  const status = url.searchParams.get("status");
  if (request.method === "POST" && statuses.has(status)) {
    checks.set(accountId, { id: checks.get(accountId)?.id ?? randomUUID(), status });
  }
  const check = checks.get(accountId);
  if (!check) response.writeHead(404);
  response.end(JSON.stringify(check ?? {}));
}).listen(43174, "127.0.0.1");
