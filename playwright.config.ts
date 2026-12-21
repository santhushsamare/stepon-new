import { chromium, defineConfig } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
process.env.E2E_ADMIN_PASSWORD ||= "E2E-only-" + randomUUID();
process.env.E2E_DATABASE_PATH ||= "./data/e2e-" + randomUUID() + ".sqlite";
process.env.E2E_PORT ||= String(31000 + Math.floor(Math.random() * 10000));
const baseURL = `http://127.0.0.1:${process.env.E2E_PORT}`;
const cachedChromium =
  process.env.LOCALAPPDATA && join(process.env.LOCALAPPDATA, "ms-playwright");
const fallback =
  cachedChromium &&
  existsSync(cachedChromium) &&
  readdirSync(cachedChromium)
    .filter((folder) => /^chromium-\d+$/.test(folder))
    .map((folder) => join(cachedChromium, folder, "chrome-win64", "chrome.exe"))
    .find(existsSync);
export default defineConfig({
  testDir: "./tests/browser",
  fullyParallel: false,
  workers: 1,
  timeout: 120000,
  expect: { timeout: 15000 },
  reporter: [["list"], ["html", { open: "never" }]],
  globalSetup: "./tests/browser-global-setup.mjs",
  use: {
    baseURL,
    headless: true,
    launchOptions: {
      executablePath:
        process.env.PLAYWRIGHT_EXECUTABLE_PATH ||
        (existsSync(chromium.executablePath())
          ? undefined
          : fallback || undefined),
    },
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
});
