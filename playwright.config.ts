import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests/e2e",
  use: { baseURL: "http://localhost:3000" },
  webServer: [{
    command: "node tests/e2e/fixtures/proofbench.mjs",
    url: "http://127.0.0.1:43174/health",
    reuseExistingServer: false,
  }, {
    command: "pnpm dev",
    url: "http://localhost:3000",
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      ...process.env,
      HB_DRAFT_DB_PATH: ".housingbridge/e2e-drafts.sqlite",
      HB_IDENTITY_PROVIDER_URL: "http://127.0.0.1:43174",
      HB_PROOFBENCH_OPERATOR_KEY: "synthetic-playwright-proofbench",
      HB_PROOFBENCH_RESULT_SIGNING_KEY: "synthetic-playwright-result-signing-key-0001",
    },
  }],
});
