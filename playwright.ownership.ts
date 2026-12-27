import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/ownership",
  timeout: 150000,
  expect: { timeout: 12000 },
  workers: 1,
  use: {
    channel: process.env.PLAYWRIGHT_CHANNEL,
    viewport: { width: 390, height: 844 },
    trace: "off",
    video: "off",
    screenshot: "off",
  },
});
