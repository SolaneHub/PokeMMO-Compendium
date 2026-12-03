import fs from "node:fs";
import path from "node:path";
import { expect, type Page } from "@playwright/test";

export interface MockPokemon {
  id: number;
  dexId: number;
  name: string;
  types: string[];
  obtainable: boolean;
  expType: string;
  catchRate: number;
  genderRatio: number;
  height: number;
  weight: number;
  eggGroups: string[];
  abilities: { main: string[]; hidden: string | null };
  baseStats: {
    hp: number;
    atk: number;
    def: number;
    spa: number;
    spd: number;
    spe: number;
  };
  yields: {
    exp: number;
    evHp: number;
    evAtk: number;
    evDef: number;
    evSpa: number;
    evSpd: number;
    evSpe: number;
  };
  tiers: string[];
  heldItems: { id: number; name: string }[];
  evolutions: {
    id: number;
    name: string;
    type: string;
    val: number;
    itemName?: string;
  }[];
  moves: {
    id: number;
    name: string;
    learnMethod: string;
    level?: number;
  }[];
  locations: unknown[];
}

export const MOCK_POKEMON: MockPokemon[] = [
  {
    id: 1,
    dexId: 1,
    name: "Bulbasaur",
    types: ["Grass", "Poison"],
    obtainable: true,
    expType: "Medium Slow",
    catchRate: 45,
    genderRatio: 31,
    height: 0.7,
    weight: 6.9,
    eggGroups: ["Monster", "Grass"],
    abilities: { main: ["Overgrow"], hidden: "Chlorophyll" },
    baseStats: { hp: 45, atk: 49, def: 49, spa: 65, spd: 65, spe: 45 },
    yields: {
      exp: 64,
      evHp: 0,
      evAtk: 0,
      evDef: 0,
      evSpa: 1,
      evSpd: 0,
      evSpe: 0,
    },
    tiers: ["LC"],
    heldItems: [],
    evolutions: [],
    moves: [],
    locations: [],
  },
  {
    id: 4,
    dexId: 4,
    name: "Charmander",
    types: ["Fire"],
    obtainable: true,
    expType: "Medium Slow",
    catchRate: 45,
    genderRatio: 31,
    height: 0.6,
    weight: 8.5,
    eggGroups: ["Monster", "Dragon"],
    abilities: { main: ["Blaze"], hidden: "Solar Power" },
    baseStats: { hp: 39, atk: 52, def: 43, spa: 60, spd: 50, spe: 65 },
    yields: {
      exp: 62,
      evHp: 0,
      evAtk: 0,
      evDef: 0,
      evSpa: 0,
      evSpd: 0,
      evSpe: 1,
    },
    tiers: ["LC"],
    heldItems: [],
    evolutions: [],
    moves: [],
    locations: [],
  },
  {
    id: 25,
    dexId: 25,
    name: "Pikachu",
    types: ["Electric"],
    obtainable: true,
    expType: "Medium Fast",
    catchRate: 190,
    genderRatio: 127,
    height: 0.4,
    weight: 6.0,
    eggGroups: ["Field", "Fairy"],
    abilities: { main: ["Static"], hidden: "Lightning Rod" },
    baseStats: { hp: 35, atk: 55, def: 40, spa: 50, spd: 50, spe: 90 },
    yields: {
      exp: 112,
      evHp: 0,
      evAtk: 0,
      evDef: 0,
      evSpa: 0,
      evSpd: 0,
      evSpe: 2,
    },
    tiers: ["NU"],
    heldItems: [],
    evolutions: [],
    moves: [],
    locations: [],
  },
];

export interface MockMove {
  id: number;
  name: string;
  type: string;
  category: "Physical" | "Special" | "Status";
  power: number;
  accuracy: number;
  pp: number;
  priority: number;
  targetType: number;
  trueDamage: boolean;
}

export const MOCK_MOVES: MockMove[] = [
  {
    id: 33,
    name: "Tackle",
    type: "Normal",
    category: "Physical",
    power: 40,
    accuracy: 100,
    pp: 35,
    priority: 0,
    targetType: 0,
    trueDamage: false,
  },
  {
    id: 85,
    name: "Thunderbolt",
    type: "Electric",
    category: "Special",
    power: 90,
    accuracy: 100,
    pp: 15,
    priority: 0,
    targetType: 0,
    trueDamage: false,
  },
];

export const MOCK_ELITE_FOUR_TEAM = {
  name: "Kanto Budget Team",
  region: "Kanto",
  status: "approved",
  isPublic: true,
  members: [
    {
      name: "Pikachu",
      item: "Light Ball",
      ability: "Static",
      nature: "Timid",
      evs: "252 SpA / 252 Spe / 4 HP",
      ivs: "31/0/31/31/31/31",
      moves: ["Thunderbolt", "Volt Switch", "Grass Knot", "Protect"],
    },
  ],
  enemyPools: {
    Lorelei: ["Pikachu"],
  },
  strategies: {
    Lorelei: {
      Pikachu: [
        {
          id: "e4-step-1",
          type: "main",
          player: "Lead with Pikachu and use Thunderbolt.",
          warning: "Watch out for priority moves.",
        },
      ],
    },
  },
};

export const MOCK_PENDING_TEAM = {
  ...MOCK_ELITE_FOUR_TEAM,
  name: "Sinnoh Pending Team",
  region: "Sinnoh",
  status: "pending",
  isPublic: false,
};

export const MOCK_BOSS_FIGHT = {
  name: "Cynthia",
  region: "Sinnoh",
  type: "Various",
  teams: {
    "Standard Team": {
      pokemonNames: ["Pikachu"],
      pokemonStrategies: {
        Pikachu: [
          {
            id: "bf-step-1",
            type: "main",
            player: "Set up Light Screen before attacking.",
          },
        ],
      },
    },
  },
};

export const MOCK_RAID = {
  name: "Pikachu",
  stars: 5,
  moves: ["Thunderbolt", "Quick Attack", "Iron Tail", "Thunder Wave"],
  teamStrategies: [
    {
      id: "raid-strat-1",
      label: "Standard 4-Player",
      roles: {
        Attacker: ["Pikachu"],
      },
      recommended: [
        {
          name: "Pikachu",
          item: "Light Ball",
          ability: "Static",
          nature: "Timid",
          evs: "252 SpA / 252 Spe",
          ivs: "31/0/31/31/31/31",
          moves: ["Thunderbolt", "Protect"],
        },
      ],
    },
  ],
  locations: {
    Kanto: {
      area: "Power Plant",
      requirements: null,
    },
  },
  mechanics: {
    ability: "Static",
    notes: "Bring Ground-type coverage.",
  },
};

export const MOCK_PICKUP_REGION = {
  name: "Kanto",
  note: "Best spots for Kanto item farming.",
  locations: [
    {
      name: "Route 1",
      items: {
        Common: ["Potion", "Antidote"],
        Rare: ["Rare Candy"],
      },
    },
  ],
};

export const MOCK_TRAINER_RERUN = {
  intro: {
    title: "Trainer Rerun Guide",
    description: ["Earn Pokéyen efficiently by rebattling trainers."],
  },
  requirements: {
    title: "Requirements",
    items: ["Amulet Coin", "Level 100 Sweeper"],
  },
  tips_tricks: {
    title: "Tips & Tricks",
    items: ["Use Teleport to return to Pokémon Centers quickly."],
  },
  regions: [
    {
      name: "Unova",
      routes: [
        {
          name: "Route 10",
          pp_cost: 4,
          trainers: [{ name: "Ace Trainer", money: 5000 }],
        },
      ],
    },
  ],
};

export type FirestoreValue =
  | { nullValue: null }
  | { booleanValue: boolean }
  | { integerValue: string }
  | { doubleValue: number }
  | { timestampValue: string }
  | { stringValue: string }
  | { arrayValue: { values?: FirestoreValue[] } }
  | { mapValue: { fields?: Record<string, FirestoreValue> } };

export function fromFirestoreValue(value: FirestoreValue): unknown {
  if ("nullValue" in value) return null;
  if ("booleanValue" in value) return value.booleanValue;
  if ("integerValue" in value) return Number(value.integerValue);
  if ("doubleValue" in value) return value.doubleValue;
  if ("timestampValue" in value) return value.timestampValue;
  if ("stringValue" in value) return value.stringValue;
  if ("arrayValue" in value) {
    return (value.arrayValue.values ?? []).map(fromFirestoreValue);
  }
  if ("mapValue" in value) {
    const result: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value.mapValue.fields ?? {})) {
      result[k] = fromFirestoreValue(v);
    }
    return result;
  }
  return null;
}

export function toFirestoreValue(value: unknown): FirestoreValue {
  if (value === null || value === undefined) {
    return { nullValue: null };
  }
  if (typeof value === "boolean") {
    return { booleanValue: value };
  }
  if (typeof value === "number") {
    return Number.isInteger(value)
      ? { integerValue: String(value) }
      : { doubleValue: value };
  }
  if (typeof value === "string") {
    return { stringValue: value };
  }
  if (Array.isArray(value)) {
    return {
      arrayValue:
        value.length > 0 ? { values: value.map(toFirestoreValue) } : {},
    };
  }
  if (typeof value === "object") {
    const fields: Record<string, FirestoreValue> = {};
    for (const [k, v] of Object.entries(value)) {
      if (v !== undefined) {
        fields[k] = toFirestoreValue(v);
      }
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(value) };
}

export function toFirestoreDoc(
  fullDocName: string,
  data: Record<string, unknown>
): Record<string, unknown> {
  const fields: Record<string, FirestoreValue> = {};
  for (const [k, v] of Object.entries(data)) {
    if (v !== undefined) {
      fields[k] = toFirestoreValue(v);
    }
  }
  return {
    name: fullDocName,
    fields,
    createTime: "2026-01-01T00:00:00Z",
    updateTime: "2026-01-01T00:00:00Z",
  };
}

export interface AuthenticatedUserOptions {
  uid: string;
  email?: string;
  displayName?: string;
  isAdmin?: boolean;
  teams?: Record<string, Record<string, unknown>>;
}

export interface AdminTeamStubEntry {
  userId: string;
  id: string;
  data: Record<string, unknown>;
}

export interface NetworkStubOptions {
  /** Collection names for which Firestore requests should return HTTP 500. */
  failCollections?: string[];
  /** Optional authenticated user session and per-user team documents. */
  authenticatedUser?: AuthenticatedUserOptions;
  /** Optional collection-group teams for admin dashboard queries. */
  adminTeams?: AdminTeamStubEntry[];
}

function resolveFirebaseApiKey(): string {
  const envKey = process.env["VITE_FIREBASE_API_KEY"];
  if (envKey) return envKey;
  try {
    const envPath = path.resolve(process.cwd(), ".env");
    const content = fs.readFileSync(envPath, "utf8");
    const match = /^VITE_FIREBASE_API_KEY=(.+)$/m.exec(content);
    if (match?.[1]) {
      return match[1].trim().replace(/^["']|["']$/g, "");
    }
  } catch {
    // Fallback when .env is absent
  }
  return "stub-api-key";
}

function createStubJwt(uid: string, email: string, isAdmin = false): string {
  const encode = (obj: Record<string, unknown>) =>
    Buffer.from(JSON.stringify(obj)).toString("base64url");
  const nowSec = Math.floor(Date.now() / 1000);
  const header = encode({ alg: "none", typ: "JWT" });
  const payload = encode({
    iss: "https://securetoken.google.com/pokemmo-compendium",
    aud: "pokemmo-compendium",
    auth_time: nowSec,
    user_id: uid,
    sub: uid,
    iat: nowSec,
    exp: nowSec + 3600,
    email,
    email_verified: true,
    ...(isAdmin ? { admin: true } : {}),
    firebase: {
      identities: { email: [email] },
      sign_in_provider: "google.com",
    },
  });
  return `${header}.${payload}.stub-signature`;
}

const pageErrorsMap = new WeakMap<Page, string[]>();
const consoleErrorsMap = new WeakMap<Page, string[]>();

export function getPageErrors(page: Page): string[] {
  return pageErrorsMap.get(page) ?? [];
}

export function getConsoleErrors(page: Page): string[] {
  return consoleErrorsMap.get(page) ?? [];
}

export function assertNoRuntimeErrors(page: Page): void {
  const errors = [...getPageErrors(page), ...getConsoleErrors(page)];
  expect(errors, `Unexpected runtime errors: ${errors.join("; ")}`).toEqual([]);
}

const FIRESTORE_DOC_PREFIX =
  "projects/pokemmo-compendium/databases/(default)/documents";

function getDocPrefixFromUrl(url: string): string {
  const match = /\/v1\/(projects\/[^/]+\/databases\/[^/]+\/documents)/.exec(
    url
  );
  return match?.[1] ?? FIRESTORE_DOC_PREFIX;
}

function matchesAnyCollection(
  pathOrUrl: string,
  collections: string[]
): boolean {
  return collections.some(
    (col) =>
      pathOrUrl.includes(`/documents/${col}/`) ||
      pathOrUrl.endsWith(`/documents/${col}`)
  );
}

interface StructuredWhereFilter {
  fieldFilter?: {
    field?: { fieldPath?: string };
    op?: string;
    value?: FirestoreValue;
  };
  compositeFilter?: {
    op?: string;
    filters?: StructuredWhereFilter[];
  };
}

function matchesStructuredWhere(
  data: Record<string, unknown>,
  whereClause?: StructuredWhereFilter
): boolean {
  if (!whereClause) return true;
  if (whereClause.fieldFilter) {
    const fieldPath = whereClause.fieldFilter.field?.fieldPath;
    const op = whereClause.fieldFilter.op;
    const val = whereClause.fieldFilter.value;
    if (fieldPath && op === "EQUAL" && val) {
      return data[fieldPath] === fromFirestoreValue(val);
    }
    return true;
  }
  if (whereClause.compositeFilter?.filters) {
    return whereClause.compositeFilter.filters.every((f) =>
      matchesStructuredWhere(data, f)
    );
  }
  return true;
}

export async function setupNetworkStubs(
  page: Page,
  options: NetworkStubOptions = {}
): Promise<void> {
  const failCollections = options.failCollections ?? [];
  const authenticatedUser = options.authenticatedUser;
  const userTeamsStore = new Map<string, Record<string, unknown>>();
  const adminTeamsStore = new Map<
    string,
    { userId: string; id: string; data: Record<string, unknown> }
  >();
  let pokedexSummaryList: Record<string, unknown>[] = structuredClone(
    MOCK_POKEMON
  ) as unknown as Record<string, unknown>[];
  const pokedexByIdStore = new Map<string, Record<string, unknown>>(
    MOCK_POKEMON.map((p) => [
      String(p.id).padStart(3, "0"),
      structuredClone(p) as unknown as Record<string, unknown>,
    ])
  );
  let movesSummaryList: Record<string, unknown>[] = structuredClone(
    MOCK_MOVES
  ) as unknown as Record<string, unknown>[];
  const movesByIdStore = new Map<string, Record<string, unknown>>(
    MOCK_MOVES.map((m) => [
      String(m.id),
      structuredClone(m) as unknown as Record<string, unknown>,
    ])
  );

  const initialAdminTeams: AdminTeamStubEntry[] =
    options.adminTeams ??
    (authenticatedUser?.isAdmin
      ? [
          {
            userId: "stub-user-1",
            id: "team-pending-1",
            data: structuredClone(MOCK_PENDING_TEAM),
          },
          {
            userId: "stub-user-1",
            id: "team-kanto-1",
            data: structuredClone(MOCK_ELITE_FOUR_TEAM),
          },
        ]
      : [
          {
            userId: "stub-user-1",
            id: "team-kanto-1",
            data: structuredClone(MOCK_ELITE_FOUR_TEAM),
          },
        ]);

  for (const entry of initialAdminTeams) {
    adminTeamsStore.set(`${entry.userId}/${entry.id}`, {
      userId: entry.userId,
      id: entry.id,
      data: structuredClone(entry.data),
    });
  }

  if (authenticatedUser) {
    const initialTeams = authenticatedUser.teams ?? {
      "team-kanto-1": {
        ...MOCK_ELITE_FOUR_TEAM,
        status: "draft",
        isPublic: false,
      },
    };
    for (const [teamId, teamData] of Object.entries(initialTeams)) {
      userTeamsStore.set(teamId, structuredClone(teamData));
    }

    const apiKey = resolveFirebaseApiKey();
    const email =
      authenticatedUser.email ?? `${authenticatedUser.uid}@example.com`;
    const displayName = authenticatedUser.displayName ?? "Test Trainer";
    const stubJwt = createStubJwt(
      authenticatedUser.uid,
      email,
      Boolean(authenticatedUser.isAdmin)
    );
    const expirationTime = Date.now() + 3_600_000;
    const storageKey = `firebase:authUser:${apiKey}:[DEFAULT]`;
    const authUserPayload = {
      uid: authenticatedUser.uid,
      email,
      emailVerified: true,
      displayName,
      isAnonymous: false,
      providerData: [
        {
          providerId: "google.com",
          uid: email,
          displayName,
          email,
          phoneNumber: null,
          photoURL: null,
        },
      ],
      stsTokenManager: {
        refreshToken: "stub-refresh-token",
        accessToken: stubJwt,
        expirationTime,
      },
      createdAt: "1700000000000",
      lastLoginAt: "1700000000000",
      apiKey,
      appName: "[DEFAULT]",
    };

    await page.addInitScript(
      ({ key, value }) => {
        window.localStorage.setItem(key, JSON.stringify(value));
      },
      { key: storageKey, value: authUserPayload }
    );
  }

  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  pageErrorsMap.set(page, pageErrors);
  consoleErrorsMap.set(page, consoleErrors);

  page.on("pageerror", (err) => {
    pageErrors.push(`pageerror: ${err.message}`);
  });
  page.on("console", (msg) => {
    if (msg.type() === "error") {
      const loc = msg.location().url;
      consoleErrors.push(
        loc
          ? `console.error: ${msg.text()} (${loc})`
          : `console.error: ${msg.text()}`
      );
    }
  });

  await page.route("**/firestore.googleapis.com/**", async (route) => {
    const request = route.request();
    const url = request.url();

    const fulfillServerError = async (target: string) => {
      await route.fulfill({
        status: 500,
        contentType: "application/json",
        body: JSON.stringify({
          error: {
            code: 500,
            message: `Simulated 500 error for ${target}`,
            status: "INTERNAL",
          },
        }),
      });
    };

    const resolveDocData = (
      docPath: string
    ): Record<string, unknown> | null => {
      const cleanPath = docPath.split("?")[0] ?? docPath;
      if (cleanPath.endsWith("/documents/pokedex/_summary")) {
        return { pokemonList: pokedexSummaryList };
      }
      if (cleanPath.endsWith("/documents/moves/_summary")) {
        return { moves: movesSummaryList };
      }
      if (cleanPath.endsWith("/documents/trainer_rerun/main")) {
        return { ...MOCK_TRAINER_RERUN };
      }
      if (authenticatedUser) {
        const userTeamMatch = new RegExp(
          `/documents/users/${authenticatedUser.uid}/elite_four_teams/([^/]+)$`
        ).exec(cleanPath);
        if (userTeamMatch?.[1]) {
          const teamData = userTeamsStore.get(userTeamMatch[1]);
          return teamData ? structuredClone(teamData) : null;
        }
      }
      const moveMatch = /\/documents\/moves\/([^/?]+)$/.exec(cleanPath);
      if (moveMatch?.[1]) {
        const found = movesByIdStore.get(moveMatch[1]);
        return found ? structuredClone(found) : null;
      }
      const pokemonMatch = /\/documents\/pokedex\/([^/?]+)$/.exec(cleanPath);
      if (pokemonMatch?.[1]) {
        const paddedId = pokemonMatch[1].padStart(3, "0");
        const found =
          pokedexByIdStore.get(paddedId) ??
          pokedexByIdStore.get(pokemonMatch[1]) ??
          MOCK_POKEMON.find(
            (p) => p.id === Number.parseInt(pokemonMatch[1], 10)
          );
        return found
          ? (structuredClone(found) as Record<string, unknown>)
          : null;
      }
      return null;
    };

    if (url.includes(":batchGet")) {
      const body = request.postDataJSON() as { documents?: string[] } | null;
      const requestedDocs = body?.documents ?? [];

      if (
        failCollections.length > 0 &&
        requestedDocs.some((docName) =>
          matchesAnyCollection(docName, failCollections)
        )
      ) {
        await fulfillServerError(requestedDocs.join(", "));
        return;
      }

      const responseItems = requestedDocs.map((fullDocName) => {
        const docData = resolveDocData(fullDocName);
        if (docData) {
          return {
            found: toFirestoreDoc(fullDocName, docData),
            readTime: "2026-01-01T00:00:00Z",
          };
        }
        return {
          missing: fullDocName,
          readTime: "2026-01-01T00:00:00Z",
        };
      });

      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(responseItems),
      });
      return;
    }

    if (url.includes(":runQuery")) {
      const body = request.postDataJSON() as {
        structuredQuery?: {
          from?: { collectionId?: string; allDescendants?: boolean }[];
          where?: StructuredWhereFilter;
        };
      } | null;
      const collectionId = body?.structuredQuery?.from?.[0]?.collectionId;
      const whereClause = body?.structuredQuery?.where;

      if (collectionId && failCollections.includes(collectionId)) {
        await fulfillServerError(collectionId);
        return;
      }

      const readTime = "2026-01-01T00:00:00Z";
      const docPrefix = getDocPrefixFromUrl(url);
      let queryResults: Record<string, unknown>[] = [];

      if (collectionId === "elite_four_teams") {
        if (
          authenticatedUser &&
          url.includes(`/documents/users/${authenticatedUser.uid}:runQuery`)
        ) {
          queryResults = Array.from(userTeamsStore.entries())
            .filter(([, teamData]) =>
              matchesStructuredWhere(teamData, whereClause)
            )
            .map(([teamId, teamData]) => ({
              document: toFirestoreDoc(
                `${docPrefix}/users/${authenticatedUser.uid}/elite_four_teams/${teamId}`,
                teamData
              ),
              readTime,
            }));
        } else {
          queryResults = Array.from(adminTeamsStore.values())
            .filter((entry) => matchesStructuredWhere(entry.data, whereClause))
            .map((entry) => ({
              document: toFirestoreDoc(
                `${docPrefix}/users/${entry.userId}/elite_four_teams/${entry.id}`,
                entry.data
              ),
              readTime,
            }));
        }
      } else if (collectionId === "boss_fights") {
        queryResults = [
          {
            document: toFirestoreDoc(
              `${docPrefix}/boss_fights/cynthia-sinnoh`,
              MOCK_BOSS_FIGHT
            ),
            readTime,
          },
        ];
      } else if (collectionId === "raids") {
        queryResults = [
          {
            document: toFirestoreDoc(
              `${docPrefix}/raids/pikachu-raid`,
              MOCK_RAID
            ),
            readTime,
          },
        ];
      } else if (collectionId === "pickup") {
        queryResults = [
          {
            document: toFirestoreDoc(
              `${docPrefix}/pickup/kanto`,
              MOCK_PICKUP_REGION
            ),
            readTime,
          },
        ];
      } else if (collectionId === "pokedex") {
        queryResults = MOCK_POKEMON.map((p) => ({
          document: toFirestoreDoc(
            `${docPrefix}/pokedex/${String(p.id).padStart(3, "0")}`,
            p as unknown as Record<string, unknown>
          ),
          readTime,
        }));
      }

      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(queryResults),
      });
      return;
    }

    if (
      failCollections.length > 0 &&
      matchesAnyCollection(url, failCollections)
    ) {
      await fulfillServerError(url);
      return;
    }

    if (authenticatedUser && request.method() === "PATCH") {
      const cleanUrl = url.split("?")[0] ?? url;
      const body = request.postDataJSON() as {
        fields?: Record<string, FirestoreValue>;
      } | null;
      const updates: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(body?.fields ?? {})) {
        updates[k] = fromFirestoreValue(v);
      }
      const projectPathMatch = /\/v1\/(projects\/[^?]+)/.exec(url);

      const teamPatchMatch =
        /\/documents\/users\/([^/]+)\/elite_four_teams\/([^/]+)$/.exec(
          cleanUrl
        );
      if (teamPatchMatch?.[1] && teamPatchMatch?.[2]) {
        const teamUserId = teamPatchMatch[1];
        const teamId = teamPatchMatch[2];
        const storeKey = `${teamUserId}/${teamId}`;
        const existingAdminEntry = adminTeamsStore.get(storeKey);
        const existingUserTeam =
          teamUserId === authenticatedUser.uid
            ? userTeamsStore.get(teamId)
            : undefined;
        const merged = {
          ...(existingAdminEntry?.data ?? existingUserTeam ?? {}),
          ...updates,
        };

        if (existingAdminEntry) {
          adminTeamsStore.set(storeKey, {
            userId: teamUserId,
            id: teamId,
            data: merged,
          });
        }
        if (teamUserId === authenticatedUser.uid) {
          userTeamsStore.set(teamId, merged);
        }

        const fullDocName =
          projectPathMatch?.[1] ??
          `${FIRESTORE_DOC_PREFIX}/users/${teamUserId}/elite_four_teams/${teamId}`;
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(toFirestoreDoc(fullDocName, merged)),
        });
        return;
      }

      const pokedexPatchMatch = /\/documents\/pokedex\/([^/]+)$/.exec(cleanUrl);
      if (pokedexPatchMatch?.[1]) {
        const docId = pokedexPatchMatch[1];
        if (docId === "_summary" && Array.isArray(updates["pokemonList"])) {
          pokedexSummaryList = updates["pokemonList"] as Record<
            string,
            unknown
          >[];
        } else {
          pokedexByIdStore.set(docId, updates);
        }
        const fullDocName =
          projectPathMatch?.[1] ?? `${FIRESTORE_DOC_PREFIX}/pokedex/${docId}`;
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(toFirestoreDoc(fullDocName, updates)),
        });
        return;
      }

      const movesPatchMatch = /\/documents\/moves\/([^/]+)$/.exec(cleanUrl);
      if (movesPatchMatch?.[1]) {
        const docId = movesPatchMatch[1];
        if (docId === "_summary" && Array.isArray(updates["moves"])) {
          movesSummaryList = updates["moves"] as Record<string, unknown>[];
        } else {
          movesByIdStore.set(docId, updates);
        }
        const fullDocName =
          projectPathMatch?.[1] ?? `${FIRESTORE_DOC_PREFIX}/moves/${docId}`;
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(toFirestoreDoc(fullDocName, updates)),
        });
        return;
      }
    }

    const docData = resolveDocData(url);
    if (docData) {
      const projectPathMatch = /\/v1\/(projects\/[^?]+)/.exec(url);
      const fullDocName =
        projectPathMatch?.[1] ?? `${FIRESTORE_DOC_PREFIX}/pokedex/_summary`;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(toFirestoreDoc(fullDocName, docData)),
      });
      return;
    }

    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ documents: [] }),
    });
  });

  await page.route("**/identitytoolkit.googleapis.com/**", async (route) => {
    const url = route.request().url();
    if (url.includes("accounts:lookup")) {
      const users = authenticatedUser
        ? [
            {
              localId: authenticatedUser.uid,
              email:
                authenticatedUser.email ??
                `${authenticatedUser.uid}@example.com`,
              displayName: authenticatedUser.displayName ?? "Test Trainer",
              emailVerified: true,
              ...(authenticatedUser.isAdmin
                ? { customAttributes: JSON.stringify({ admin: true }) }
                : {}),
              providerUserInfo: [
                {
                  providerId: "google.com",
                  federatedId:
                    authenticatedUser.email ??
                    `${authenticatedUser.uid}@example.com`,
                  email:
                    authenticatedUser.email ??
                    `${authenticatedUser.uid}@example.com`,
                  displayName: authenticatedUser.displayName ?? "Test Trainer",
                },
              ],
            },
          ]
        : [];
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          kind: "identitytoolkit#GetAccountInfoResponse",
          users,
        }),
      });
      return;
    }

    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({}),
    });
  });

  await page.route("**/securetoken.googleapis.com/**", async (route) => {
    if (authenticatedUser) {
      const email =
        authenticatedUser.email ?? `${authenticatedUser.uid}@example.com`;
      const stubJwt = createStubJwt(
        authenticatedUser.uid,
        email,
        Boolean(authenticatedUser.isAdmin)
      );
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          access_token: stubJwt,
          expires_in: "3600",
          token_type: "Bearer",
          refresh_token: "stub-refresh-token",
          id_token: stubJwt,
          user_id: authenticatedUser.uid,
          project_id: "pokemmo-compendium",
        }),
      });
      return;
    }

    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({}),
    });
  });

  await page.route(
    "**/{firebaseinstallations,www}.googleapis.com/**",
    async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({}),
      });
    }
  );

  const fulfillPlaceholderSvg = async (
    route: Parameters<Parameters<Page["route"]>[1]>[0]
  ) => {
    await route.fulfill({
      status: 200,
      contentType: "image/svg+xml",
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>',
    });
  };

  await page.route(
    "https://raw.githubusercontent.com/**",
    fulfillPlaceholderSvg
  );
  await page.route(
    "https://archives.bulbagarden.net/**",
    fulfillPlaceholderSvg
  );
  await page.route("https://img.pokemondb.net/**", fulfillPlaceholderSvg);
  await page.route("https://placehold.co/**", fulfillPlaceholderSvg);
}

export async function assertNoHorizontalOverflow(page: Page): Promise<void> {
  const hasOverflow = await page.evaluate(() => {
    return (
      document.documentElement.scrollWidth >
      document.documentElement.clientWidth
    );
  });
  expect(hasOverflow).toBe(false);
}
