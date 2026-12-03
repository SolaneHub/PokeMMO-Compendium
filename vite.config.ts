/// <reference types="vitest" />
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { configDefaults } from "vitest/config";

const __dirname = dirname(fileURLToPath(import.meta.url));
const enableTestReports =
  process.env["CI"] === "true" || process.env["VITEST_REPORT"] === "true";

export default defineConfig(() => ({
  plugins: [tailwindcss(), react()],
  base: "/",
  resolve: {
    alias: {
      "@": resolve(__dirname, "./src"),
      "@tests": resolve(__dirname, "./tests"),
    },
  },
  build: {
    outDir: "dist",
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (
            id.includes("node_modules/react/") ||
            id.includes("node_modules/react-dom/") ||
            id.includes("node_modules/react-router-dom/")
          ) {
            return "vendor-react";
          }
          if (
            id.includes("node_modules/@firebase/") ||
            id.includes("node_modules/firebase/")
          ) {
            return "vendor-firebase";
          }
          return undefined;
        },
      },
    },
  },
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: "./tests/harness/setup.ts",
    include: [
      "src/**/*.test.{ts,tsx}",
      "tests/harness/**/*.test.{ts,tsx}",
      "tests/integration/**/*.test.{ts,tsx}",
      "tests/fuzz/**/*.test.ts",
      "tests/ci/**/*.test.ts",
      "scripts/**/*.test.ts",
    ],
    exclude: [...configDefaults.exclude, "tests/emulator/**", "tests/e2e/**"],
    reporters: enableTestReports ? ["default", "html", "json"] : ["default"],
    ...(enableTestReports
      ? {
          outputFile: {
            json: "./test-results.json",
            html: "./test-report/index.html",
          },
        }
      : {}),
    coverage: {
      provider: "v8" as const,
      reporter: ["text", "json", "html", "lcov"],
      include: ["src/**/*.{ts,tsx}"],
      exclude: [
        "node_modules/",
        "tests/",
        "src/vite-env.d.ts",
        "src/app/main.tsx",
      ],
      all: true,
    },
  },
}));
