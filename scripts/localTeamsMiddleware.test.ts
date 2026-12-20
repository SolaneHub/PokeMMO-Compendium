import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { invokeLocalTeamsMiddleware } from "@tests/harness/localTeamsInvoker";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { z } from "zod";

import {
  MemberStrategyFileSchema,
  TeamSchema,
  TeamSummarySchema,
} from "@/types/teams";

import {
  createLocalTeamsMiddleware,
  MAX_LOCAL_TEAMS_BODY_BYTES,
} from "./localTeamsMiddleware";

describe("localTeamsMiddleware integration", () => {
  let tempDir: string;
  let middleware: ReturnType<typeof createLocalTeamsMiddleware>;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "pokemmo-local-teams-"));
    middleware = createLocalTeamsMiddleware({
      targetDir: tempDir,
      validateTeam: (team) => TeamSchema.safeParse(team),
      validateMemberFile: (file) => MemberStrategyFileSchema.safeParse(file),
    });
  });

  afterEach(() => {
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it("writes index.json and split member strategy files atomically on valid upsert", async () => {
    const team = {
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
      enemyPools: {
        Kanto: { Bruno: ["Onix"] },
        Johto: { Bruno: ["Hitmontop"] },
      },
      strategies: {
        Kanto: {
          Bruno: {
            Onix: [
              {
                id: "kanto-step-1",
                type: "main",
                player: "Use Icicle Spear.",
                variations: [],
              },
            ],
          },
        },
        Johto: {
          Bruno: {
            Hitmontop: [
              {
                id: "johto-step-1",
                type: "main",
                player: "Use Shell Smash.",
                variations: [],
              },
            ],
          },
        },
      },
    };

    const { response, nextCalled } = await invokeLocalTeamsMiddleware(
      middleware,
      {
        method: "POST",
        body: JSON.stringify({ action: "upsert", team }),
      }
    );

    expect(nextCalled).toBe(false);
    expect(response.statusCode).toBe(200);
    expect(JSON.parse(response.body)).toEqual({ ok: true, id: "kanto-e4" });

    const indexParsed = z
      .array(TeamSummarySchema)
      .parse(
        JSON.parse(fs.readFileSync(path.join(tempDir, "index.json"), "utf8"))
      );
    expect(indexParsed).toHaveLength(1);
    expect(indexParsed[0]?.coverage).toEqual({
      Johto: ["Bruno"],
      Kanto: ["Bruno"],
    });

    const kantoBruno = MemberStrategyFileSchema.parse(
      JSON.parse(
        fs.readFileSync(
          path.join(tempDir, "kanto-e4", "kanto", "bruno.json"),
          "utf8"
        )
      )
    );
    const johtoBruno = MemberStrategyFileSchema.parse(
      JSON.parse(
        fs.readFileSync(
          path.join(tempDir, "kanto-e4", "johto", "bruno.json"),
          "utf8"
        )
      )
    );
    expect(kantoBruno.enemyPool).toEqual(["Onix"]);
    expect(johtoBruno.enemyPool).toEqual(["Hitmontop"]);
  });

  it("supports single-member upsert-member without rewriting other trainer files", async () => {
    const team = {
      id: "team-a",
      name: "Team A",
      region: null,
      members: [null, null, null, null, null, null],
    };
    await invokeLocalTeamsMiddleware(middleware, {
      method: "POST",
      body: JSON.stringify({ action: "upsert", team }),
    });

    const { response } = await invokeLocalTeamsMiddleware(middleware, {
      method: "POST",
      body: JSON.stringify({
        action: "upsert-member",
        teamId: "team-a",
        region: "Kanto",
        member: "Lorelei",
        data: {
          enemyPool: ["Dewgong"],
          strategies: {
            Dewgong: [
              { id: "s1", type: "main", player: "Attack", variations: [] },
            ],
          },
        },
      }),
    });
    expect(response.statusCode).toBe(200);

    const loreleiOnDisk = MemberStrategyFileSchema.parse(
      JSON.parse(
        fs.readFileSync(
          path.join(tempDir, "team-a", "kanto", "lorelei.json"),
          "utf8"
        )
      )
    );
    // Redundant fields (id, type, empty variations) must be stripped on disk
    expect(loreleiOnDisk).toEqual({
      enemyPool: ["Dewgong"],
      strategies: { Dewgong: [{ player: "Attack" }] },
    });

    const index = z
      .array(TeamSummarySchema)
      .parse(
        JSON.parse(fs.readFileSync(path.join(tempDir, "index.json"), "utf8"))
      );
    expect(index[0]?.coverage).toEqual({
      Kanto: ["Lorelei"],
    });
  });

  it("deletes team directory and index entry on delete action", async () => {
    const team = {
      id: "to-delete",
      name: "To Delete",
      region: "Kanto",
      members: [null, null, null, null, null, null],
      enemyPools: { Kanto: { Lorelei: ["Dewgong"] } },
      strategies: { Kanto: { Lorelei: {} } },
    };
    await invokeLocalTeamsMiddleware(middleware, {
      method: "POST",
      body: JSON.stringify({ action: "upsert", team }),
    });
    expect(fs.existsSync(path.join(tempDir, "to-delete"))).toBe(true);

    const { response } = await invokeLocalTeamsMiddleware(middleware, {
      method: "POST",
      body: JSON.stringify({ action: "delete", teamId: "to-delete" }),
    });
    expect(response.statusCode).toBe(200);
    expect(fs.existsSync(path.join(tempDir, "to-delete"))).toBe(false);
    expect(
      JSON.parse(fs.readFileSync(path.join(tempDir, "index.json"), "utf8"))
    ).toEqual([]);
  });

  it("rejects path traversal team ids with 400", async () => {
    const { response } = await invokeLocalTeamsMiddleware(middleware, {
      method: "POST",
      body: JSON.stringify({ action: "delete", teamId: "../escape" }),
    });
    expect(response.statusCode).toBe(400);
  });

  it("returns 400 with validation details on invalid Zod payload", async () => {
    const { response } = await invokeLocalTeamsMiddleware(middleware, {
      method: "POST",
      body: JSON.stringify({
        action: "upsert",
        team: { name: 123, region: null, members: "not-an-array" },
      }),
    });

    expect(response.statusCode).toBe(400);
    const parsed = JSON.parse(response.body) as {
      error: string;
      details: unknown[];
    };
    expect(parsed.error).toBe("Invalid team payload");
    expect(parsed.details.length).toBeGreaterThan(0);
  });

  it("returns 400 on malformed JSON", async () => {
    const { response } = await invokeLocalTeamsMiddleware(middleware, {
      method: "POST",
      body: "{ invalid json",
    });

    expect(response.statusCode).toBe(400);
    expect(JSON.parse(response.body)).toEqual({
      error: "Invalid JSON payload",
    });
  });

  it("returns 413 when payload exceeds 2 MB", async () => {
    const oversizedChunk = Buffer.alloc(MAX_LOCAL_TEAMS_BODY_BYTES + 1, "a");

    const { response } = await invokeLocalTeamsMiddleware(middleware, {
      method: "POST",
      chunks: [oversizedChunk],
    });

    expect(response.statusCode).toBe(413);
    expect(JSON.parse(response.body)).toEqual({ error: "Payload Too Large" });
  });

  it("calls next() for non-POST requests", async () => {
    const { response, nextCalled } = await invokeLocalTeamsMiddleware(
      middleware,
      { method: "GET" }
    );

    expect(nextCalled).toBe(true);
    expect(response.body).toBe("");
  });
});
