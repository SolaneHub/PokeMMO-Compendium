import { type RenderResult, render as rtlRender } from "@testing-library/react";
import { createElement, type ReactElement } from "react";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";
import { ConfirmationProvider } from "@/context/ConfirmationContext";
import { MovesProvider } from "@/context/MovesContext";
import { PokedexProvider } from "@/context/PokedexContext";
import { ToastProvider } from "@/context/ToastContext";
import { clearQueryCache } from "@/hooks/useDataQuery";
import type { Move, Pokemon } from "@/types/pokemon";
import {
  MemberStrategyFileSchema,
  type Team,
  TeamSchema,
  type TeamSummary,
} from "@/types/teams";
import {
  computeTeamCoverage,
  toTeamDataSlug,
  toTeamSummary,
} from "@/utils/teamDataPaths";

import { createMockMove, createMockPokemon } from "./factories";
import {
  invokeLocalTeamsMiddleware,
  type LocalTeamsMiddlewareHandler,
} from "./localTeamsInvoker";

const mockPokemonList: Pokemon[] = [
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

const mockMovesList: Move[] = [
  createMockMove({ id: 1, name: "Hydro Pump", type: "Water" }),
  createMockMove({ id: 2, name: "Flamethrower", type: "Fire" }),
  createMockMove({ id: 3, name: "Ice Beam", type: "Ice" }),
];

const mockTeamsList: Team[] = [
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
      Kanto: {
        Lorelei: ["Dewgong", "Lapras"],
      },
    },
    strategies: {
      Kanto: {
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
  },
];

interface MockDatabaseOptions {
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

interface NodeFsLike {
  mkdtempSync: (prefix: string) => string;
  mkdirSync: (dirPath: string, options?: { recursive?: boolean }) => void;
  existsSync: (targetPath: string) => boolean;
  writeFileSync: (filePath: string, data: string, encoding: "utf8") => void;
  readFileSync: (filePath: string, encoding: "utf8") => string;
  readdirSync: (dirPath: string) => string[];
  rmSync: (
    targetPath: string,
    options: { recursive: boolean; force: boolean }
  ) => void;
}

interface NodeOsLike {
  tmpdir: () => string;
}

interface NodePathLike {
  join: (...paths: string[]) => string;
  dirname: (filePath: string) => string;
}

interface LocalTeamsMiddlewareModule {
  createLocalTeamsMiddleware: (options: {
    targetDir?: string;
    validateTeam?: (
      team: unknown
    ) =>
      | { success: true; data: Team }
      | { success: false; error: { issues: unknown[] } };
    validateMemberFile?: (file: unknown) =>
      | {
          success: true;
          data: ReturnType<typeof MemberStrategyFileSchema.parse>;
        }
      | { success: false; error: { issues: unknown[] } };
  }) => LocalTeamsMiddlewareHandler;
}

interface TempTeamsRuntime {
  tempDir: string;
  middleware: LocalTeamsMiddlewareHandler;
  fs: NodeFsLike;
  path: NodePathLike;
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

function seedTempTeamsDir(
  fs: NodeFsLike,
  path: NodePathLike,
  tempDir: string,
  initialTeams: Team[]
): void {
  const index: TeamSummary[] = [];
  for (const team of initialTeams) {
    const coverage = computeTeamCoverage(team.enemyPools, team.strategies);
    index.push({ ...toTeamSummary(team), coverage });

    const regions = new Set([
      ...Object.keys(team.enemyPools ?? {}),
      ...Object.keys(team.strategies ?? {}),
    ]);
    for (const region of regions) {
      const regionPools = team.enemyPools?.[region] ?? {};
      const regionStrategies = team.strategies?.[region] ?? {};
      const members = new Set([
        ...Object.keys(regionPools),
        ...Object.keys(regionStrategies),
      ]);
      for (const member of members) {
        const enemyPool = regionPools[member] ?? [];
        const strategies = regionStrategies[member] ?? {};
        const filePath = path.join(
          tempDir,
          team.id,
          toTeamDataSlug(region),
          `${toTeamDataSlug(member)}.json`
        );
        fs.mkdirSync(path.dirname(filePath), { recursive: true });
        fs.writeFileSync(
          filePath,
          `${JSON.stringify({ enemyPool, strategies }, null, 2)}\n`,
          "utf8"
        );
      }
    }
  }
  fs.writeFileSync(
    path.join(tempDir, "index.json"),
    `${JSON.stringify(index, null, 2)}\n`,
    "utf8"
  );
}

async function initTempTeamsRuntime(
  generation: number,
  initialTeams: Team[]
): Promise<TempTeamsRuntime> {
  const fsId = "node:fs";
  const osId = "node:os";
  const pathId = "node:path";
  const middlewareId = "../../scripts/localTeamsMiddleware";

  const [fsMod, osMod, pathMod, middlewareMod] = await Promise.all([
    import(/* @vite-ignore */ fsId) as Promise<{ default: NodeFsLike }>,
    import(/* @vite-ignore */ osId) as Promise<{ default: NodeOsLike }>,
    import(/* @vite-ignore */ pathId) as Promise<{ default: NodePathLike }>,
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

  seedTempTeamsDir(fs, path, tempDir, initialTeams);

  const middleware = middlewareMod.createLocalTeamsMiddleware({
    targetDir: tempDir,
    validateTeam: (team) => TeamSchema.safeParse(team),
    validateMemberFile: (file) => MemberStrategyFileSchema.safeParse(file),
  });

  const runtime: TempTeamsRuntime = {
    tempDir,
    middleware,
    fs,
    path,
  };
  activeRuntime = runtime;
  return runtime;
}

const POKEMON_DATA_PATH_REGEX = /\/data\/pokemon\/(?<id>[^/]+)\.json$/u;
const TEAM_MEMBER_PATH_REGEX =
  /\/data\/teams\/(?<teamId>[^/]+)\/(?<region>[^/]+)\/(?<member>[^/]+)\.json$/u;

function resolveRequestUrl(input: RequestInfo | URL): string {
  if (typeof input === "string") {
    return input;
  }
  if (input instanceof URL) {
    return input.toString();
  }
  return input.url;
}

function resolveRequestBody(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<string> {
  if (typeof init?.body === "string") {
    return Promise.resolve(init.body);
  }
  if (init?.body instanceof Uint8Array || init?.body instanceof ArrayBuffer) {
    return Promise.resolve(new TextDecoder().decode(init.body));
  }
  if (input instanceof Request) {
    return input.clone().text();
  }
  return Promise.resolve("");
}

function failNextFetch(
  pattern: string | RegExp,
  status: number,
  body?: unknown
): void {
  faultQueue.push({ pattern, status, body });
}

async function readMockTempTeamsFile(relPath = "index.json"): Promise<string> {
  if (!runtimeInitPromise) {
    throw new Error(
      "Expected persistToTempFile mock database to be initialized"
    );
  }
  const runtime = await runtimeInitPromise;
  return runtime.fs.readFileSync(
    runtime.path.join(runtime.tempDir, relPath),
    "utf8"
  );
}

async function listMockTempTeamsDir(subPath = ""): Promise<string[]> {
  if (!runtimeInitPromise) {
    throw new Error(
      "Expected persistToTempFile mock database to be initialized"
    );
  }
  const runtime = await runtimeInitPromise;
  const target = subPath
    ? runtime.path.join(runtime.tempDir, subPath)
    : runtime.tempDir;
  return runtime.fs.readdirSync(target);
}

function getFetchCallCount(pattern?: string | RegExp): number {
  if (!pattern) {
    return recordedFetches.length;
  }
  return recordedFetches.filter((entry) =>
    matchesPattern(pattern, entry.pathname, entry.url)
  ).length;
}

function resetMockDatabase(): void {
  setupGeneration += 1;
  faultQueue = [];
  recordedFetches = [];
  cleanupTempDir();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  clearQueryCache();
}

function setupMockDatabase(options: MockDatabaseOptions = {}): void {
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

  const handleLocalTeamsPost = async (
    input: RequestInfo | URL,
    init?: RequestInit
  ): Promise<Response> => {
    if (!runtimeInitPromise) {
      return jsonResponse(
        { error: "Local teams persistence is not enabled" },
        501
      );
    }
    const runtime = await runtimeInitPromise;
    const body = await resolveRequestBody(input, init);
    const { response, nextCalled } = await invokeLocalTeamsMiddleware(
      runtime.middleware,
      { method: "POST", body }
    );
    if (nextCalled) {
      return jsonResponse({ error: "Not Found" }, 404);
    }
    return new Response(response.body, {
      status: response.statusCode,
      headers: response.headers,
    });
  };

  const findInMemoryMemberFile = (
    teamId: string,
    regionSlug: string,
    memberSlug: string
  ): Response => {
    const team = teamsList.find((t) => t.id === teamId);
    if (!team) {
      return jsonResponse({ error: "Not Found" }, 404);
    }
    const regionEntry = Object.entries(team.enemyPools ?? {}).find(
      ([regionKey]) => toTeamDataSlug(regionKey) === regionSlug
    );
    if (!regionEntry) {
      return jsonResponse({ error: "Not Found" }, 404);
    }
    const [region, memberEntries] = regionEntry;
    const memberEntry = Object.entries(memberEntries).find(
      ([memberKey]) => toTeamDataSlug(memberKey) === memberSlug
    );
    if (!memberEntry) {
      return jsonResponse({ error: "Not Found" }, 404);
    }
    const [member, enemyPool] = memberEntry;
    return jsonResponse({
      enemyPool,
      strategies: team.strategies?.[region]?.[member] ?? {},
    });
  };

  const handleGetMemberData = async (
    teamId: string,
    regionSlug: string,
    memberSlug: string
  ): Promise<Response> => {
    if (!runtimeInitPromise) {
      return findInMemoryMemberFile(teamId, regionSlug, memberSlug);
    }
    const runtime = await runtimeInitPromise;
    const fullPath = runtime.path.join(
      runtime.tempDir,
      teamId,
      regionSlug,
      `${memberSlug}.json`
    );
    if (!runtime.fs.existsSync(fullPath)) {
      return jsonResponse({ error: "Not Found" }, 404);
    }
    return new Response(runtime.fs.readFileSync(fullPath, "utf8"), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  };

  const handleGetTeamsIndex = async (): Promise<Response> => {
    if (!runtimeInitPromise) {
      return jsonResponse(teamsList.map((t) => toTeamSummary(t)));
    }
    const runtime = await runtimeInitPromise;
    const raw = runtime.fs.readFileSync(
      runtime.path.join(runtime.tempDir, "index.json"),
      "utf8"
    );
    return new Response(raw, {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  };

  const handleGetData = (pathname: string): Promise<Response | null> => {
    if (pathname.endsWith("/data/pokedex-summary.json")) {
      return Promise.resolve(jsonResponse(pokemonList));
    }
    const rawPokemonId = pathname.match(POKEMON_DATA_PATH_REGEX)?.groups?.[
      "id"
    ];
    if (rawPokemonId) {
      const id = decodeURIComponent(rawPokemonId);
      const found = pokemonList.find(
        (p) => p.id.toString() === id || p.name === id
      );
      return Promise.resolve(
        found ? jsonResponse(found) : jsonResponse({ error: "Not Found" }, 404)
      );
    }
    if (pathname.endsWith("/data/moves.json")) {
      return Promise.resolve(jsonResponse(movesList));
    }
    if (pathname.endsWith("/data/teams/index.json")) {
      return handleGetTeamsIndex();
    }
    const memberMatch = pathname.match(TEAM_MEMBER_PATH_REGEX)?.groups;
    if (
      memberMatch?.["teamId"] &&
      memberMatch["region"] &&
      memberMatch["member"]
    ) {
      return handleGetMemberData(
        memberMatch["teamId"],
        memberMatch["region"],
        memberMatch["member"]
      );
    }
    return Promise.resolve(null);
  };

  const consumeFault = (pathname: string, url: string): Response | null => {
    const faultIndex = faultQueue.findIndex((entry) =>
      matchesPattern(entry.pattern, pathname, url)
    );
    if (faultIndex === -1) {
      return null;
    }
    const [fault] = faultQueue.splice(faultIndex, 1);
    return fault
      ? jsonResponse(
          fault.body ?? { error: `HTTP ${fault.status}` },
          fault.status
        )
      : null;
  };

  const mockFetch: typeof fetch = async (
    input: RequestInfo | URL,
    init?: RequestInit
  ): Promise<Response> => {
    const url = resolveRequestUrl(input);
    const method = (
      init?.method ?? (input instanceof Request ? input.method : "GET")
    ).toUpperCase();
    const { pathname } = new URL(url, "http://localhost");
    recordedFetches.push({ url, pathname, method });

    const faultResponse = consumeFault(pathname, url);
    if (faultResponse) {
      return faultResponse;
    }
    if (method === "POST" && pathname.endsWith("/__local-api/teams")) {
      return handleLocalTeamsPost(input, init);
    }
    if (method === "GET") {
      const dataResponse = await handleGetData(pathname);
      if (dataResponse) {
        return dataResponse;
      }
    }
    return jsonResponse(
      { error: `Unhandled mock fetch: ${method} ${pathname}` },
      404
    );
  };

  vi.stubGlobal("fetch", mockFetch);
}

function renderWithAppProviders(
  ui: ReactElement,
  options?: { route?: string; routes?: ReactElement }
): RenderResult {
  const route = options?.route || "/";
  const content = options?.routes ?? ui;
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
            createElement(ToastProvider, null, content)
          )
        )
      )
    )
  );
}

export type { MockDatabaseOptions };
export {
  failNextFetch,
  getFetchCallCount,
  listMockTempTeamsDir,
  mockMovesList,
  mockPokemonList,
  mockTeamsList,
  readMockTempTeamsFile,
  renderWithAppProviders,
  resetMockDatabase,
  setupMockDatabase,
};
