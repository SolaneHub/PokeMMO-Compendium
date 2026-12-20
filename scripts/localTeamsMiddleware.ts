import fs from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { z } from "zod";

const __dirname = dirname(fileURLToPath(import.meta.url));

const MAX_LOCAL_TEAMS_BODY_BYTES = 2 * 1024 * 1024;
const DEFAULT_LOCAL_TEAMS_PATH = resolve(
  __dirname,
  "../public/data/eliteFourTeams.json"
);

type TeamsValidationResult =
  | { success: true; data: unknown }
  | { success: false; error: { issues: unknown[] } };

type ValidateTeamsFn = (
  teams: unknown
) => TeamsValidationResult | Promise<TeamsValidationResult>;

interface LocalTeamsMiddlewareOptions {
  targetPath?: string;
  validateTeams?: ValidateTeamsFn;
  maxBodyBytes?: number;
}

type LocalTeamsNextFn = (err?: unknown) => void;

function sendJson(
  res: ServerResponse,
  statusCode: number,
  payload: Record<string, unknown>
): void {
  res.statusCode = statusCode;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(payload));
}

async function defaultValidateTeams(
  teams: unknown
): Promise<TeamsValidationResult> {
  const teamsModulePath = "../src/types/teams";
  const { TeamSchema } = (await import(
    /* @vite-ignore */ teamsModulePath
  )) as typeof import("../src/types/teams");
  return z.array(TeamSchema).safeParse(teams);
}

function writeJsonAtomically(targetPath: string, data: unknown): void {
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

async function handleTeamsPostBody(
  body: string,
  targetPath: string,
  validateTeams: ValidateTeamsFn,
  res: ServerResponse
): Promise<void> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(body);
  } catch {
    sendJson(res, 400, { error: "Invalid JSON payload" });
    return;
  }

  try {
    const teams =
      parsed && typeof parsed === "object"
        ? (parsed as { teams?: unknown }).teams
        : undefined;
    const validation = await validateTeams(teams);
    if (!validation.success) {
      sendJson(res, 400, {
        error: "Invalid teams payload",
        details: validation.error.issues,
      });
      return;
    }

    writeJsonAtomically(targetPath, validation.data);
    sendJson(res, 200, { ok: true });
  } catch (error) {
    sendJson(res, 500, {
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
}

function createLocalTeamsMiddleware(options: LocalTeamsMiddlewareOptions = {}) {
  const targetPath = options.targetPath ?? DEFAULT_LOCAL_TEAMS_PATH;
  const validateTeams = options.validateTeams ?? defaultValidateTeams;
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
      handleTeamsPostBody(body, targetPath, validateTeams, res).catch(
        (error: unknown) => {
          sendJson(res, 500, {
            error: error instanceof Error ? error.message : "Unknown error",
          });
        }
      );
    });
  };
}

export type {
  LocalTeamsMiddlewareOptions,
  LocalTeamsNextFn,
  TeamsValidationResult,
  ValidateTeamsFn,
};
export {
  createLocalTeamsMiddleware,
  DEFAULT_LOCAL_TEAMS_PATH,
  MAX_LOCAL_TEAMS_BODY_BYTES,
};
