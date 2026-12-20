import {
  invokeLocalTeamsMiddleware,
  type LocalTeamsMiddlewareHandler,
} from "@tests/harness/localTeamsInvoker";
import fc from "fast-check";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { z } from "zod";
import {
  MemberStrategyFileSchema,
  type Team,
  type TeamMember,
  TeamSchema,
  type TeamSummary,
  TeamSummarySchema,
} from "@/types/teams";
import { isSafeTeamId, toTeamDataSlug } from "@/utils/teamDataPaths";

interface DirentLike {
  name: string;
  isDirectory: () => boolean;
  isFile: () => boolean;
}

interface FsModuleLike {
  existsSync: (targetPath: string) => boolean;
  mkdtempSync: (prefix: string) => string;
  readFileSync: (targetPath: string, encoding: "utf8") => string;
  readdirSync: {
    (targetPath: string): string[];
    (targetPath: string, options: { withFileTypes: true }): DirentLike[];
  };
  rmSync: (
    targetPath: string,
    options?: { force?: boolean; recursive?: boolean }
  ) => void;
}

interface OsModuleLike {
  tmpdir: () => string;
}

interface PathModuleLike {
  join: (...segments: string[]) => string;
  resolve: (...segments: string[]) => string;
}

type ValidationResultLike<T> =
  | { success: true; data: T }
  | { success: false; error: { issues: unknown[] } };

interface LocalTeamsMiddlewareModuleLike {
  createLocalTeamsMiddleware: (options?: {
    maxBodyBytes?: number | undefined;
    targetDir?: string | undefined;
    validateMemberFile?:
      | ((memberFile: unknown) => ValidationResultLike<unknown>)
      | undefined;
    validateTeam?: ((team: unknown) => ValidationResultLike<Team>) | undefined;
  }) => LocalTeamsMiddlewareHandler;
}

const FUZZ_SEED = 20_261_220;
const TeamsIndexSchema = z.array(TeamSummarySchema);
const utf8Encoder = new TextEncoder();

const CANONICAL_REGIONS = ["Kanto", "Johto", "Hoenn", "Sinnoh", "Unova"];
const CANONICAL_MEMBERS = [
  "Lorelei",
  "Bruno",
  "Agatha",
  "Lance",
  "Will",
  "Karen",
  "Sidney",
  "Phoebe",
  "Glacia",
  "Drake",
  "Aaron",
  "Bertha",
  "Flint",
  "Lucian",
  "Cynthia",
];
const SAMPLE_ENEMIES = [
  "Lapras",
  "Gengar",
  "Dragonite",
  "Volcarona",
  "Magnezone",
  "Chansey",
  "Slowbro",
  "Gliscor",
];
const SAFE_TEAM_IDS = ["team-alpha", "team_beta", "e4-run-1", "TeamGamma9"];
const UNSAFE_TEAM_IDS = [
  "",
  " ",
  "..",
  "../escape",
  "../../etc/passwd",
  "a/../../b",
  "foo/bar",
  "foo\\bar",
  "/abs/path",
  ".hidden",
  "-leading-dash",
  "_leading_underscore",
  "team with spaces",
  "team?query",
  "__proto__",
  "constructor",
  "a".repeat(65),
];
const EMPTY_SLUGS = ["", "   ", "!!!", "---", "///", "中文", "()[]"];
const TRAVERSAL_SLUGS = [
  "../escape",
  "../../outside",
  "foo/../../bar",
  "..\\windows",
  "/etc/passwd",
];
const MALFORMED_JSON_BODIES = [
  "",
  "{",
  "not-json",
  '{"action": "upsert",',
  "null",
  "[]",
  "123",
  '"hello"',
  '{"action":"unknown"}',
  "{}",
  '{"action":"upsert","team":null}',
  '{"action":"upsert-member","teamId":"../bad","region":"Kanto","member":"Bruno","data":{}}',
  '{"action":"delete","teamId":"../bad"}',
];

let fsMod: FsModuleLike;
let osMod: OsModuleLike;
let pathMod: PathModuleLike;
let createLocalTeamsMiddleware: LocalTeamsMiddlewareModuleLike["createLocalTeamsMiddleware"];

const createdTempDirs: string[] = [];

beforeAll(async () => {
  const fsId = "node:fs";
  const osId = "node:os";
  const pathId = "node:path";
  const middlewareId = "../../scripts/localTeamsMiddleware.ts";

  const [loadedFs, loadedOs, loadedPath, loadedMiddleware] = await Promise.all([
    import(/* @vite-ignore */ fsId) as Promise<FsModuleLike>,
    import(/* @vite-ignore */ osId) as Promise<OsModuleLike>,
    import(/* @vite-ignore */ pathId) as Promise<PathModuleLike>,
    import(
      /* @vite-ignore */ middlewareId
    ) as Promise<LocalTeamsMiddlewareModuleLike>,
  ]);

  fsMod = loadedFs;
  osMod = loadedOs;
  pathMod = loadedPath;
  ({ createLocalTeamsMiddleware } = loadedMiddleware);
});

function createIsolatedTargetDir(): { sandboxRoot: string; targetDir: string } {
  const sandboxRoot = fsMod.mkdtempSync(
    pathMod.join(osMod.tmpdir(), "pokemmo-teams-fuzz-")
  );
  createdTempDirs.push(sandboxRoot);
  const targetDir = pathMod.join(sandboxRoot, "teams");
  return { sandboxRoot, targetDir };
}

function createTestMiddleware(
  targetDir: string,
  maxBodyBytes?: number
): LocalTeamsMiddlewareHandler {
  return createLocalTeamsMiddleware({
    maxBodyBytes,
    targetDir,
    validateMemberFile: (memberFile) =>
      MemberStrategyFileSchema.safeParse(memberFile),
    validateTeam: (team) => TeamSchema.safeParse(team),
  });
}

function listAllFilesRecursive(dir: string): string[] {
  if (!fsMod.existsSync(dir)) {
    return [];
  }
  const files: string[] = [];
  for (const entry of fsMod.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = pathMod.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...listAllFilesRecursive(fullPath));
    } else if (entry.isFile()) {
      files.push(fullPath);
    }
  }
  return files;
}

function assertSandboxIsolated(sandboxRoot: string): void {
  const entries = fsMod.readdirSync(sandboxRoot);
  for (const entry of entries) {
    expect(entry).toBe("teams");
  }
}

function assertValidIndex(targetDir: string): TeamSummary[] {
  const indexPath = pathMod.join(targetDir, "index.json");
  if (!fsMod.existsSync(indexPath)) {
    return [];
  }
  const raw = JSON.parse(fsMod.readFileSync(indexPath, "utf8")) as unknown;
  const parsed = TeamsIndexSchema.safeParse(raw);
  expect(parsed.success).toBe(true);
  return parsed.success ? parsed.data : [];
}

function assertNoLeftoverTempFiles(targetDir: string): void {
  for (const filePath of listAllFilesRecursive(targetDir)) {
    expect(filePath).not.toContain(".tmp.");
  }
}

function assertCoverageMatchesDisk(
  targetDir: string,
  index: TeamSummary[]
): void {
  const expectedFiles = new Set<string>();
  const resolvedBase = pathMod.resolve(targetDir);

  for (const summary of index) {
    const coverage = summary.coverage ?? {};
    for (const [region, members] of Object.entries(coverage)) {
      const regionSlug = toTeamDataSlug(region);
      for (const member of members) {
        const memberSlug = toTeamDataSlug(member);
        if (regionSlug && memberSlug) {
          const expectedPath = pathMod.resolve(
            resolvedBase,
            summary.id,
            regionSlug,
            `${memberSlug}.json`
          );
          expectedFiles.add(expectedPath);
          expect(fsMod.existsSync(expectedPath)).toBe(true);
        }
      }
    }
  }

  const actualMemberFiles = new Set(
    listAllFilesRecursive(targetDir)
      .map((f) => pathMod.resolve(f))
      .filter(
        (f) =>
          f !== pathMod.resolve(resolvedBase, "index.json") &&
          f.endsWith(".json")
      )
  );

  expect(actualMemberFiles).toStrictEqual(expectedFiles);
}

function splitUtf8IntoChunks(text: string, chunkSize: number): Uint8Array[] {
  const bytes = utf8Encoder.encode(text);
  const size = Math.max(1, chunkSize);
  const chunks: Uint8Array[] = [];
  for (let i = 0; i < bytes.byteLength; i += size) {
    chunks.push(bytes.subarray(i, i + size));
  }
  return chunks.length > 0 ? chunks : [new Uint8Array(0)];
}

const teamMemberArb: fc.Arbitrary<TeamMember> = fc.record({
  ability: fc.constantFrom("Levitate", "Intimidate", "Multiscale"),
  evs: fc.constantFrom("252 SpA / 252 Spe / 4 HP", "252 Atk / 252 Spe / 4 HP"),
  item: fc.constantFrom("Leftovers", "Focus Sash", "Choice Scarf"),
  moves: fc.array(fc.constantFrom("Earthquake", "Ice Beam", "Protect"), {
    maxLength: 4,
    minLength: 1,
  }),
  name: fc.constantFrom(...SAMPLE_ENEMIES),
  nature: fc.constantFrom("Modest", "Timid", "Adamant", "Jolly"),
});

const nonEmptyActionArb = fc.constantFrom(
  "[SWITCH] Gengar",
  "[ITEM] X Sp. Atk",
  "Yawn",
  "Teleport",
  "Quiver Dance",
  "[ATTACK] KO"
);

const cleanStepArb = fc.record({
  actions: fc.array(nonEmptyActionArb, { maxLength: 3, minLength: 1 }),
  tip: fc.option(fc.constant("Safe setup line"), { nil: undefined }),
});

const memberDataArb = fc.record({
  enemyPool: fc.uniqueArray(fc.constantFrom(...SAMPLE_ENEMIES), {
    maxLength: 3,
  }),
  strategies: fc.dictionary(
    fc.constantFrom(...SAMPLE_ENEMIES),
    fc.array(cleanStepArb, { maxLength: 2, minLength: 1 }),
    { maxKeys: 2 }
  ),
});

const cleanTeamArb = (teamIdArb: fc.Arbitrary<string>): fc.Arbitrary<Team> =>
  fc
    .record({
      enemyPools: fc.dictionary(
        fc.constantFrom(...CANONICAL_REGIONS),
        fc.dictionary(
          fc.constantFrom(...CANONICAL_MEMBERS),
          fc.uniqueArray(fc.constantFrom(...SAMPLE_ENEMIES), { maxLength: 3 }),
          { maxKeys: 2 }
        ),
        { maxKeys: 2 }
      ),
      id: teamIdArb,
      members: fc.array(fc.option(teamMemberArb, { nil: null }), {
        maxLength: 6,
        minLength: 1,
      }),
      name: fc.string({ maxLength: 24, minLength: 1 }),
      region: fc.option(fc.constantFrom(...CANONICAL_REGIONS), { nil: null }),
      strategies: fc.dictionary(
        fc.constantFrom(...CANONICAL_REGIONS),
        fc.dictionary(
          fc.constantFrom(...CANONICAL_MEMBERS),
          fc.dictionary(
            fc.constantFrom(...SAMPLE_ENEMIES),
            fc.array(cleanStepArb, { maxLength: 2, minLength: 1 }),
            { maxKeys: 2 }
          ),
          { maxKeys: 2 }
        ),
        { maxKeys: 2 }
      ),
    })
    .map((team) => ({
      ...team,
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    }));

type FuzzOp =
  | { kind: "upsert"; team: Team; chunkSize: number | null }
  | {
      kind: "upsert-member";
      teamId: string;
      region: string;
      member: string;
      data: {
        enemyPool: string[];
        strategies: Record<
          string,
          { actions: string[]; tip?: string | undefined }[]
        >;
      };
      chunkSize: number | null;
    }
  | { kind: "delete"; teamId: string; chunkSize: number | null }
  | { kind: "malformed"; body: string; chunkSize: number | null }
  | { kind: "non-post"; method: string };

const cleanOpArb: fc.Arbitrary<FuzzOp> = fc.oneof(
  {
    arbitrary: fc.record({
      chunkSize: fc.option(fc.integer({ max: 64, min: 1 }), { nil: null }),
      kind: fc.constant("upsert" as const),
      team: cleanTeamArb(fc.constantFrom(...SAFE_TEAM_IDS)),
    }),
    weight: 4,
  },
  {
    arbitrary: fc.record({
      chunkSize: fc.option(fc.integer({ max: 32, min: 1 }), { nil: null }),
      data: fc.oneof(
        memberDataArb,
        fc.constant({ enemyPool: [] as string[], strategies: {} })
      ),
      kind: fc.constant("upsert-member" as const),
      member: fc.constantFrom(...CANONICAL_MEMBERS),
      region: fc.constantFrom(...CANONICAL_REGIONS),
      teamId: fc.constantFrom(...SAFE_TEAM_IDS),
    }),
    weight: 4,
  },
  {
    arbitrary: fc.record({
      chunkSize: fc.option(fc.integer({ max: 16, min: 1 }), { nil: null }),
      kind: fc.constant("delete" as const),
      teamId: fc.constantFrom(...SAFE_TEAM_IDS),
    }),
    weight: 2,
  },
  {
    arbitrary: fc.record({
      body: fc.oneof(
        fc.constantFrom(...MALFORMED_JSON_BODIES),
        fc.string({ maxLength: 120 })
      ),
      chunkSize: fc.option(fc.integer({ max: 12, min: 1 }), { nil: null }),
      kind: fc.constant("malformed" as const),
    }),
    weight: 2,
  },
  {
    arbitrary: fc.record({
      kind: fc.constant("non-post" as const),
      method: fc.constantFrom("GET", "PUT", "DELETE", "PATCH"),
    }),
    weight: 1,
  }
);

const adversarialOpArb: fc.Arbitrary<FuzzOp> = fc.oneof(
  fc.record({
    chunkSize: fc.option(fc.integer({ max: 16, min: 1 }), { nil: null }),
    kind: fc.constant("upsert" as const),
    team: cleanTeamArb(fc.constantFrom(...UNSAFE_TEAM_IDS, ...SAFE_TEAM_IDS)),
  }),
  fc.record({
    chunkSize: fc.option(fc.integer({ max: 16, min: 1 }), { nil: null }),
    data: memberDataArb,
    kind: fc.constant("upsert-member" as const),
    member: fc.constantFrom(
      ...CANONICAL_MEMBERS,
      ...EMPTY_SLUGS,
      ...TRAVERSAL_SLUGS
    ),
    region: fc.constantFrom(
      ...CANONICAL_REGIONS,
      ...EMPTY_SLUGS,
      ...TRAVERSAL_SLUGS
    ),
    teamId: fc.constantFrom(...UNSAFE_TEAM_IDS, ...SAFE_TEAM_IDS),
  }),
  fc.record({
    chunkSize: fc.option(fc.integer({ max: 16, min: 1 }), { nil: null }),
    kind: fc.constant("delete" as const),
    teamId: fc.constantFrom(...UNSAFE_TEAM_IDS, ...SAFE_TEAM_IDS),
  }),
  fc.record({
    body: fc.oneof(
      fc.constantFrom(...MALFORMED_JSON_BODIES),
      fc.string({ maxLength: 200 })
    ),
    chunkSize: fc.option(fc.integer({ max: 7, min: 1 }), { nil: null }),
    kind: fc.constant("malformed" as const),
  })
);

function runFuzzOp(middleware: LocalTeamsMiddlewareHandler, op: FuzzOp) {
  if (op.kind === "non-post") {
    return invokeLocalTeamsMiddleware(middleware, { method: op.method });
  }

  let body: string;
  if (op.kind === "upsert") {
    body = JSON.stringify({ action: "upsert", team: op.team });
  } else if (op.kind === "upsert-member") {
    body = JSON.stringify({
      action: "upsert-member",
      data: op.data,
      member: op.member,
      region: op.region,
      teamId: op.teamId,
    });
  } else if (op.kind === "delete") {
    body = JSON.stringify({ action: "delete", teamId: op.teamId });
  } else {
    ({ body } = op);
  }

  if (op.chunkSize !== null) {
    return invokeLocalTeamsMiddleware(middleware, {
      chunks: splitUtf8IntoChunks(body, op.chunkSize),
      method: "POST",
    });
  }

  return invokeLocalTeamsMiddleware(middleware, { body, method: "POST" });
}

afterEach(() => {
  while (createdTempDirs.length > 0) {
    const dir = createdTempDirs.pop();
    if (dir && fsMod.existsSync(dir)) {
      fsMod.rmSync(dir, { force: true, recursive: true });
    }
  }
});

function shouldRejectAsInvalidIdentifier(op: FuzzOp): boolean {
  if (op.kind === "upsert") {
    return !isSafeTeamId(op.team.id);
  }
  if (op.kind === "delete") {
    return !isSafeTeamId(op.teamId);
  }
  if (op.kind === "upsert-member") {
    return !(
      isSafeTeamId(op.teamId) &&
      toTeamDataSlug(op.region) &&
      toTeamDataSlug(op.member)
    );
  }
  return false;
}

describe("Local Teams Middleware Fuzzer", () => {
  it("preserves sandbox isolation, valid index.json, and coverage-to-disk coherence across random sequences", async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(cleanOpArb, { maxLength: 14, minLength: 1 }),
        async (ops) => {
          const { sandboxRoot, targetDir } = createIsolatedTargetDir();
          const middleware = createTestMiddleware(targetDir);

          try {
            for (const op of ops) {
              // biome-ignore lint/performance/noAwaitInLoops: stateful fuzzing requires sequential execution
              const { response, nextCalled } = await runFuzzOp(middleware, op);

              if (op.kind === "non-post") {
                expect(nextCalled).toBe(true);
              } else {
                expect(nextCalled).toBe(false);
                expect([200, 400, 404, 413]).toContain(response.statusCode);
                expect(() => JSON.parse(response.body)).not.toThrow();
              }

              assertSandboxIsolated(sandboxRoot);
              assertNoLeftoverTempFiles(targetDir);
              const index = assertValidIndex(targetDir);
              assertCoverageMatchesDisk(targetDir, index);
            }
          } finally {
            fsMod.rmSync(sandboxRoot, { force: true, recursive: true });
          }
        }
      ),
      { numRuns: 35, seed: FUZZ_SEED }
    );
  });

  it("rejects path traversal, empty slugs, and malformed payloads without escaping targetDir", async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(adversarialOpArb, { maxLength: 12, minLength: 1 }),
        async (ops) => {
          const { sandboxRoot, targetDir } = createIsolatedTargetDir();
          const middleware = createTestMiddleware(targetDir);

          try {
            for (const op of ops) {
              // biome-ignore lint/performance/noAwaitInLoops: stateful fuzzing requires sequential execution
              const { response, nextCalled } = await runFuzzOp(middleware, op);
              expect(nextCalled).toBe(false);
              expect([200, 400, 404]).toContain(response.statusCode);
              expect(() => JSON.parse(response.body)).not.toThrow();

              if (shouldRejectAsInvalidIdentifier(op)) {
                expect(response.statusCode).toBe(400);
              }

              assertSandboxIsolated(sandboxRoot);
              assertNoLeftoverTempFiles(targetDir);
              assertValidIndex(targetDir);
            }
          } finally {
            fsMod.rmSync(sandboxRoot, { force: true, recursive: true });
          }
        }
      ),
      { numRuns: 35, seed: FUZZ_SEED }
    );
  });

  it("enforces maxBodyBytes on chunked payloads without writing to disk", async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ max: 120, min: 16 }),
        fc.integer({ max: 16, min: 1 }),
        fc.integer({ max: 300, min: 1 }),
        async (maxBodyBytes, chunkSize, extraBytes) => {
          const { sandboxRoot, targetDir } = createIsolatedTargetDir();
          const middleware = createTestMiddleware(targetDir, maxBodyBytes);
          const oversizedBody = JSON.stringify({
            action: "upsert",
            pad: "x".repeat(maxBodyBytes + extraBytes),
          });

          try {
            const { response, nextCalled } = await invokeLocalTeamsMiddleware(
              middleware,
              {
                chunks: splitUtf8IntoChunks(oversizedBody, chunkSize),
                method: "POST",
              }
            );
            expect(nextCalled).toBe(false);
            expect(response.statusCode).toBe(413);
            expect(fsMod.existsSync(targetDir)).toBe(false);
            assertSandboxIsolated(sandboxRoot);
          } finally {
            fsMod.rmSync(sandboxRoot, { force: true, recursive: true });
          }
        }
      ),
      { numRuns: 30, seed: FUZZ_SEED }
    );
  });
});
