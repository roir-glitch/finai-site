import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;

// The site sits behind a password gate. `pnpm start` reads .env.local,
// so the tests read the same file to get SITE_PASSWORD.
if (!process.env.SITE_PASSWORD && existsSync(".env.local")) process.loadEnvFile(".env.local");
const password = process.env.SITE_PASSWORD;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
    httpCredentials: password ? { username: "finai", password, send: "always" } : undefined,
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile-375", use: { ...devices["Desktop Chrome"], viewport: { width: 375, height: 812 } } },
  ],
  webServer: {
    // Run against the production build (pnpm build first).
    command: `pnpm start -p ${PORT}`,
    url: `http://localhost:${PORT}/`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
