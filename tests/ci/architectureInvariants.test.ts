import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import {
  DOMAIN_TEST_PATTERNS,
  INTEGRATION_TEST_PATTERN,
} from "../harness/testPatterns";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "../..");
const srcDir = path.join(rootDir, "src");

const TS_FILE_REGEX = /\.(?:ts|tsx)$/u;
const TEST_FILE_REGEX = /\.test\.(?:ts|tsx)$/u;

function collectSourceFiles(
  dir: string,
  options: { includeTests?: boolean } = {}
): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectSourceFiles(fullPath, options));
    } else if (
      TS_FILE_REGEX.test(entry.name) &&
      (options.includeTests || !TEST_FILE_REGEX.test(entry.name))
    ) {
      results.push(fullPath);
    }
  }
  return results;
}

function collectRepoTestFiles(dir: string): string[] {
  const results: string[] = [];
  const ignoredDirs = new Set([
    "node_modules",
    "dist",
    ".git",
    "playwright-report",
    "test-report",
    "test-results",
    "coverage",
  ]);
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      const fullPath = path.join(dir, entry.name);
      const rel = path.relative(rootDir, fullPath).replaceAll("\\", "/");
      if (!ignoredDirs.has(entry.name) && rel !== "tests/e2e") {
        results.push(...collectRepoTestFiles(fullPath));
      }
    } else if (TEST_FILE_REGEX.test(entry.name)) {
      results.push(
        path.relative(rootDir, path.join(dir, entry.name)).replaceAll("\\", "/")
      );
    }
  }
  return results;
}

describe("Architectural Invariants", () => {
  it("forbids Firebase imports in src/", () => {
    const violations: string[] = [];
    const firebaseImport = /from\s+["']firebase(?:\/|["'])/u;

    for (const file of collectSourceFiles(srcDir)) {
      const content = fs.readFileSync(file, "utf8");
      if (firebaseImport.test(content)) {
        violations.push(path.relative(rootDir, file));
      }
    }

    expect(violations).toEqual([]);
  });

  it("forbids dangerouslySetInnerHTML in src/", () => {
    const violations: string[] = [];
    const unsafeHtmlProp = /\bdangerouslySetInnerHTML\s*=/u;

    for (const file of collectSourceFiles(srcDir)) {
      const content = fs.readFileSync(file, "utf8");
      if (unsafeHtmlProp.test(content)) {
        violations.push(path.relative(rootDir, file));
      }
    }

    expect(violations).toEqual([]);
  });

  it("keeps system test harnesses and suites out of src/test/", () => {
    expect(fs.existsSync(path.join(srcDir, "test"))).toBe(false);
    expect(fs.existsSync(path.join(rootDir, "tests", "harness"))).toBe(true);
    expect(fs.existsSync(path.join(rootDir, "tests", "integration"))).toBe(
      true
    );
    expect(fs.existsSync(path.join(rootDir, "tests", "e2e"))).toBe(true);
    expect(fs.existsSync(path.join(rootDir, "tests", "fuzz"))).toBe(true);
  });

  it("mounts MovesProvider and PokedexProvider only in src/app/Providers.tsx", () => {
    const violations: string[] = [];

    for (const file of collectSourceFiles(srcDir)) {
      const rel = path.relative(rootDir, file).replaceAll("\\", "/");
      const isAllowedProviderFile =
        rel === "src/app/Providers.tsx" ||
        rel === "src/context/MovesContext.tsx" ||
        rel === "src/context/PokedexContext.tsx";
      if (!isAllowedProviderFile) {
        const content = fs.readFileSync(file, "utf8");
        if (
          content.includes("<MovesProvider") ||
          content.includes("<PokedexProvider")
        ) {
          violations.push(rel);
        }
      }
    }

    expect(violations).toEqual([]);
  });

  it("keeps dependencies free of heavy external state/query frameworks", () => {
    const pkg = JSON.parse(
      fs.readFileSync(path.join(rootDir, "package.json"), "utf8")
    ) as { dependencies?: Record<string, string> };
    const deps = Object.keys(pkg.dependencies ?? {});
    const forbidden = [
      "redux",
      "@reduxjs/toolkit",
      "mobx",
      "zustand",
      "@tanstack/react-query",
    ];

    expect(deps.filter((d) => forbidden.includes(d))).toEqual([]);
  });

  it("maintains SemVer version parity between package.json and CHANGELOG.md", () => {
    const pkg = JSON.parse(
      fs.readFileSync(path.join(rootDir, "package.json"), "utf8")
    ) as { version: string };
    expect(pkg.version).toMatch(/^\d+\.\d+\.\d+$/u);

    const changelog = fs.readFileSync(
      path.join(rootDir, "CHANGELOG.md"),
      "utf8"
    );
    expect(changelog).toContain(`## [${pkg.version}]`);
  });

  it("ensures README.md has no broken relative links", () => {
    const readme = fs.readFileSync(path.join(rootDir, "README.md"), "utf8");
    const relativeLinks = Array.from(
      readme.matchAll(/!?\[[^\]]*\]\((?<target>\.[^)#]+)\)/gu),
      (m: RegExpMatchArray) => m.groups?.["target"]
    ).filter((target): target is string => Boolean(target));

    const broken = relativeLinks.filter(
      (target) => !fs.existsSync(path.resolve(rootDir, target))
    );

    expect(broken).toEqual([]);
  });

  it("forbids unit tests in src/ except PBT suites in breeding/utils and catch-calculator/utils", () => {
    const allowedSrcPbtPattern =
      /^src\/pages\/(?:breeding|catch-calculator)\/utils\/.*\.pbt\.test\.ts$/u;

    const violations = collectSourceFiles(srcDir, { includeTests: true })
      .map((file) => path.relative(rootDir, file).replaceAll("\\", "/"))
      .filter((rel) => {
        if (!TEST_FILE_REGEX.test(rel)) {
          return false;
        }
        return !allowedSrcPbtPattern.test(rel);
      });

    expect(violations).toEqual([]);
  });

  it("ensures every test file outside tests/e2e/ belongs to test:fast or test:integration", () => {
    const allTestFiles = collectRepoTestFiles(rootDir);
    const orphans = allTestFiles.filter((rel) => {
      const inDomain = DOMAIN_TEST_PATTERNS.some((pattern) =>
        pattern.test(rel)
      );
      const inIntegration = INTEGRATION_TEST_PATTERN.test(rel);
      return !(inDomain || inIntegration);
    });

    expect(orphans).toEqual([]);
  });

  it("forbids obsolete Firebase/Firestore/Emulator references in documentation", () => {
    const docFiles = [
      "AGENTS.md",
      "ARCHITECTURE.md",
      "README.md",
      "docs/COMMANDS.md",
      "docs/WORKFLOW.md",
    ];
    const forbiddenPattern =
      /\b(?:firebase|firestore|test:emulator|validate:rules)\b/iu;
    const violations: string[] = [];

    for (const relPath of docFiles) {
      const content = fs.readFileSync(path.join(rootDir, relPath), "utf8");
      const match = content.match(forbiddenPattern);
      if (match) {
        violations.push(`${relPath}: ${match[0]}`);
      }
    }

    expect(violations).toEqual([]);
  });

  it("forbids obsolete eliteFourTeams.json references in documentation and scripts/", () => {
    const docFiles = [
      "AGENTS.md",
      "ARCHITECTURE.md",
      "README.md",
      "docs/COMMANDS.md",
      "docs/WORKFLOW.md",
    ];
    const violations: string[] = [];

    for (const relPath of docFiles) {
      const content = fs.readFileSync(path.join(rootDir, relPath), "utf8");
      if (content.includes("eliteFourTeams.json")) {
        violations.push(relPath);
      }
    }

    const scriptsDir = path.join(rootDir, "scripts");
    for (const file of collectSourceFiles(scriptsDir)) {
      const content = fs.readFileSync(file, "utf8");
      if (content.includes("eliteFourTeams.json")) {
        violations.push(path.relative(rootDir, file).replaceAll("\\", "/"));
      }
    }

    expect(violations).toEqual([]);
  });

  it("forbids raw.githubusercontent.com/PokeAPI references in src/", () => {
    const violations: string[] = [];

    for (const file of collectSourceFiles(srcDir)) {
      const content = fs.readFileSync(file, "utf8");
      if (content.includes("raw.githubusercontent.com/PokeAPI")) {
        violations.push(path.relative(rootDir, file));
      }
    }

    expect(violations).toEqual([]);
  });

  it("forbids archives.bulbagarden.net references in src/", () => {
    const violations: string[] = [];

    for (const file of collectSourceFiles(srcDir)) {
      const content = fs.readFileSync(file, "utf8");
      if (content.includes("archives.bulbagarden.net")) {
        violations.push(path.relative(rootDir, file));
      }
    }

    expect(violations).toEqual([]);
  });
});
