import { existsSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { defineConfig, devices } from "@playwright/test";

const projectRoot = path.dirname(fileURLToPath(import.meta.url));

function findNewestFile(dirPath: string): {
  mtimeMs: number;
  filePath: string;
} {
  let newest = { filePath: "", mtimeMs: 0 };
  if (!existsSync(dirPath)) {
    return newest;
  }

  for (const entry of readdirSync(dirPath, { withFileTypes: true })) {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      const candidate = findNewestFile(fullPath);
      if (candidate.mtimeMs > newest.mtimeMs) {
        newest = candidate;
      }
    } else if (entry.isFile()) {
      const { mtimeMs } = statSync(fullPath);
      if (mtimeMs > newest.mtimeMs) {
        newest = { filePath: fullPath, mtimeMs };
      }
    }
  }

  return newest;
}

function assertFreshDistBuild(): void {
  const distIndexPath = path.join(projectRoot, "dist", "index.html");
  if (!existsSync(distIndexPath)) {
    throw new Error(
      "Missing dist/index.html. Run `pnpm run build` before `pnpm run test:e2e`, or use `pnpm run test:e2e:local`."
    );
  }

  const distMtimeMs = statSync(distIndexPath).mtimeMs;
  const sourceDirs = [
    path.join(projectRoot, "src"),
    path.join(projectRoot, "public", "data"),
  ];
  const sourceFiles = [
    path.join(projectRoot, "index.html"),
    path.join(projectRoot, "vite.config.ts"),
  ];

  let newestSource = { filePath: "", mtimeMs: 0 };
  for (const dir of sourceDirs) {
    const candidate = findNewestFile(dir);
    if (candidate.mtimeMs > newestSource.mtimeMs) {
      newestSource = candidate;
    }
  }
  for (const filePath of sourceFiles) {
    if (existsSync(filePath)) {
      const { mtimeMs } = statSync(filePath);
      if (mtimeMs > newestSource.mtimeMs) {
        newestSource = { filePath, mtimeMs };
      }
    }
  }

  if (newestSource.mtimeMs > distMtimeMs) {
    const relativePath = path.relative(projectRoot, newestSource.filePath);
    throw new Error(
      `Stale dist build detected: "${relativePath}" is newer than dist/index.html. Run \`pnpm run build\` before \`pnpm run test:e2e\`, or use \`pnpm run test:e2e:local\`.`
    );
  }
}

if (process.env["CI"] !== "true") {
  assertFreshDistBuild();
}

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
