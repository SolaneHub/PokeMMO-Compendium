/// <reference types="vitest" />
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { configDefaults } from "vitest/config";

import { createLocalTeamsMiddleware } from "./scripts/localTeamsMiddleware";
import {
  DOMAIN_TEST_GLOBS,
  INTEGRATION_TEST_GLOBS,
} from "./tests/harness/testPatterns";

const __dirname = dirname(fileURLToPath(import.meta.url));
const enableTestReports =
  process.env["CI"] === "true" || process.env["VITEST_REPORT"] === "true";

function localTeamsPersistencePlugin(): Plugin {
  return {
    name: "local-teams-persistence",
    configureServer(server) {
      const middleware = createLocalTeamsMiddleware({
        targetDir: resolve(__dirname, "./public/data/teams"),
        validateTeam: async (team) => {
          const { TeamSchema } = (await server.ssrLoadModule(
            "/src/types/teams.ts"
          )) as typeof import("./src/types/teams");
          return TeamSchema.safeParse(team);
        },
        validateMemberFile: async (memberFile) => {
          const { MemberStrategyFileSchema } = (await server.ssrLoadModule(
            "/src/types/teams.ts"
          )) as typeof import("./src/types/teams");
          return MemberStrategyFileSchema.safeParse(memberFile);
        },
      });
      server.middlewares.use("/__local-api/teams", middleware);
    },
  };
}

export default defineConfig(() => ({
  plugins: [tailwindcss(), react(), localTeamsPersistencePlugin()],
  base: process.env["VITE_BASE_PATH"] || "/",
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
          return undefined;
        },
      },
    },
  },
  test: {
    globals: true,
    environment: "jsdom",
    testTimeout: 15_000,
    setupFiles: "./tests/harness/setup.ts",
    include: [...INTEGRATION_TEST_GLOBS, ...DOMAIN_TEST_GLOBS],
    exclude: [...configDefaults.exclude, "tests/e2e/**"],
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
