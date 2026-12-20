import fs from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import type { MemberStrategyFile, Team, TeamSummary } from "../src/types/teams";
import {
  cleanStrategySteps,
  computeTeamCoverage,
  isSafeTeamId,
  toTeamDataSlug,
  toTeamSummary,
} from "../src/utils/teamDataPaths";

const __dirname = dirname(fileURLToPath(import.meta.url));

const MAX_LOCAL_TEAMS_BODY_BYTES = 2 * 1024 * 1024;
const DEFAULT_LOCAL_TEAMS_DIR = resolve(__dirname, "../public/data/teams");

type ValidationResult<T = unknown> =
  | { success: true; data: T }
  | { success: false; error: { issues: unknown[] } };

type ValidateTeamFn = (
  team: unknown
) => ValidationResult<Team> | Promise<ValidationResult<Team>>;

type ValidateMemberFileFn = (
  memberFile: unknown
) =>
  | ValidationResult<MemberStrategyFile>
  | Promise<ValidationResult<MemberStrategyFile>>;

interface LocalTeamsMiddlewareOptions {
  targetDir?: string;
  validateTeam?: ValidateTeamFn;
  validateMemberFile?: ValidateMemberFileFn;
  maxBodyBytes?: number;
}

type LocalTeamsNextFn = (err?: unknown) => void;

interface MiddlewareRequestContext {
  targetDir: string;
  validateTeam: ValidateTeamFn;
  validateMemberFile: ValidateMemberFileFn;
  res: ServerResponse;
}

function sendJson(
  res: ServerResponse,
  statusCode: number,
  payload: Record<string, unknown>
): void {
  res.statusCode = statusCode;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(payload));
}

async function defaultValidateTeam(
  team: unknown
): Promise<ValidationResult<Team>> {
  const teamsModulePath = "../src/types/teams";
  const { TeamSchema } = (await import(
    /* @vite-ignore */ teamsModulePath
  )) as typeof import("../src/types/teams");
  return TeamSchema.safeParse(team);
}

async function defaultValidateMemberFile(
  memberFile: unknown
): Promise<ValidationResult<MemberStrategyFile>> {
  const teamsModulePath = "../src/types/teams";
  const { MemberStrategyFileSchema } = (await import(
    /* @vite-ignore */ teamsModulePath
  )) as typeof import("../src/types/teams");
  return MemberStrategyFileSchema.safeParse(memberFile);
}

function writeJsonAtomically(targetPath: string, data: unknown): void {
  fs.mkdirSync(dirname(targetPath), { recursive: true });
  const tempPath = `${targetPath}.tmp.${process.pid}.${Date.now()}`;
  const serialized = `${JSON.stringify(data, null, 2)}\n`;

  try {
    fs.writeFileSync(tempPath, serialized, "utf8");
    fs.renameSync(tempPath, targetPath);
  } catch (error) {
    try {
      if (fs.existsSync(tempPath)) {
        fs.unlinkSync(tempPath);
      }
    } catch {
      // Ignore cleanup errors so the original write/rename error is preserved.
    }
    throw error;
  }
}

function readTeamsIndex(targetDir: string): TeamSummary[] {
  const indexPath = join(targetDir, "index.json");
  if (!fs.existsSync(indexPath)) {
    return [];
  }
  const raw = JSON.parse(fs.readFileSync(indexPath, "utf8")) as unknown;
  return Array.isArray(raw) ? (raw as TeamSummary[]) : [];
}

function resolveSafeTeamDir(targetDir: string, teamId: string): string | null {
  if (!isSafeTeamId(teamId)) {
    return null;
  }
  const resolvedBase = resolve(targetDir);
  const resolvedTeam = resolve(resolvedBase, teamId);
  return resolvedTeam.startsWith(`${resolvedBase}/`) ? resolvedTeam : null;
}

function listJsonFilesRecursive(dir: string): string[] {
  if (!fs.existsSync(dir)) {
    return [];
  }
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...listJsonFilesRecursive(fullPath));
    } else if (entry.isFile() && entry.name.endsWith(".json")) {
      results.push(fullPath);
    }
  }
  return results;
}

function removeEmptyParentDirs(dir: string, stopAt: string): void {
  let current = resolve(dir);
  const boundary = resolve(stopAt);
  while (current !== boundary && current.startsWith(`${boundary}/`)) {
    if (!fs.existsSync(current) || fs.readdirSync(current).length > 0) {
      break;
    }
    fs.rmdirSync(current);
    current = dirname(current);
  }
}

function buildCleanedStrategies(
  memberStrategies: Record<
    string,
    Team["strategies"] extends
      | Record<string, Record<string, Record<string, infer S>>>
      | undefined
      ? S
      : never
  >
): MemberStrategyFile["strategies"] {
  const cleanedStrategies: MemberStrategyFile["strategies"] = {};
  for (const [enemyName, steps] of Object.entries(memberStrategies)) {
    const cleaned = cleanStrategySteps(steps);
    if (cleaned.length > 0) {
      cleanedStrategies[enemyName] = cleaned;
    }
  }
  return cleanedStrategies;
}

function writeRegionMemberFiles(
  teamDir: string,
  region: string,
  team: Team
): string[] {
  const regionSlug = toTeamDataSlug(region);
  if (!regionSlug) {
    return [];
  }
  const regionPools = team.enemyPools?.[region] ?? {};
  const regionStrategies = team.strategies?.[region] ?? {};
  const members = new Set([
    ...Object.keys(regionPools),
    ...Object.keys(regionStrategies),
  ]);

  const written: string[] = [];
  for (const member of members) {
    const memberSlug = toTeamDataSlug(member);
    const enemyPool = regionPools[member] ?? [];
    const memberStrategies = regionStrategies[member] ?? {};
    const cleanedStrategies = buildCleanedStrategies(memberStrategies);
    if (
      memberSlug &&
      (enemyPool.length > 0 || Object.keys(cleanedStrategies).length > 0)
    ) {
      const filePath = join(teamDir, regionSlug, `${memberSlug}.json`);
      const payload: MemberStrategyFile = {
        enemyPool,
        strategies: cleanedStrategies,
      };
      writeJsonAtomically(filePath, payload);
      written.push(resolve(filePath));
    }
  }
  return written;
}

function writeTeamMemberFiles(teamDir: string, team: Team): void {
  const writtenFiles = new Set<string>();
  const regions = new Set([
    ...Object.keys(team.enemyPools ?? {}),
    ...Object.keys(team.strategies ?? {}),
  ]);

  for (const region of regions) {
    for (const filePath of writeRegionMemberFiles(teamDir, region, team)) {
      writtenFiles.add(filePath);
    }
  }

  for (const existingFile of listJsonFilesRecursive(teamDir)) {
    if (!writtenFiles.has(resolve(existingFile))) {
      fs.unlinkSync(existingFile);
      removeEmptyParentDirs(dirname(existingFile), teamDir);
    }
  }

  if (writtenFiles.size === 0 && fs.existsSync(teamDir)) {
    removeEmptyParentDirs(teamDir, dirname(teamDir));
  }
}

function applyMemberCoverageUpdate(
  existing: TeamSummary,
  target: { region: string; member: string },
  file: MemberStrategyFile,
  filePath: string
): TeamSummary {
  const cleanedStrategies: MemberStrategyFile["strategies"] = {};
  for (const [enemyName, steps] of Object.entries(file.strategies)) {
    const cleaned = cleanStrategySteps(steps);
    if (cleaned.length > 0) {
      cleanedStrategies[enemyName] = cleaned;
    }
  }
  const strategyCount = Object.keys(cleanedStrategies).length;
  const enemyCount = file.enemyPool.length;
  const nextCoverage = structuredClone(existing.coverage ?? {});
  const regionMembers = new Set(nextCoverage[target.region] ?? []);

  if (enemyCount === 0 && strategyCount === 0) {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      removeEmptyParentDirs(dirname(filePath), dirname(dirname(filePath)));
    }
    regionMembers.delete(target.member);
    if (regionMembers.size === 0) {
      delete nextCoverage[target.region];
    } else {
      nextCoverage[target.region] = [...regionMembers].sort((a, b) =>
        a.localeCompare(b)
      );
    }
  } else {
    writeJsonAtomically(filePath, {
      enemyPool: file.enemyPool,
      strategies: cleanedStrategies,
    });
    regionMembers.add(target.member);
    nextCoverage[target.region] = [...regionMembers].sort((a, b) =>
      a.localeCompare(b)
    );
  }

  return {
    ...existing,
    coverage: nextCoverage,
    updatedAt: new Date().toISOString(),
  };
}

async function handleUpsertAction(
  payload: { team?: unknown },
  ctx: MiddlewareRequestContext
): Promise<void> {
  const validation = await ctx.validateTeam(payload.team);
  if (!validation.success) {
    sendJson(ctx.res, 400, {
      error: "Invalid team payload",
      details: validation.error.issues,
    });
    return;
  }

  const team = validation.data;
  const teamDir = resolveSafeTeamDir(ctx.targetDir, team.id);
  if (!teamDir) {
    sendJson(ctx.res, 400, { error: "Invalid team id" });
    return;
  }

  writeTeamMemberFiles(teamDir, team);

  const summary: TeamSummary = {
    ...toTeamSummary(team),
    coverage: computeTeamCoverage(team.enemyPools, team.strategies),
  };

  const index = readTeamsIndex(ctx.targetDir);
  const existingIdx = index.findIndex((entry) => entry.id === team.id);
  if (existingIdx >= 0) {
    index[existingIdx] = summary;
  } else {
    index.push(summary);
  }
  writeJsonAtomically(join(ctx.targetDir, "index.json"), index);
  sendJson(ctx.res, 200, { ok: true, id: team.id });
}

async function handleUpsertMemberAction(
  payload: {
    teamId?: unknown;
    region?: unknown;
    member?: unknown;
    data?: unknown;
  },
  ctx: MiddlewareRequestContext
): Promise<void> {
  const teamId = typeof payload.teamId === "string" ? payload.teamId : "";
  const region = typeof payload.region === "string" ? payload.region : "";
  const member = typeof payload.member === "string" ? payload.member : "";
  const teamDir = resolveSafeTeamDir(ctx.targetDir, teamId);
  const regionSlug = toTeamDataSlug(region);
  const memberSlug = toTeamDataSlug(member);
  if (!(teamDir && regionSlug && memberSlug)) {
    sendJson(ctx.res, 400, {
      error: "Invalid team, region, or member identifier",
    });
    return;
  }

  const validation = await ctx.validateMemberFile(payload.data);
  if (!validation.success) {
    sendJson(ctx.res, 400, {
      error: "Invalid member strategy payload",
      details: validation.error.issues,
    });
    return;
  }

  const index = readTeamsIndex(ctx.targetDir);
  const existingIdx = index.findIndex((entry) => entry.id === teamId);
  const existing = existingIdx >= 0 ? index[existingIdx] : undefined;
  if (!existing) {
    sendJson(ctx.res, 404, { error: `Team not found: ${teamId}` });
    return;
  }

  const filePath = join(teamDir, regionSlug, `${memberSlug}.json`);
  index[existingIdx] = applyMemberCoverageUpdate(
    existing,
    { region, member },
    validation.data,
    filePath
  );
  writeJsonAtomically(join(ctx.targetDir, "index.json"), index);
  sendJson(ctx.res, 200, { ok: true });
}

function handleDeleteAction(
  payload: { teamId?: unknown },
  ctx: MiddlewareRequestContext
): void {
  const teamId = typeof payload.teamId === "string" ? payload.teamId : "";
  const teamDir = resolveSafeTeamDir(ctx.targetDir, teamId);
  if (!teamDir) {
    sendJson(ctx.res, 400, { error: "Invalid team id" });
    return;
  }

  const index = readTeamsIndex(ctx.targetDir);
  const filtered = index.filter((entry) => entry.id !== teamId);
  if (fs.existsSync(teamDir)) {
    fs.rmSync(teamDir, { recursive: true, force: true });
  }
  writeJsonAtomically(join(ctx.targetDir, "index.json"), filtered);
  sendJson(ctx.res, 200, { ok: true });
}

async function handleTeamsPostBody(
  body: string,
  ctx: MiddlewareRequestContext
): Promise<void> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(body);
  } catch {
    sendJson(ctx.res, 400, { error: "Invalid JSON payload" });
    return;
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    sendJson(ctx.res, 400, { error: "Invalid request payload" });
    return;
  }

  const payload = parsed as {
    action?: unknown;
    team?: unknown;
    teamId?: unknown;
    data?: unknown;
  };

  try {
    if (payload.action === "upsert") {
      await handleUpsertAction(payload, ctx);
      return;
    }
    if (payload.action === "upsert-member") {
      await handleUpsertMemberAction(payload, ctx);
      return;
    }
    if (payload.action === "delete") {
      handleDeleteAction(payload, ctx);
      return;
    }
    sendJson(ctx.res, 400, {
      error: "Invalid action. Expected 'upsert', 'upsert-member', or 'delete'.",
    });
  } catch (error) {
    sendJson(ctx.res, 500, {
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
}

function createLocalTeamsMiddleware(options: LocalTeamsMiddlewareOptions = {}) {
  const targetDir = options.targetDir ?? DEFAULT_LOCAL_TEAMS_DIR;
  const validateTeam = options.validateTeam ?? defaultValidateTeam;
  const validateMemberFile =
    options.validateMemberFile ?? defaultValidateMemberFile;
  const maxBodyBytes = options.maxBodyBytes ?? MAX_LOCAL_TEAMS_BODY_BYTES;

  return (
    req: IncomingMessage,
    res: ServerResponse,
    next: LocalTeamsNextFn
  ): void => {
    if (req.method !== "POST") {
      next();
      return;
    }

    const chunks: Buffer[] = [];
    let totalBytes = 0;
    let aborted = false;

    req.on("data", (chunk: Buffer | string) => {
      if (aborted) {
        return;
      }

      const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      totalBytes += buffer.byteLength;

      if (totalBytes > maxBodyBytes) {
        aborted = true;
        chunks.length = 0;
        sendJson(res, 413, { error: "Payload Too Large" });
        if (typeof req.destroy === "function") {
          req.destroy();
        }
        return;
      }

      chunks.push(buffer);
    });

    req.on("end", () => {
      if (aborted) {
        return;
      }

      const body = Buffer.concat(chunks).toString("utf8");
      handleTeamsPostBody(body, {
        targetDir,
        validateTeam,
        validateMemberFile,
        res,
      }).catch((error: unknown) => {
        sendJson(res, 500, {
          error: error instanceof Error ? error.message : "Unknown error",
        });
      });
    });
  };
}

export type {
  LocalTeamsMiddlewareOptions,
  LocalTeamsNextFn,
  ValidateMemberFileFn,
  ValidateTeamFn,
  ValidationResult,
};
export {
  createLocalTeamsMiddleware,
  DEFAULT_LOCAL_TEAMS_DIR,
  MAX_LOCAL_TEAMS_BODY_BYTES,
};
