import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  retries: 0,
  reporter: "list",
  use: {
    baseURL: "http://localhost:3100",
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: "node node_modules/next/dist/bin/next dev --port 3100",
    url: "http://localhost:3100/api/health",
    reuseExistingServer: false,
    timeout: 90_000,
    env: {
      BLOB_READ_WRITE_TOKEN: "",
      CRON_SECRET: "e2e-test-cron-secret",
    },
  },
});
