import { defineConfig } from "@playwright/test";

const baseURL = process.env.KISSA_TEST_URL || "http://localhost:3101";

export default defineConfig({
  testDir: "./tests",
  use: { baseURL, channel: process.env.PLAYWRIGHT_CHANNEL, reducedMotion: "reduce" },
  webServer: process.env.KISSA_TEST_URL
    ? undefined
    : {
        command: "npm start -- --port 3101",
        url: baseURL,
        reuseExistingServer: true,
      },
  projects: [
    { name: "desktop", use: { viewport: { width: 1280, height: 800 } } },
    { name: "phone", use: { viewport: { width: 360, height: 800 }, isMobile: true, hasTouch: true } },
  ],
});
