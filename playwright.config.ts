import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  retries: 0,
  workers: 1,
  reporter: "list",
  use: {
    baseURL: "http://localhost:3099",
    headless: true,
  },
  webServer: {
    command: "npx next dev --port 3099",
    port: 3099,
    reuseExistingServer: !process.env.CI,
    timeout: 30000,
  },
});
