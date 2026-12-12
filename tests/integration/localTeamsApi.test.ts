import fs from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import os from "node:os";
import path from "node:path";
import { PassThrough } from "node:stream";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { TeamSchema } from "@/types/teams";

import {
  createLocalTeamsMiddleware,
  MAX_LOCAL_TEAMS_BODY_BYTES,
} from "../../scripts/localTeamsMiddleware";

interface MockResponseResult {
  statusCode: number;
  headers: Record<string, string>;
  body: string;
}

function invokeMiddleware(
  middleware: ReturnType<typeof createLocalTeamsMiddleware>,
  options: {
    method: string;
    body?: string | Buffer;
    chunks?: (string | Buffer)[];
  }
): Promise<{ response: MockResponseResult; nextCalled: boolean }> {
  return new Promise((resolve) => {
    const req = new PassThrough() as unknown as IncomingMessage;
    req.method = options.method;

    const headers: Record<string, string> = {};
    let statusCode = 200;
    let body = "";
    let settled = false;

    const finish = (nextCalled: boolean) => {
      if (settled) {
        return;
      }
      settled = true;
      resolve({
        response: { statusCode, headers, body },
        nextCalled,
      });
    };

    const res = {
      get statusCode() {
        return statusCode;
      },
      set statusCode(code: number) {
        statusCode = code;
      },
      setHeader(name: string, value: string | number | readonly string[]) {
        headers[name.toLowerCase()] = String(value);
      },
      end(chunk?: string | Buffer) {
        if (chunk !== undefined) {
          body += Buffer.isBuffer(chunk) ? chunk.toString("utf8") : chunk;
        }
        finish(false);
      },
    } as unknown as ServerResponse;

    const next = vi.fn(() => {
      finish(true);
    });

    middleware(req, res, next);

    if (options.method === "POST") {
      if (options.chunks) {
        for (const chunk of options.chunks) {
          if (req.destroyed) {
            break;
          }
          (req as unknown as PassThrough).write(chunk);
        }
        if (!req.destroyed) {
          (req as unknown as PassThrough).end();
        }
      } else {
        (req as unknown as PassThrough).end(options.body ?? "");
      }
    }
  });
}

describe("localTeamsMiddleware integration", () => {
  let tempDir: string;
  let targetPath: string;
  let middleware: ReturnType<typeof createLocalTeamsMiddleware>;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "pokemmo-local-teams-"));
    targetPath = path.join(tempDir, "eliteFourTeams.json");
    middleware = createLocalTeamsMiddleware({
      targetPath,
      validateTeams: (teams) => z.array(TeamSchema).safeParse(teams),
    });
  });

  afterEach(() => {
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it("writes formatted JSON atomically on valid POST and leaves zero .tmp files", async () => {
    const validTeams = [
      {
        id: "kanto-e4",
        name: "Kanto E4 Rerun",
        region: "Kanto",
        members: [
          {
            name: "Cloyster",
            item: "Choice Scarf",
            ability: "Skill Link",
            nature: "Adamant",
            evs: "252 Atk / 4 Def / 252 Spe",
            ivs: "31/31/31/31/31/31",
            moves: ["Icicle Spear", "Rock Blast", "Shell Smash", "Ice Shard"],
            dexId: 91,
          },
        ],
      },
    ];

    const { response, nextCalled } = await invokeMiddleware(middleware, {
      method: "POST",
      body: JSON.stringify({ teams: validTeams }),
    });

    expect(nextCalled).toBe(false);
    expect(response.statusCode).toBe(200);
    expect(response.headers["content-type"]).toBe("application/json");
    expect(JSON.parse(response.body)).toEqual({ ok: true });

    const written = fs.readFileSync(targetPath, "utf8");
    expect(written).toBe(`${JSON.stringify(validTeams, null, 2)}\n`);

    const filesInDir = fs.readdirSync(tempDir);
    expect(filesInDir).toEqual(["eliteFourTeams.json"]);
    expect(filesInDir.some((file) => file.includes(".tmp."))).toBe(false);
  });

  it("returns 400 with validation details on invalid Zod payload without altering target file", async () => {
    const initialContent = "[]\n";
    fs.writeFileSync(targetPath, initialContent, "utf8");

    const { response, nextCalled } = await invokeMiddleware(middleware, {
      method: "POST",
      body: JSON.stringify({
        teams: [{ name: 123, region: null, members: "not-an-array" }],
      }),
    });

    expect(nextCalled).toBe(false);
    expect(response.statusCode).toBe(400);
    expect(response.headers["content-type"]).toBe("application/json");

    const parsed = JSON.parse(response.body) as {
      error: string;
      details: unknown[];
    };
    expect(parsed.error).toBe("Invalid teams payload");
    expect(Array.isArray(parsed.details)).toBe(true);
    expect(parsed.details.length).toBeGreaterThan(0);

    expect(fs.readFileSync(targetPath, "utf8")).toBe(initialContent);
  });

  it("returns 400 on malformed JSON without altering target file", async () => {
    const initialContent = "[]\n";
    fs.writeFileSync(targetPath, initialContent, "utf8");

    const { response, nextCalled } = await invokeMiddleware(middleware, {
      method: "POST",
      body: "{ invalid json",
    });

    expect(nextCalled).toBe(false);
    expect(response.statusCode).toBe(400);
    expect(response.headers["content-type"]).toBe("application/json");
    expect(JSON.parse(response.body)).toEqual({
      error: "Invalid JSON payload",
    });
    expect(fs.readFileSync(targetPath, "utf8")).toBe(initialContent);
  });

  it("returns 413 when payload exceeds 2 MB without altering target file", async () => {
    const initialContent = "[]\n";
    fs.writeFileSync(targetPath, initialContent, "utf8");

    const oversizedChunk = Buffer.alloc(MAX_LOCAL_TEAMS_BODY_BYTES + 1, "a");

    const { response, nextCalled } = await invokeMiddleware(middleware, {
      method: "POST",
      chunks: [oversizedChunk],
    });

    expect(nextCalled).toBe(false);
    expect(response.statusCode).toBe(413);
    expect(response.headers["content-type"]).toBe("application/json");
    expect(JSON.parse(response.body)).toEqual({ error: "Payload Too Large" });
    expect(fs.readFileSync(targetPath, "utf8")).toBe(initialContent);
  });

  it("calls next() for non-POST requests", async () => {
    const { response, nextCalled } = await invokeMiddleware(middleware, {
      method: "GET",
    });

    expect(nextCalled).toBe(true);
    expect(response.body).toBe("");
    expect(fs.existsSync(targetPath)).toBe(false);
  });
});
