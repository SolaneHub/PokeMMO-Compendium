import { defineConfig, devices } from "@playwright/test";

const rawBasePath =
  process.env["E2E_BASE_PATH"] || process.env["VITE_BASE_PATH"] || "/";
const basePath = rawBasePath.endsWith("/") ? rawBasePath : `${rawBasePath}/`;
const previewUrl = `http://127.0.0.1:4173${basePath}`;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env["CI"]),
  retries: process.env["CI"] ? 2 : 0,
  ...(process.env["CI"] ? { workers: 1 } : {}),
  reporter: [["html", { open: "never" }]],
  use: {
    baseURL: previewUrl,
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "desktop-chromium",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1280, height: 720 },
      },
    },
    {
      name: "mobile-chromium",
      use: {
        ...devices["Pixel 5"],
        viewport: { width: 390, height: 844 },
      },
    },
    ...(process.env["E2E_FULL_MATRIX"] === "true"
      ? [
          {
            name: "desktop-firefox",
            use: {
              ...devices["Desktop Firefox"],
            },
          },
          {
            name: "desktop-webkit",
            use: {
              ...devices["Desktop Safari"],
            },
          },
          {
            name: "mobile-webkit",
            use: {
              ...devices["iPhone 13"],
            },
          },
        ]
      : []),
  ],
  webServer: {
    command: `pnpm exec vite preview --host 127.0.0.1 --port 4173 --strictPort --base ${basePath}`,
    url: previewUrl,
    reuseExistingServer: !process.env["CI"],
    timeout: 120_000,
  },
});
