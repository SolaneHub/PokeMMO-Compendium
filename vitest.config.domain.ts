import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { configDefaults, defineConfig } from "vitest/config";

import { DOMAIN_TEST_GLOBS } from "./tests/harness/testPatterns";

const __dirname = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@": resolve(__dirname, "./src"),
      "@tests": resolve(__dirname, "./tests"),
    },
  },
  test: {
    globals: true,
    environment: "node",
    include: [...DOMAIN_TEST_GLOBS],
    exclude: [...configDefaults.exclude, "tests/e2e/**"],
  },
});
