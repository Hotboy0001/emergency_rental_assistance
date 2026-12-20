import { randomUUID } from "node:crypto";
import { createServer } from "node:http";

const checks = new Map();
const statuses = new Set(["approved", "reviewed", "needs_review", "retry_required", "expired"]);

createServer((request, response) => {
  const url = new URL(request.url, "http://127.0.0.1");
  response.setHeader("Content-Type", "application/json");
  if (url.pathname === "/health") return response.end("{}");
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
