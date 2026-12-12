/// <reference types="vitest" />
import fs from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { configDefaults } from "vitest/config";
import { z } from "zod";

const __dirname = dirname(fileURLToPath(import.meta.url));
const enableTestReports =
  process.env["CI"] === "true" || process.env["VITEST_REPORT"] === "true";

function localTeamsPersistencePlugin(): Plugin {
  return {
    name: "local-teams-persistence",
    configureServer(server) {
      server.middlewares.use("/__local-api/teams", (req, res, next) => {
        if (req.method !== "POST") {
          next();
          return;
        }
        let body = "";
        req.on("data", (chunk) => {
          body += String(chunk);
        });
        req.on("end", async () => {
          try {
            const parsed = JSON.parse(body) as { teams?: unknown };
            const { TeamSchema } = (await server.ssrLoadModule(
              "/src/types/teams.ts"
            )) as typeof import("./src/types/teams");
            const validation = z.array(TeamSchema).safeParse(parsed.teams);
            if (!validation.success) {
              res.statusCode = 400;
              res.setHeader("Content-Type", "application/json");
              res.end(
                JSON.stringify({
                  error: "Invalid teams payload",
                  details: validation.error.issues,
                })
              );
              return;
            }
            const targetPath = resolve(
              __dirname,
              "./public/data/eliteFourTeams.json"
            );
            fs.writeFileSync(
              targetPath,
              `${JSON.stringify(validation.data, null, 2)}\n`,
              "utf8"
            );
            res.statusCode = 200;
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify({ ok: true }));
          } catch (error) {
            res.statusCode = 500;
            res.end(
              JSON.stringify({
                error: error instanceof Error ? error.message : "Unknown error",
              })
            );
          }
        });
      });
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
    setupFiles: "./tests/harness/setup.ts",
    include: [
      "src/**/*.test.{ts,tsx}",
      "tests/harness/**/*.test.{ts,tsx}",
      "tests/integration/**/*.test.{ts,tsx}",
      "tests/fuzz/**/*.test.ts",
      "tests/ci/**/*.test.ts",
      "scripts/**/*.test.ts",
    ],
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
