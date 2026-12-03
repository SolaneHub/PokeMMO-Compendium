import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "../..");
const srcDir = path.join(rootDir, "src");

function collectSourceFiles(
  dir: string,
  options: { includeTests?: boolean } = {}
): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectSourceFiles(fullPath, options));
      continue;
    }
    if (!/\.(ts|tsx)$/.test(entry.name)) continue;
    if (!options.includeTests && /\.test\.(ts|tsx)$/.test(entry.name)) continue;
    results.push(fullPath);
  }
  return results;
}

describe("Architectural Invariants", () => {
  it("enforces exclusive use of firebase/firestore/lite in src/", () => {
    const violations: string[] = [];
    const fullFirestoreImport = /from\s+["']firebase\/firestore["']/;

    for (const file of collectSourceFiles(srcDir)) {
      const content = fs.readFileSync(file, "utf8");
      if (fullFirestoreImport.test(content)) {
        violations.push(path.relative(rootDir, file));
      }
    }

    expect(violations).toEqual([]);
  });

  it("forbids dangerouslySetInnerHTML in src/", () => {
    const violations: string[] = [];
    const unsafeHtmlProp = /\bdangerouslySetInnerHTML\s*=/;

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
    expect(fs.existsSync(path.join(rootDir, "tests", "emulator"))).toBe(true);
    expect(fs.existsSync(path.join(rootDir, "tests", "e2e"))).toBe(true);
    expect(fs.existsSync(path.join(rootDir, "tests", "fuzz"))).toBe(true);
  });

  it("mounts MovesProvider and PokedexProvider only in src/app/Providers.tsx", () => {
    const violations: string[] = [];

    for (const file of collectSourceFiles(srcDir)) {
      const rel = path.relative(rootDir, file).replaceAll("\\", "/");
      if (
        rel === "src/app/Providers.tsx" ||
        rel === "src/context/MovesContext.tsx" ||
        rel === "src/context/PokedexContext.tsx"
      ) {
        continue;
      }
      const content = fs.readFileSync(file, "utf8");
      if (
        content.includes("<MovesProvider") ||
        content.includes("<PokedexProvider")
      ) {
        violations.push(rel);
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
    expect(pkg.version).toMatch(/^\d+\.\d+\.\d+$/);

    const changelog = fs.readFileSync(
      path.join(rootDir, "CHANGELOG.md"),
      "utf8"
    );
    expect(changelog).toContain(`## [${pkg.version}]`);
  });

  it("ensures README.md has no broken relative links", () => {
    const readme = fs.readFileSync(path.join(rootDir, "README.md"), "utf8");
    const relativeLinks = Array.from(
      readme.matchAll(/!?\[[^\]]*\]\((\.[^)#]+)\)/g),
      (m: RegExpMatchArray) => m[1]
    ).filter((target): target is string => Boolean(target));

    const broken = relativeLinks.filter(
      (target) => !fs.existsSync(path.resolve(rootDir, target))
    );

    expect(broken).toEqual([]);
  });

  it("forbids *.test.tsx files in src/pages/*/components/", () => {
    const pagesDir = path.join(srcDir, "pages");
    const violations = collectSourceFiles(pagesDir, { includeTests: true })
      .map((file) => path.relative(rootDir, file).replaceAll("\\", "/"))
      .filter((rel) =>
        /^src\/pages\/[^/]+\/components\/.*\.test\.tsx$/.test(rel)
      );

    expect(violations).toEqual([]);
  });

  it("enforces assertFirestoreDocSizeBudget in src/firebase/services/ files writing to _summary", () => {
    const servicesDir = path.join(srcDir, "firebase", "services");
    const violations: string[] = [];

    for (const file of collectSourceFiles(servicesDir)) {
      const content = fs.readFileSync(file, "utf8");
      const writesSummary =
        content.includes('"_summary"') && /\bsetDoc\s*\(/.test(content);
      if (writesSummary && !content.includes("assertFirestoreDocSizeBudget")) {
        violations.push(path.relative(rootDir, file).replaceAll("\\", "/"));
      }
    }

    expect(violations).toEqual([]);
  });

  it("forbids *.test.ts files in src/firebase/services/ except pure/allowed unit tests", () => {
    const servicesDir = path.join(srcDir, "firebase", "services");
    const allowed = new Set(["src/firebase/services/common.test.ts"]);
    const violations = collectSourceFiles(servicesDir, { includeTests: true })
      .map((file) => path.relative(rootDir, file).replaceAll("\\", "/"))
      .filter((rel) => rel.endsWith(".test.ts") && !allowed.has(rel));

    expect(violations).toEqual([]);
  });

  it("forbids vi.mock on @/firebase/services/ in src/ and tests/integration/", () => {
    const integrationDir = path.join(rootDir, "tests", "integration");
    const testFiles = [
      ...collectSourceFiles(srcDir, { includeTests: true }),
      ...collectSourceFiles(integrationDir, { includeTests: true }),
    ].filter((file) => /\.test\.(ts|tsx)$/.test(file));

    const serviceMockPattern =
      /vi\.mock\s*\(\s*["'](?:@|\.\.)\/firebase\/services\//;
    const violations = testFiles
      .filter((file) => serviceMockPattern.test(fs.readFileSync(file, "utf8")))
      .map((file) => path.relative(rootDir, file).replaceAll("\\", "/"));

    expect(violations).toEqual([]);
  });
});
