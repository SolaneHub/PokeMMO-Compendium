import { vi } from "vitest";

import type { MoveMaster, Pokemon } from "@/types/pokemon";
import { MoveMasterSchema, PokemonSchema } from "@/types/pokemon";
import type { StrategyStep } from "@/types/strategy";
import { StrategyStepSchema } from "@/types/strategy";
import type { Team } from "@/types/teams";
import { TeamSchema } from "@/types/teams";

/**
 * 5 Realistic Pokemon entries conforming to PokemonSchema
 */
export const mockPokemonList: Pokemon[] = [
  PokemonSchema.parse({
    id: 87,
    dexId: 87,
    name: "Dewgong",
    types: ["Water", "Ice"],
    obtainable: true,
    expType: "Medium Fast",
    catchRate: 75,
    genderRatio: 127,
    height: 17,
    weight: 1200,
    eggGroups: ["Water A", "Field"],
    heldItems: [{ id: 5153, name: "Aspear Berry" }],
    abilities: {
      main: ["Thick Fat", "Hydration"],
      hidden: "Ice Body",
    },
    baseStats: {
      hp: 90,
      atk: 70,
      def: 80,
      spa: 70,
      spd: 95,
      spe: 70,
    },
    yields: {
      exp: 166,
      evHp: 0,
      evAtk: 0,
      evDef: 0,
      evSpa: 0,
      evSpd: 2,
      evSpe: 0,
    },
    tiers: ["Untiered"],
    moves: [
      { id: 58, name: "Ice Beam", learnMethod: "TM" },
      { id: 57, name: "Surf", learnMethod: "TM" },
      { id: 329, name: "Sheer Cold", learnMethod: "level", level: 65 },
      { id: 156, name: "Rest", learnMethod: "level", level: 27 },
    ],
    evolutions: [],
    locations: [
      {
        region: "Kanto",
        location: "Seafoam Islands",
        type: "Water",
        minLevel: 30,
        maxLevel: 40,
        season: "Any",
        rarityMorning: "Uncommon",
        rarityDay: "Uncommon",
        rarityNight: "Uncommon",
      },
    ],
  }),

  PokemonSchema.parse({
    id: 131,
    dexId: 131,
    name: "Lapras",
    types: ["Water", "Ice"],
    obtainable: true,
    expType: "Slow",
    catchRate: 45,
    genderRatio: 127,
    height: 25,
    weight: 2200,
    eggGroups: ["Monster", "Water A"],
    heldItems: [{ id: 5243, name: "Mystic Water" }],
    abilities: {
      main: ["Water Absorb", "Shell Armor"],
      hidden: "Hydration",
    },
    baseStats: {
      hp: 130,
      atk: 85,
      def: 80,
      spa: 85,
      spd: 95,
      spe: 60,
    },
    yields: {
      exp: 187,
      evHp: 2,
      evAtk: 0,
      evDef: 0,
      evSpa: 0,
      evSpd: 0,
      evSpe: 0,
    },
    tiers: ["Untiered"],
    moves: [
      { id: 56, name: "Hydro Pump", learnMethod: "level", level: 43 },
      { id: 58, name: "Ice Beam", learnMethod: "level", level: 32 },
      { id: 85, name: "Thunderbolt", learnMethod: "TM" },
      { id: 47, name: "Sing", learnMethod: "level", level: 1 },
    ],
    evolutions: [],
    locations: [
      {
        region: "Kanto",
        location: "Icefall Cave",
        type: "Water",
        minLevel: 35,
        maxLevel: 45,
        season: "Any",
        rarityMorning: "Very Rare",
        rarityDay: "Very Rare",
        rarityNight: "Very Rare",
      },
    ],
  }),

  PokemonSchema.parse({
    id: 91,
    dexId: 91,
    name: "Cloyster",
    types: ["Water", "Ice"],
    obtainable: true,
    expType: "Slow",
    catchRate: 60,
    genderRatio: 127,
    height: 15,
    weight: 1325,
    eggGroups: ["Water C"],
    heldItems: [{ id: 5088, name: "Pearl" }],
    abilities: {
      main: ["Skill Link", "Shell Armor"],
      hidden: "Overcoat",
    },
    baseStats: {
      hp: 50,
      atk: 95,
      def: 180,
      spa: 85,
      spd: 45,
      spe: 70,
    },
    yields: {
      exp: 184,
      evHp: 0,
      evAtk: 0,
      evDef: 2,
      evSpa: 0,
      evSpd: 0,
      evSpe: 0,
    },
    tiers: ["OU"],
    moves: [
      { id: 333, name: "Icicle Spear", learnMethod: "level", level: 13 },
      { id: 504, name: "Shell Smash", learnMethod: "level", level: 1 },
      { id: 350, name: "Rock Blast", learnMethod: "EGG" },
      { id: 420, name: "Ice Shard", learnMethod: "level", level: 28 },
    ],
    evolutions: [],
    locations: [
      {
        region: "Kanto",
        location: "Seafoam Islands",
        type: "Super Rod",
        minLevel: 25,
        maxLevel: 35,
        season: "Any",
        rarityMorning: "Rare",
        rarityDay: "Rare",
        rarityNight: "Rare",
      },
    ],
  }),

  PokemonSchema.parse({
    id: 6,
    dexId: 6,
    name: "Charizard",
    types: ["Fire", "Flying"],
    obtainable: true,
    expType: "Medium Slow",
    catchRate: 45,
    genderRatio: 31,
    height: 17,
    weight: 905,
    eggGroups: ["Monster", "Dragon"],
    heldItems: [],
    abilities: {
      main: ["Blaze"],
      hidden: "Solar Power",
    },
    baseStats: {
      hp: 78,
      atk: 84,
      def: 78,
      spa: 109,
      spd: 85,
      spe: 100,
    },
    yields: {
      exp: 240,
      evHp: 0,
      evAtk: 0,
      evDef: 0,
      evSpa: 3,
      evSpd: 0,
      evSpe: 0,
    },
    tiers: ["UU"],
    moves: [
      { id: 53, name: "Flamethrower", learnMethod: "level", level: 47 },
      { id: 403, name: "Air Slash", learnMethod: "level", level: 1 },
      { id: 406, name: "Dragon Pulse", learnMethod: "TM" },
      { id: 76, name: "Solar Beam", learnMethod: "TM" },
    ],
    evolutions: [],
    locations: [
      {
        region: "Kanto",
        location: "Route 3",
        type: "Grass",
        minLevel: 10,
        maxLevel: 12,
        season: "Any",
        rarityMorning: "Lure",
        rarityDay: "Lure",
        rarityNight: "Lure",
      },
    ],
  }),

  PokemonSchema.parse({
    id: 121,
    dexId: 121,
    name: "Starmie",
    types: ["Water", "Psychic"],
    obtainable: true,
    expType: "Slow",
    catchRate: 60,
    genderRatio: 255,
    height: 11,
    weight: 800,
    eggGroups: ["Water C"],
    heldItems: [{ id: 5090, name: "Stardust" }],
    abilities: {
      main: ["Natural Cure", "Illuminate"],
      hidden: "Analytic",
    },
    baseStats: {
      hp: 60,
      atk: 75,
      def: 85,
      spa: 100,
      spd: 85,
      spe: 115,
    },
    yields: {
      exp: 182,
      evHp: 0,
      evAtk: 0,
      evDef: 0,
      evSpa: 0,
      evSpd: 0,
      evSpe: 2,
    },
    tiers: ["OU"],
    moves: [
      { id: 56, name: "Hydro Pump", learnMethod: "level", level: 1 },
      { id: 94, name: "Psychic", learnMethod: "TM" },
      { id: 58, name: "Ice Beam", learnMethod: "TM" },
      { id: 85, name: "Thunderbolt", learnMethod: "TM" },
    ],
    evolutions: [],
    locations: [
      {
        region: "Kanto",
        location: "Route 19",
        type: "Super Rod",
        minLevel: 20,
        maxLevel: 40,
        season: "Any",
        rarityMorning: "Uncommon",
        rarityDay: "Uncommon",
        rarityNight: "Uncommon",
      },
    ],
  }),
];

/**
 * MoveMaster list conforming to MoveMasterSchema
 */
export const mockMovesList: MoveMaster[] = [
  MoveMasterSchema.parse({
    id: 58,
    name: "Ice Beam",
    type: "Ice",
    category: "Special",
    power: 90,
    accuracy: 100,
    pp: 10,
  }),
  MoveMasterSchema.parse({
    id: 57,
    name: "Surf",
    type: "Water",
    category: "Special",
    power: 90,
    accuracy: 100,
    pp: 15,
  }),
  MoveMasterSchema.parse({
    id: 329,
    name: "Sheer Cold",
    type: "Ice",
    category: "Special",
    power: 0,
    accuracy: 30,
    pp: 5,
  }),
  MoveMasterSchema.parse({
    id: 156,
    name: "Rest",
    type: "Psychic",
    category: "Status",
    power: 0,
    accuracy: 0,
    pp: 10,
  }),
  MoveMasterSchema.parse({
    id: 85,
    name: "Thunderbolt",
    type: "Electric",
    category: "Special",
    power: 90,
    accuracy: 100,
    pp: 15,
  }),
  MoveMasterSchema.parse({
    id: 56,
    name: "Hydro Pump",
    type: "Water",
    category: "Special",
    power: 110,
    accuracy: 80,
    pp: 5,
  }),
  MoveMasterSchema.parse({
    id: 53,
    name: "Flamethrower",
    type: "Fire",
    category: "Special",
    power: 90,
    accuracy: 100,
    pp: 15,
  }),
  MoveMasterSchema.parse({
    id: 370,
    name: "Close Combat",
    type: "Fighting",
    category: "Physical",
    power: 120,
    accuracy: 100,
    pp: 5,
  }),
  MoveMasterSchema.parse({
    id: 446,
    name: "Stealth Rock",
    type: "Rock",
    category: "Status",
    power: 0,
    accuracy: 0,
    pp: 20,
  }),
];

/**
 * Strategy steps for Lorelei's Dewgong
 */
const dewgongStrategySteps: StrategyStep[] = [
  StrategyStepSchema.parse({
    id: "lorelei-dewgong-step-1",
    type: "main",
    player: "Lead with Cloyster. Use Shell Smash on turn 1.",
    description: "Lead with Cloyster to set up Shell Smash and sweep.",
    warning: "Watch out for Electric/Grass counter attacks.",
    notes:
      "Dewgong holds Thick Fat and can absorb Ice/Fire attacks effectively.",
    variations: [
      {
        type: "step",
        name: "Opponent uses Surf",
        warning: "Surf deals around 25% damage to Cloyster.",
        steps: [
          StrategyStepSchema.parse({
            id: "lorelei-dewgong-substep-1",
            type: "main",
            player: "Use Rock Blast to knock out Dewgong.",
            description:
              "Click Rock Blast immediately for a clean multi-hit knockout.",
            notes: "Guaranteed KO after Shell Smash boost.",
          }),
        ],
      },
    ],
  }),
  StrategyStepSchema.parse({
    id: "lorelei-dewgong-step-2",
    type: "main",
    player: "Cast Thunderbolt with Starmie if Cloyster is down.",
    description: "Cast Thunderbolt with Starmie.",
    notes:
      "Deals 80-95% HP damage. Finish off with Surf or a second Thunderbolt.",
    warning: "Dewgong may use Rest if HP drops below 25%.",
  }),
];

/**
 * 2 Approved community Team objects
 */
export const mockApprovedTeams: Team[] = [
  TeamSchema.parse({
    id: "team-kanto-elite4-lorelei",
    userId: "trainer-pro-1",
    name: "Kanto E4 Speed Clear (Lorelei Counter)",
    region: "Kanto",
    status: "approved",
    isPublic: true,
    createdAt: new Date("2026-01-15T10:00:00.000Z"),
    updatedAt: new Date("2026-02-01T12:00:00.000Z"),
    members: [
      {
        name: "Starmie",
        item: "Life Orb",
        ability: "Natural Cure",
        nature: "Timid",
        evs: "252 SpA / 4 SpD / 252 Spe",
        ivs: "31/0/31/31/31/31",
        moves: ["Thunderbolt", "Ice Beam", "Hydro Pump", "Psychic"],
        dexId: 121,
      },
      {
        name: "Cloyster",
        item: "Focus Sash",
        ability: "Skill Link",
        nature: "Adamant",
        evs: "252 Atk / 4 Def / 252 Spe",
        ivs: "31/31/31/31/31/31",
        moves: ["Shell Smash", "Icicle Spear", "Rock Blast", "Ice Shard"],
        dexId: 91,
      },
      {
        name: "Charizard",
        item: "Choice Specs",
        ability: "Solar Power",
        nature: "Timid",
        evs: "252 SpA / 4 SpD / 252 Spe",
        ivs: "31/0/31/31/31/31",
        moves: ["Flamethrower", "Air Slash", "Dragon Pulse", "Solar Beam"],
        dexId: 6,
      },
    ],
    enemyPools: {
      Lorelei: ["Dewgong", "Cloyster", "Lapras"],
      Bruno: ["Onix", "Hitmonchan", "Hitmonlee", "Machamp"],
    },
    strategies: {
      Lorelei: {
        Dewgong: dewgongStrategySteps,
        Lapras: [
          StrategyStepSchema.parse({
            id: "lorelei-lapras-step-1",
            type: "action",
            description:
              "Switch to Cloyster, setup Shell Smash, and sweep with Rock Blast.",
          }),
        ],
        Cloyster: [
          StrategyStepSchema.parse({
            id: "lorelei-cloyster-step-1",
            type: "action",
            description:
              "Use Special Electric moves; Cloyster has weak Sp. Def (45).",
          }),
        ],
      },
    },
  }),

  TeamSchema.parse({
    id: "team-general-rerun-balanced",
    userId: "trainer-pro-2",
    name: "All-Round Competitive Balanced Team",
    region: "Kanto",
    status: "approved",
    isPublic: true,
    createdAt: new Date("2026-02-10T08:30:00.000Z"),
    updatedAt: new Date("2026-02-12T14:20:00.000Z"),
    members: [
      {
        name: "Charizard",
        item: "Heavy-Duty Boots",
        ability: "Blaze",
        nature: "Jolly",
        evs: "252 Atk / 4 Def / 252 Spe",
        ivs: "31/31/31/31/31/31",
        moves: ["Flare Blitz", "Dragon Dance", "Earthquake", "Roost"],
        dexId: 6,
      },
      {
        name: "Lapras",
        item: "Leftovers",
        ability: "Water Absorb",
        nature: "Modest",
        evs: "248 HP / 252 SpA / 8 SpD",
        ivs: "31/0/31/31/31/31",
        moves: ["Freeze-Dry", "Surf", "Thunderbolt", "Ice Shard"],
        dexId: 131,
      },
    ],
    enemyPools: {
      Bruno: ["Machamp", "Hitmonlee"],
    },
    strategies: {
      Bruno: {
        Machamp: [
          StrategyStepSchema.parse({
            id: "bruno-machamp-step-1",
            type: "action",
            description:
              "Lead with Flying/Psychic move to KO before Dynamic Punch.",
          }),
        ],
      },
    },
  }),
];

/**
 * In-memory storage collections
 */
export interface MockDatabaseState {
  pokemon: Map<string, Pokemon>;
  teams: Map<string, Team>;
  moves: Map<string, MoveMaster>;
  rawCollections: Map<string, Map<string, unknown>>;
}

const databaseState: MockDatabaseState = {
  pokemon: new Map(),
  teams: new Map(),
  moves: new Map(),
  rawCollections: new Map(),
};

/**
 * Resets the in-memory mock database to completely empty state.
 */
export function resetMockDatabase(): void {
  databaseState.pokemon.clear();
  databaseState.teams.clear();
  databaseState.moves.clear();
  databaseState.rawCollections.clear();
}

/**
 * Pre-populates the mock database with default mock data and returns the current state snapshot.
 */
export function setupMockDatabase(): MockDatabaseState {
  resetMockDatabase();

  // Populate Pokemon
  for (const p of mockPokemonList) {
    const idKey = String(p.id ?? p.name);
    databaseState.pokemon.set(idKey, structuredClone(p));
    databaseState.pokemon.set(p.name, structuredClone(p));
  }

  // Populate Moves
  for (const m of mockMovesList) {
    const idKey = String(m.id);
    databaseState.moves.set(idKey, structuredClone(m));
    databaseState.moves.set(m.name, structuredClone(m));
  }

  // Populate Teams
  for (const t of mockApprovedTeams) {
    if (t.id) {
      databaseState.teams.set(t.id, structuredClone(t));
    }
  }

  // Initialize collections for generic Firestore simulators
  const pokedexColl = new Map<string, unknown>();
  for (const p of mockPokemonList) {
    const docId = String(p.id).padStart(3, "0");
    pokedexColl.set(docId, structuredClone(p));
  }
  databaseState.rawCollections.set("pokedex", pokedexColl);

  const movesColl = new Map<string, unknown>();
  for (const m of mockMovesList) {
    const docId = String(m.id);
    movesColl.set(docId, structuredClone(m));
  }
  databaseState.rawCollections.set("moves", movesColl);

  const teamsColl = new Map<string, unknown>();
  for (const t of mockApprovedTeams) {
    if (t.id) {
      teamsColl.set(t.id, structuredClone(t));
    }
  }
  databaseState.rawCollections.set("elite_four_teams", teamsColl);

  return databaseState;
}

/**
 * Returns read-only access to current in-memory database state
 */
export function getMockDatabaseState(): Readonly<MockDatabaseState> {
  return databaseState;
}

/**
 * Helper to build mock query snapshot compatible with Firestore lite getDocs()
 */
export function createFirestoreQuerySnapshotFromMock(collectionName: string) {
  const coll = databaseState.rawCollections.get(collectionName);
  const docsList = coll
    ? Array.from(coll.entries()).map(([id, data]) => ({
        id,
        data: () => data,
        ref: {
          id,
          parent: {
            id: collectionName,
            parent: {
              id: (data as { userId?: string })?.userId || "mock-user-id",
            },
          },
        },
      }))
    : [];

  return {
    empty: docsList.length === 0,
    docs: docsList,
    forEach: (callback: (doc: (typeof docsList)[number]) => void) => {
      docsList.forEach(callback);
    },
  };
}

/**
 * Helper to link mock harness directly with Vitest Firestore spies
 */
export function wireMockDatabaseToFirestore(firestoreMock: {
  getDocs?: ReturnType<typeof vi.fn>;
  getDoc?: ReturnType<typeof vi.fn>;
}) {
  if (firestoreMock.getDocs) {
    firestoreMock.getDocs.mockImplementation(async (q: unknown) => {
      // Determine collection by inspecting query if possible
      const queryObj = q as {
        _query?: { path?: { segments?: string[] } };
        id?: string;
      };
      const pathSegments = queryObj?._query?.path?.segments || [];
      const collectionName =
        pathSegments.at(-1) || queryObj?.id || "elite_four_teams";

      return createFirestoreQuerySnapshotFromMock(collectionName);
    });
  }

  if (firestoreMock.getDoc) {
    firestoreMock.getDoc.mockImplementation(async (docRef: unknown) => {
      const ref = docRef as { id?: string; parent?: { id?: string } };
      const docId = ref?.id || "";
      const collectionName = ref?.parent?.id || "pokedex";
      const coll = databaseState.rawCollections.get(collectionName);
      const data = coll?.get(docId) ?? null;

      return {
        exists: () => data !== null,
        data: () => data,
        id: docId,
        ref,
      };
    });
  }
}
