import { type RenderResult, render as rtlRender } from "@testing-library/react";
import { createElement, type ReactElement } from "react";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";
import { z } from "zod";
import { ConfirmationProvider } from "@/context/ConfirmationContext";
import { MovesProvider } from "@/context/MovesContext";
import { PokedexProvider } from "@/context/PokedexContext";
import { ToastProvider } from "@/context/ToastContext";
import { clearQueryCache } from "@/hooks/useDataQuery";
import type { Move, Pokemon } from "@/types/pokemon";
import { type Team, TeamSchema } from "@/types/teams";

import { createMockMove, createMockPokemon } from "./factories";

export const mockPokemonList: Pokemon[] = [
  createMockPokemon({
    id: 6,
    dexId: 6,
    name: "Charizard",
    types: ["Fire", "Flying"],
    catchRate: 45,
    baseStats: { hp: 78, atk: 84, def: 78, spa: 109, spd: 85, spe: 100 },
  }),
  createMockPokemon({
    id: 87,
    dexId: 87,
    name: "Dewgong",
    types: ["Water", "Ice"],
    catchRate: 75,
    baseStats: { hp: 90, atk: 70, def: 80, spa: 70, spd: 95, spe: 70 },
  }),
  createMockPokemon({
    id: 131,
    dexId: 131,
    name: "Lapras",
    types: ["Water", "Ice"],
    catchRate: 45,
    abilities: { main: ["Water Absorb", "Shell Armor"], hidden: "Hydration" },
    baseStats: { hp: 130, atk: 85, def: 80, spa: 85, spd: 95, spe: 60 },
    moves: [
      {
        id: 1,
        name: "Hydro Pump",
        learnMethod: "level",
        level: 40,
      },
      {
        id: 3,
        name: "Ice Beam",
        learnMethod: "level",
        level: 32,
      },
    ],
    locations: [
      {
        region: "Kanto",
        location: "Icefall Cave",
        type: "Surf",
        minLevel: 25,
        maxLevel: 35,
        season: "All",
        rarityMorning: "Rare",
        rarityDay: "Rare",
        rarityNight: "Rare",
      },
    ],
  }),
];

export const mockMovesList: Move[] = [
  createMockMove({ id: 1, name: "Hydro Pump", type: "Water" }),
  createMockMove({ id: 2, name: "Flamethrower", type: "Fire" }),
  createMockMove({ id: 3, name: "Ice Beam", type: "Ice" }),
];

export const mockTeamsList: Team[] = [
  {
    id: "team-kanto-elite4-lorelei",
    name: "Kanto E4 Speed Clear (Lorelei Counter)",
    region: "Kanto",
    members: [
      {
        name: "Charizard",
        item: "Choice Specs",
        ability: "Solar Power",
        nature: "Timid",
        evs: "252 SpA / 4 SpD / 252 Spe",
        ivs: "31/0/31/31/31/31",
        moves: ["Flamethrower"],
      },
      null,
      null,
      null,
      null,
      null,
    ],
    enemyPools: {
      Lorelei: ["Dewgong", "Lapras"],
    },
    strategies: {
      Lorelei: {
        Dewgong: [
          {
            id: "step-1",
            type: "main",
            player: "Lead with Cloyster and use Shell Smash.",
            warning: "Watch out for Dewgong.",
            variations: [
              {
                name: "Opponent uses Surf",
                type: "step",
                steps: [
                  {
                    id: "step-1-var-1",
                    type: "main",
                    player: "Use Rock Blast to knock out Dewgong.",
                    variations: [],
                  },
                ],
              },
            ],
          },
        ],
      },
    },
  },
];

export interface MockDatabaseOptions {
  pokemon?: Pokemon[];
  moves?: Move[];
  teams?: Team[];
  persistToTempFile?: boolean;
}

interface FetchFault {
  pattern: string | RegExp;
  status: number;
  body?: unknown;
}

interface RecordedFetch {
  url: string;
  pathname: string;
  method: string;
}

interface MockResponseResult {
  statusCode: number;
  headers: Record<string, string>;
  body: string;
}

interface NodeFsLike {
  mkdtempSync(prefix: string): string;
  writeFileSync(filePath: string, data: string, encoding: "utf8"): void;
  readFileSync(filePath: string, encoding: "utf8"): string;
  readdirSync(dirPath: string): string[];
  rmSync(
    targetPath: string,
    options: { recursive: boolean; force: boolean }
  ): void;
}

interface NodeOsLike {
  tmpdir(): string;
}

interface NodePathLike {
  join(...paths: string[]): string;
  dirname(filePath: string): string;
}

interface PassThroughLike {
  method?: string;
  end(data?: string): void;
}

interface NodeStreamLike {
  PassThrough: new () => PassThroughLike;
}

type LocalTeamsMiddlewareHandler = (
  req: unknown,
  res: unknown,
  next: (err?: unknown) => void
) => void;

interface LocalTeamsMiddlewareModule {
  createLocalTeamsMiddleware(options: {
    targetPath?: string;
    validateTeams?: (
      teams: unknown
    ) =>
      | { success: true; data: unknown }
      | { success: false; error: { issues: unknown[] } };
  }): LocalTeamsMiddlewareHandler;
}

interface TempTeamsRuntime {
  tempDir: string;
  tempTeamsPath: string;
  middleware: LocalTeamsMiddlewareHandler;
  fs: NodeFsLike;
  path: NodePathLike;
  PassThrough: new () => PassThroughLike;
}

let setupGeneration = 0;
let activeRuntime: TempTeamsRuntime | null = null;
let runtimeInitPromise: Promise<TempTeamsRuntime> | null = null;
let faultQueue: FetchFault[] = [];
let recordedFetches: RecordedFetch[] = [];

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function matchesPattern(
  pattern: string | RegExp,
  pathname: string,
  url: string
): boolean {
  if (typeof pattern === "string") {
    return pathname.includes(pattern) || url.includes(pattern);
  }
  return pattern.test(pathname) || pattern.test(url);
}

function cleanupTempDir(): void {
  if (activeRuntime) {
    activeRuntime.fs.rmSync(activeRuntime.tempDir, {
      recursive: true,
      force: true,
    });
    activeRuntime = null;
  }
  runtimeInitPromise = null;
}

async function initTempTeamsRuntime(
  generation: number,
  initialTeams: Team[]
): Promise<TempTeamsRuntime> {
  const fsId = "node:fs";
  const osId = "node:os";
  const pathId = "node:path";
  const streamId = "node:stream";
  const middlewareId = "../../scripts/localTeamsMiddleware";

  const [fsMod, osMod, pathMod, streamMod, middlewareMod] = await Promise.all([
    import(/* @vite-ignore */ fsId) as Promise<{ default: NodeFsLike }>,
    import(/* @vite-ignore */ osId) as Promise<{ default: NodeOsLike }>,
    import(/* @vite-ignore */ pathId) as Promise<{ default: NodePathLike }>,
    import(/* @vite-ignore */ streamId) as Promise<NodeStreamLike>,
    vi.importActual<LocalTeamsMiddlewareModule>(middlewareId),
  ]);

  const fs = fsMod.default;
  const os = osMod.default;
  const path = pathMod.default;
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "pokemmo-mock-teams-"));

  if (generation !== setupGeneration) {
    fs.rmSync(tempDir, { recursive: true, force: true });
    throw new Error("Mock database was reset during temp dir initialization");
  }

  const tempTeamsPath = path.join(tempDir, "eliteFourTeams.json");
  fs.writeFileSync(
    tempTeamsPath,
    `${JSON.stringify(initialTeams, null, 2)}\n`,
    "utf8"
  );

  const middleware = middlewareMod.createLocalTeamsMiddleware({
    targetPath: tempTeamsPath,
    validateTeams: (teams) => z.array(TeamSchema).safeParse(teams),
  });

  const runtime: TempTeamsRuntime = {
    tempDir,
    tempTeamsPath,
    middleware,
    fs,
    path,
    PassThrough: streamMod.PassThrough,
  };
  activeRuntime = runtime;
  return runtime;
}

function invokeLocalTeamsMiddleware(
  runtime: TempTeamsRuntime,
  options: { method: string; body?: string }
): Promise<{ response: MockResponseResult; nextCalled: boolean }> {
  return new Promise((resolve) => {
    const req = new runtime.PassThrough();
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
      end(chunk?: string | Uint8Array) {
        if (chunk !== undefined) {
          body +=
            typeof chunk === "string" ? chunk : new TextDecoder().decode(chunk);
        }
        finish(false);
      },
    };

    const next = () => {
      finish(true);
    };

    runtime.middleware(req, res, next);

    if (options.method === "POST") {
      req.end(options.body ?? "");
    }
  });
}

async function resolveRequestBody(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<string> {
  if (typeof init?.body === "string") {
    return init.body;
  }
  if (init?.body instanceof Uint8Array || init?.body instanceof ArrayBuffer) {
    return new TextDecoder().decode(init.body);
  }
  if (input instanceof Request) {
    return input.clone().text();
  }
  return "";
}

export function failNextFetch(
  pattern: string | RegExp,
  status: number,
  body?: unknown
): void {
  faultQueue.push({ pattern, status, body });
}

export async function readMockTempTeamsFile(): Promise<string> {
  if (!runtimeInitPromise) {
    throw new Error(
      "Expected persistToTempFile mock database to be initialized"
    );
  }
  const runtime = await runtimeInitPromise;
  return runtime.fs.readFileSync(runtime.tempTeamsPath, "utf8");
}

export async function listMockTempTeamsDir(): Promise<string[]> {
  if (!runtimeInitPromise) {
    throw new Error(
      "Expected persistToTempFile mock database to be initialized"
    );
  }
  const runtime = await runtimeInitPromise;
  return runtime.fs.readdirSync(runtime.tempDir);
}

export function getFetchCallCount(pattern?: string | RegExp): number {
  if (!pattern) {
    return recordedFetches.length;
  }
  return recordedFetches.filter((entry) =>
    matchesPattern(pattern, entry.pathname, entry.url)
  ).length;
}

export function resetMockDatabase(): void {
  setupGeneration += 1;
  faultQueue = [];
  recordedFetches = [];
  cleanupTempDir();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  clearQueryCache();
}

export function setupMockDatabase(options: MockDatabaseOptions = {}): void {
  setupGeneration += 1;
  const currentGeneration = setupGeneration;
  cleanupTempDir();
  faultQueue = [];
  recordedFetches = [];

  const pokemonList = structuredClone(options.pokemon ?? mockPokemonList);
  const movesList = structuredClone(options.moves ?? mockMovesList);
  const teamsList = structuredClone(options.teams ?? mockTeamsList);

  if (options.persistToTempFile) {
    runtimeInitPromise = initTempTeamsRuntime(currentGeneration, teamsList);
  }

  const mockFetch: typeof fetch = async (
    input: RequestInfo | URL,
    init?: RequestInit
  ): Promise<Response> => {
    const url =
      typeof input === "string"
        ? input
        : input instanceof URL
          ? input.toString()
          : input.url;
    const method = (
      init?.method ?? (input instanceof Request ? input.method : "GET")
    ).toUpperCase();
    const pathname = new URL(url, "http://localhost").pathname;

    recordedFetches.push({ url, pathname, method });

    const faultIndex = faultQueue.findIndex((fault) =>
      matchesPattern(fault.pattern, pathname, url)
    );
    if (faultIndex !== -1) {
      const [fault] = faultQueue.splice(faultIndex, 1);
      if (fault) {
        return jsonResponse(
          fault.body ?? { error: `HTTP ${fault.status}` },
          fault.status
        );
      }
    }

    if (method === "POST" && pathname.endsWith("/__local-api/teams")) {
      if (!runtimeInitPromise) {
        return jsonResponse(
          { error: "Local teams persistence is not enabled" },
          501
        );
      }
      const runtime = await runtimeInitPromise;
      const body = await resolveRequestBody(input, init);
      const { response, nextCalled } = await invokeLocalTeamsMiddleware(
        runtime,
        { method: "POST", body }
      );
      if (nextCalled) {
        return jsonResponse({ error: "Not Found" }, 404);
      }
      return new Response(response.body, {
        status: response.statusCode,
        headers: response.headers,
      });
    }

    if (method === "GET" && pathname.endsWith("/data/pokedex-summary.json")) {
      return jsonResponse(pokemonList);
    }

    const pokemonMatch =
      method === "GET"
        ? pathname.match(/\/data\/pokemon\/([^/]+)\.json$/)
        : null;
    if (pokemonMatch?.[1]) {
      const id = decodeURIComponent(pokemonMatch[1]);
      const found = pokemonList.find(
        (p) => p.id.toString() === id || p.name === id
      );
      if (!found) {
        return jsonResponse({ error: "Not Found" }, 404);
      }
      return jsonResponse(found);
    }

    if (method === "GET" && pathname.endsWith("/data/moves.json")) {
      return jsonResponse(movesList);
    }

    if (method === "GET" && pathname.endsWith("/data/eliteFourTeams.json")) {
      if (runtimeInitPromise) {
        const runtime = await runtimeInitPromise;
        const raw = runtime.fs.readFileSync(runtime.tempTeamsPath, "utf8");
        return new Response(raw, {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      return jsonResponse(teamsList);
    }

    return jsonResponse(
      { error: `Unhandled mock fetch: ${method} ${pathname}` },
      404
    );
  };

  vi.stubGlobal("fetch", mockFetch);
}

export function renderWithAppProviders(
  ui: ReactElement,
  options?: { route?: string }
): RenderResult {
  const route = options?.route || "/";
  return rtlRender(
    createElement(
      MemoryRouter,
      { initialEntries: [route] },
      createElement(
        PokedexProvider,
        null,
        createElement(
          MovesProvider,
          null,
          createElement(
            ConfirmationProvider,
            null,
            createElement(ToastProvider, null, ui)
          )
        )
      )
    )
  );
}
