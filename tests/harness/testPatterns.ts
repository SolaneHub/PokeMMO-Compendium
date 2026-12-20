export const DOMAIN_TEST_GLOBS = [
  "src/pages/breeding/utils/**/*.test.ts",
  "src/pages/catch-calculator/utils/**/*.test.ts",
  "src/types/**/*.test.ts",
  "scripts/**/*.test.ts",
  "tests/fuzz/**/*.test.ts",
  "tests/ci/**/*.test.ts",
] as const;

export const INTEGRATION_TEST_GLOBS = [
  "tests/integration/**/*.test.{ts,tsx}",
] as const;

export const DOMAIN_TEST_PATTERNS = [
  /^src\/pages\/breeding\/utils\/.*\.test\.ts$/u,
  /^src\/pages\/catch-calculator\/utils\/.*\.test\.ts$/u,
  /^src\/types\/.*\.test\.ts$/u,
  /^scripts\/.*\.test\.ts$/u,
  /^tests\/fuzz\/.*\.test\.ts$/u,
  /^tests\/ci\/.*\.test\.ts$/u,
] as const;

export const INTEGRATION_TEST_PATTERN =
  /^tests\/integration\/.*\.test\.(?:ts|tsx)$/u;
