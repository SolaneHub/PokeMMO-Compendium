import { type RenderResult, render } from "@testing-library/react";
import * as firebaseAuth from "firebase/auth";
import * as firestoreLite from "firebase/firestore/lite";
import { createElement, type ReactElement } from "react";
import {
  createMemoryRouter,
  MemoryRouter,
  type RouteObject,
  RouterProvider,
} from "react-router-dom";
import { vi } from "vitest";

import { AppProviders } from "@/app/Providers";
import { auth } from "@/firebase/config";
import type { AppUser } from "@/types/auth";
import type { BossFight } from "@/types/bossFights";
import { BossFightSchema } from "@/types/bossFights";
import type { PickupRegion } from "@/types/pickup";
import { PickupRegionSchema } from "@/types/pickup";
import type { MoveMaster, Pokemon } from "@/types/pokemon";
import { MoveMasterSchema, PokemonSchema } from "@/types/pokemon";
import type { Raid } from "@/types/raids";
import { RaidSchema } from "@/types/raids";
import type { StrategyStep } from "@/types/strategy";
import { StrategyStepSchema } from "@/types/strategy";
import type { SuperTrainer } from "@/types/superTrainers";
import { SuperTrainerSchema } from "@/types/superTrainers";
import type { Team } from "@/types/teams";
import { TeamSchema } from "@/types/teams";
import type { TrainerRerunData } from "@/types/trainerRerun";
import { TrainerRerunDataSchema } from "@/types/trainerRerun";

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
 * Boss Fights list conforming to BossFightSchema
 */
export const mockBossFightsList: BossFight[] = [
  BossFightSchema.parse({
    name: "Cynthia",
    region: "Sinnoh",
    type: "Dragon",
    image: "cynthia.png",
    teams: {
      "Standard Team": {
        pokemonNames: ["Lapras", "Charizard"],
        pokemonStrategies: {
          Lapras: [
            StrategyStepSchema.parse({
              id: "boss-cynthia-lapras-1",
              type: "main",
              player: "Lead with Starmie and use Thunderbolt.",
              description: "Use Thunderbolt to pressure Lapras immediately.",
              warning: "Watch out for Freeze-Dry.",
            }),
          ],
          Charizard: ["Set Stealth Rock early and KO with Surf."],
        },
      },
    },
  }),
  BossFightSchema.parse({
    name: "Red",
    region: "Kanto",
    type: "Fire",
    image: "red.png",
    teams: {
      "Mt. Silver Team": {
        pokemonNames: ["Cloyster", "Starmie"],
        pokemonStrategies: {
          Cloyster: [
            StrategyStepSchema.parse({
              id: "boss-red-cloyster-1",
              type: "main",
              player: "Use Thunderbolt with Starmie.",
              description: "Target Cloyster's low Special Defense.",
            }),
          ],
          Starmie: ["Hit with Thunderbolt or Crunch."],
        },
      },
    },
  }),
];

/**
 * Super Trainers list conforming to SuperTrainerSchema
 */
export const mockSuperTrainersList: SuperTrainer[] = [
  SuperTrainerSchema.parse({
    name: "Morimoto",
    region: "Unova",
    type: "Normal",
    image: "morimoto.png",
    teams: {
      "Daily Team": {
        pokemonNames: ["Dewgong", "Charizard"],
        pokemonStrategies: {
          Dewgong: [
            StrategyStepSchema.parse({
              id: "st-morimoto-dewgong-1",
              type: "main",
              player: "Use Close Combat or Thunderbolt.",
              description:
                "Break through Dewgong's bulk with super-effective STAB.",
              warning: "Watch out for Thick Fat.",
            }),
          ],
          Charizard: [
            StrategyStepSchema.parse({
              id: "st-morimoto-charizard-1",
              type: "main",
              player: "Use Surf or Rock Blast.",
              description:
                "Punish Charizard's 4x Rock weakness or Water weakness.",
            }),
          ],
        },
      },
    },
  }),
  SuperTrainerSchema.parse({
    name: "Steven",
    region: "Hoenn",
    type: "Steel",
    image: "steven.png",
    teams: {
      "Rematch Team": {
        pokemonNames: ["Cloyster"],
        pokemonStrategies: {
          Cloyster: [
            StrategyStepSchema.parse({
              id: "st-steven-cloyster-1",
              type: "main",
              player: "Use Special Electric moves.",
              description: "KO Cloyster before Shell Smash.",
            }),
          ],
        },
      },
    },
  }),
];

/**
 * Raids list conforming to RaidSchema
 */
export const mockRaidsList: Raid[] = [
  RaidSchema.parse({
    name: "Charizard",
    stars: 5,
    moves: ["Flamethrower", "Air Slash", "Dragon Pulse", "Solar Beam"],
    teamStrategies: [
      {
        id: "charizard-rain",
        label: "Rain Sweep",
        roles: {
          "Player 1": ["Lead Starmie with Surf"],
          "Player 2": ["Support with Lapras"],
        },
        recommended: [
          {
            name: "Starmie",
            player: "Player 1",
            item: "Life Orb",
            ability: "Natural Cure",
            nature: "Timid",
            evs: "252 SpA / 4 SpD / 252 Spe",
            ivs: "31/0/31/31/31/31",
            moves: ["Surf", "Hydro Pump", "Thunderbolt", "Ice Beam"],
            order: 1,
          },
        ],
      },
    ],
    locations: {
      Kanto: {
        area: "Mt. Ember",
        requirements: ["Surf", "Rock Smash"],
      },
    },
    mechanics: {
      ability: "Solar Power",
      heldItem: "Charcoal",
      notes: "Sets harsh sunlight at 50% HP.",
      thresholds: {
        "50%": "Triggers Sunny Day",
      },
    },
  }),
  RaidSchema.parse({
    name: "Lapras",
    stars: 4,
    moves: ["Hydro Pump", "Ice Beam", "Thunderbolt", "Sing"],
    teamStrategies: [
      {
        id: "lapras-electric",
        label: "Electric Offense",
        roles: {
          "Player 1": ["Spam Thunderbolt"],
        },
        recommended: [
          {
            name: "Cloyster",
            player: "Player 1",
            item: "Focus Sash",
            ability: "Skill Link",
            nature: "Adamant",
            moves: ["Shell Smash", "Rock Blast"],
            order: 1,
          },
        ],
      },
    ],
    locations: {
      Kanto: "Icefall Cave",
    },
    mechanics: {
      ability: "Water Absorb",
      notes: "Avoid Water-type attacks.",
    },
  }),
];

/**
 * Pickup regions list conforming to PickupRegionSchema
 */
export const mockPickupRegionsList: PickupRegion[] = [
  PickupRegionSchema.parse({
    id: "kanto",
    name: "Kanto",
    note: "Best spots for early Pickup farming.",
    locations: [
      {
        name: "Berry Forest",
        items: {
          Common: ["Oran Berry", "Super Potion"],
          Rare: ["Leftovers", "PP Up"],
        },
      },
    ],
  }),
  PickupRegionSchema.parse({
    id: "hoenn",
    name: "Hoenn",
    locations: [
      {
        name: "Route 119",
        items: {
          Common: ["Hyper Potion"],
          Rare: ["Rare Candy"],
        },
      },
    ],
  }),
];

/**
 * Trainer Rerun guide data conforming to TrainerRerunDataSchema
 */
export const mockTrainerRerunData: TrainerRerunData =
  TrainerRerunDataSchema.parse({
    intro: {
      title: "Trainer Rerun Guide",
      description: [
        "Earn PokéYen efficiently by rebattling high-payout trainers.",
        "Use Amulet Coin or Riches Charm for maximum profit.",
      ],
    },
    requirements: {
      title: "Requirements",
      items: ["Amulet Coin", "2x Level 100 Sweepers"],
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
            name: "Route 13",
            pp_cost: 4,
            type: "Double",
            notes: ["High payout socialite"],
            trainers: [
              { name: "Socialite Marian", money: 14400 },
              { name: "Gentleman Yan", money: 12000 },
            ],
          },
        ],
      },
      {
        name: "Sinnoh",
        routes: [
          {
            name: "Route 212",
            pp_cost: 2,
            type: "Single",
            trainers: [{ name: "Rich Boy Jason", money: 10800 }],
          },
        ],
      },
    ],
  });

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

  const bossFightsColl = new Map<string, unknown>();
  for (const bf of mockBossFightsList) {
    bossFightsColl.set(bf.name.toLowerCase(), structuredClone(bf));
  }
  databaseState.rawCollections.set("boss_fights", bossFightsColl);

  const superTrainersColl = new Map<string, unknown>();
  for (const st of mockSuperTrainersList) {
    superTrainersColl.set(st.name.toLowerCase(), structuredClone(st));
  }
  databaseState.rawCollections.set("super_trainers", superTrainersColl);

  const raidsColl = new Map<string, unknown>();
  for (const raid of mockRaidsList) {
    raidsColl.set(raid.name.toLowerCase(), structuredClone(raid));
  }
  databaseState.rawCollections.set("raids", raidsColl);

  const pickupColl = new Map<string, unknown>();
  for (const region of mockPickupRegionsList) {
    pickupColl.set(region.id, structuredClone(region));
  }
  databaseState.rawCollections.set("pickup", pickupColl);

  const trainerRerunColl = new Map<string, unknown>();
  trainerRerunColl.set("main", structuredClone(mockTrainerRerunData));
  databaseState.rawCollections.set("trainer_rerun", trainerRerunColl);

  return databaseState;
}

/**
 * Returns read-only access to current in-memory database state
 */
export function getMockDatabaseState(): Readonly<MockDatabaseState> {
  return databaseState;
}

/**
 * Adds or overwrites a Team in the in-memory mock database (both teams map and rawCollections).
 */
export function seedMockTeam(team: Team): Team {
  const parsed = TeamSchema.parse(team);
  const id = parsed.id || `team-${Date.now()}`;
  const stored: Team = { ...structuredClone(parsed), id };
  databaseState.teams.set(id, stored);
  let coll = databaseState.rawCollections.get("elite_four_teams");
  if (!coll) {
    coll = new Map<string, unknown>();
    databaseState.rawCollections.set("elite_four_teams", coll);
  }
  coll.set(id, structuredClone(stored));
  return stored;
}

interface MockConstraint {
  type: "where" | "orderBy" | "limit" | "startAfter";
  field?: string;
  direction?: "asc" | "desc";
  op?: string;
  value?: unknown;
  values?: unknown[];
}

interface MockQueryLike {
  _query?: {
    path?: { segments?: string[] };
    collectionGroup?: string;
  };
  _constraints?: MockConstraint[];
  id?: string;
  segments?: string[];
  isCollectionGroup?: boolean;
}

interface MockDocRefLike {
  id?: string;
  path?: string;
  segments?: string[];
  parent?: {
    id?: string;
    parent?: {
      id?: string;
    };
  };
}

function buildMockDocSnapshot(
  collectionName: string,
  id: string,
  data: unknown
) {
  const userId =
    (data && typeof data === "object" && "userId" in data
      ? (data as { userId?: string }).userId
      : undefined) || "mock-user-id";
  return {
    id,
    data: () => structuredClone(data),
    ref: {
      id,
      parent: {
        id: collectionName,
        parent: {
          id: userId,
        },
      },
    },
  };
}

function getEntrySortValue(
  collectionName: string,
  id: string,
  data: unknown,
  field: string
): unknown {
  if (field === "__name__") {
    const userId =
      data && typeof data === "object" && "userId" in data
        ? (data as { userId?: string }).userId
        : undefined;
    return userId ? `users/${userId}/${collectionName}/${id}` : id;
  }
  const record = data as Record<string, unknown> | null;
  return record?.[field];
}

function compareValues(a: unknown, b: unknown): number {
  if (a === b) return 0;
  if (a === undefined || a === null) return 1;
  if (b === undefined || b === null) return -1;
  if (typeof a === "number" && typeof b === "number") return a - b;
  if (typeof a === "boolean" && typeof b === "boolean") {
    return Number(a) - Number(b);
  }
  return String(a).localeCompare(String(b));
}

/**
 * Helper to build mock query snapshot compatible with Firestore lite getDocs()
 */
export function createFirestoreQuerySnapshotFromMock(
  collectionName: string,
  options?: {
    userIdFilter?: string | undefined;
    constraints?: MockConstraint[] | undefined;
  }
) {
  const coll = databaseState.rawCollections.get(collectionName);
  let entries = coll ? Array.from(coll.entries()) : [];

  if (options?.userIdFilter) {
    entries = entries.filter(([, data]) => {
      const record = data as { userId?: string } | null;
      return record?.userId === options.userIdFilter;
    });
  }

  for (const constraint of options?.constraints ?? []) {
    if (constraint.type === "where" && constraint.field) {
      const field = constraint.field;
      const value = constraint.value;
      if (constraint.op === "==") {
        entries = entries.filter(([, data]) => {
          const record = data as Record<string, unknown> | null;
          return record?.[field] === value;
        });
      }
    }
  }

  const orderByConstraints = (options?.constraints ?? []).filter(
    (c): c is MockConstraint & { field: string } =>
      c.type === "orderBy" && Boolean(c.field)
  );

  if (orderByConstraints.length > 0) {
    entries.sort(([idA, dataA], [idB, dataB]) => {
      for (const orderConstraint of orderByConstraints) {
        const valA = getEntrySortValue(
          collectionName,
          idA,
          dataA,
          orderConstraint.field
        );
        const valB = getEntrySortValue(
          collectionName,
          idB,
          dataB,
          orderConstraint.field
        );
        const cmp = compareValues(valA, valB);
        if (cmp !== 0) {
          return orderConstraint.direction === "desc" ? -cmp : cmp;
        }
      }
      return 0;
    });
  }

  const startAfterConstraints = (options?.constraints ?? []).filter(
    (c) => c.type === "startAfter"
  );
  for (const startAfterConstraint of startAfterConstraints) {
    const cursorValues =
      startAfterConstraint.values ??
      (startAfterConstraint.value !== undefined
        ? [startAfterConstraint.value]
        : []);
    if (cursorValues.length === 0) continue;

    const firstCursor = cursorValues[0];
    if (
      cursorValues.length === 1 &&
      typeof firstCursor === "object" &&
      firstCursor !== null &&
      "id" in firstCursor
    ) {
      const cursorId = (firstCursor as { id: string }).id;
      const idx = entries.findIndex(([id]) => id === cursorId);
      if (idx >= 0) {
        entries = entries.slice(idx + 1);
      }
      continue;
    }

    if (orderByConstraints.length > 0) {
      entries = entries.filter(([id, data]) => {
        for (let i = 0; i < cursorValues.length; i++) {
          const orderConstraint = orderByConstraints[i];
          if (!orderConstraint) break;
          const entryVal = getEntrySortValue(
            collectionName,
            id,
            data,
            orderConstraint.field
          );
          const cmp = compareValues(entryVal, cursorValues[i]);
          const directedCmp = orderConstraint.direction === "desc" ? -cmp : cmp;
          if (directedCmp !== 0) {
            return directedCmp > 0;
          }
        }
        return false;
      });
    } else if (cursorValues.length === 1) {
      const cursorKey = String(firstCursor);
      const idx = entries.findIndex(
        ([id, data]) =>
          id === cursorKey ||
          getEntrySortValue(collectionName, id, data, "__name__") === cursorKey
      );
      if (idx >= 0) {
        entries = entries.slice(idx + 1);
      }
    }
  }

  const limitConstraint = options?.constraints?.find((c) => c.type === "limit");
  if (limitConstraint && typeof limitConstraint.value === "number") {
    entries = entries.slice(0, limitConstraint.value);
  }

  const docsList = entries.map(([id, data]) =>
    buildMockDocSnapshot(collectionName, id, data)
  );

  return {
    empty: docsList.length === 0,
    docs: docsList,
    forEach: (callback: (doc: (typeof docsList)[number]) => void) => {
      docsList.forEach(callback);
    },
  };
}

type FirestoreMockTarget = Partial<
  Record<
    | "collection"
    | "collectionGroup"
    | "doc"
    | "query"
    | "where"
    | "orderBy"
    | "limit"
    | "startAfter"
    | "getDocs"
    | "getDoc"
    | "addDoc"
    | "setDoc"
    | "updateDoc"
    | "deleteDoc",
    ReturnType<typeof vi.fn>
  >
>;

let generatedDocCounter = 0;

/**
 * Links the in-memory mock database directly to the Vitest Firestore spies
 * (defaults to the globally mocked `firebase/firestore/lite` module).
 */
export function wireMockDatabaseToFirestore(
  firestoreMock: FirestoreMockTarget = firestoreLite as unknown as FirestoreMockTarget
) {
  if (firestoreMock.collection) {
    firestoreMock.collection.mockImplementation(
      (_db: unknown, ...segments: string[]) => ({
        id: segments.at(-1) || "mock-collection",
        path: segments.join("/"),
        segments,
        _query: { path: { segments } },
      })
    );
  }

  if (firestoreMock.collectionGroup) {
    firestoreMock.collectionGroup.mockImplementation(
      (_db: unknown, collectionId: string) => ({
        id: collectionId,
        isCollectionGroup: true,
        _query: {
          path: { segments: [collectionId] },
          collectionGroup: collectionId,
        },
      })
    );
  }

  if (firestoreMock.doc) {
    firestoreMock.doc.mockImplementation(
      (_db: unknown, ...segments: string[]) => {
        const docId = segments.at(-1) || `mock-doc-${++generatedDocCounter}`;
        const collectionId = segments.at(-2) || "pokedex";
        const parentUserId = segments.length >= 4 ? segments[1] : undefined;
        return {
          id: docId,
          path: segments.join("/"),
          segments,
          parent: {
            id: collectionId,
            parent: parentUserId ? { id: parentUserId } : undefined,
          },
        };
      }
    );
  }

  if (firestoreMock.where) {
    firestoreMock.where.mockImplementation(
      (field: string, op: string, value: unknown): MockConstraint => ({
        type: "where",
        field,
        op,
        value,
      })
    );
  }

  if (firestoreMock.orderBy) {
    firestoreMock.orderBy.mockImplementation(
      (field: string, direction: "asc" | "desc" = "asc"): MockConstraint => ({
        type: "orderBy",
        field,
        direction,
      })
    );
  }

  if (firestoreMock.limit) {
    firestoreMock.limit.mockImplementation(
      (value: number): MockConstraint => ({
        type: "limit",
        value,
      })
    );
  }

  if (firestoreMock.startAfter) {
    firestoreMock.startAfter.mockImplementation(
      (...values: unknown[]): MockConstraint => ({
        type: "startAfter",
        values,
      })
    );
  }

  if (firestoreMock.query) {
    firestoreMock.query.mockImplementation(
      (target: MockQueryLike, ...constraints: MockConstraint[]) => ({
        ...target,
        _query: target?._query,
        _constraints: [
          ...(target?._constraints ?? []),
          ...constraints.filter(Boolean),
        ],
      })
    );
  }

  if (firestoreMock.getDocs) {
    firestoreMock.getDocs.mockImplementation(async (q: unknown) => {
      const queryObj = q as MockQueryLike;
      const pathSegments =
        queryObj?._query?.path?.segments || queryObj?.segments || [];
      const collectionName =
        queryObj?._query?.collectionGroup ||
        pathSegments.at(-1) ||
        queryObj?.id ||
        "elite_four_teams";

      const userIdFilter =
        !queryObj?.isCollectionGroup &&
        pathSegments.length === 3 &&
        pathSegments[0] === "users"
          ? pathSegments[1]
          : undefined;

      return createFirestoreQuerySnapshotFromMock(collectionName, {
        userIdFilter,
        constraints: queryObj?._constraints,
      });
    });
  }

  if (firestoreMock.getDoc) {
    firestoreMock.getDoc.mockImplementation(async (docRef: unknown) => {
      const ref = docRef as MockDocRefLike;
      const docId = ref?.id || "";
      const collectionName = ref?.parent?.id || "pokedex";
      const coll = databaseState.rawCollections.get(collectionName);
      let data = coll?.get(docId) ?? null;

      if (
        data &&
        ref?.segments &&
        ref.segments.length === 4 &&
        ref.segments[0] === "users"
      ) {
        const record = data as { userId?: string };
        if (record.userId && record.userId !== ref.segments[1]) {
          data = null;
        }
      }

      return {
        exists: () => data !== null,
        data: () => structuredClone(data),
        id: docId,
        ref,
      };
    });
  }

  if (firestoreMock.addDoc) {
    firestoreMock.addDoc.mockImplementation(
      async (collRef: unknown, data: Record<string, unknown>) => {
        const ref = collRef as MockQueryLike;
        const segments = ref?._query?.path?.segments || ref?.segments || [];
        const collectionName = segments.at(-1) || ref?.id || "elite_four_teams";
        const userId =
          segments.length === 3 && segments[0] === "users"
            ? segments[1]
            : undefined;
        const newId = `mock-doc-${++generatedDocCounter}`;
        let coll = databaseState.rawCollections.get(collectionName);
        if (!coll) {
          coll = new Map<string, unknown>();
          databaseState.rawCollections.set(collectionName, coll);
        }
        const stored = {
          ...structuredClone(data),
          id: newId,
          ...(userId ? { userId } : {}),
        };
        coll.set(newId, stored);
        if (collectionName === "elite_four_teams") {
          const parsed = TeamSchema.safeParse(stored);
          if (parsed.success) {
            databaseState.teams.set(newId, parsed.data);
          }
        }
        return { id: newId };
      }
    );
  }

  if (firestoreMock.setDoc) {
    firestoreMock.setDoc.mockImplementation(
      async (docRef: unknown, data: Record<string, unknown>) => {
        const ref = docRef as MockDocRefLike;
        const docId = ref?.id || `mock-doc-${++generatedDocCounter}`;
        const collectionName = ref?.parent?.id || "pokedex";
        let coll = databaseState.rawCollections.get(collectionName);
        if (!coll) {
          coll = new Map<string, unknown>();
          databaseState.rawCollections.set(collectionName, coll);
        }
        coll.set(docId, structuredClone(data));
      }
    );
  }

  if (firestoreMock.updateDoc) {
    firestoreMock.updateDoc.mockImplementation(
      async (docRef: unknown, updates: Record<string, unknown>) => {
        const ref = docRef as MockDocRefLike;
        const docId = ref?.id || "";
        const collectionName = ref?.parent?.id || "elite_four_teams";
        const coll = databaseState.rawCollections.get(collectionName);
        const existing = coll?.get(docId);
        if (coll && existing && typeof existing === "object") {
          const merged = {
            ...(existing as Record<string, unknown>),
            ...structuredClone(updates),
          };
          coll.set(docId, merged);
          if (collectionName === "elite_four_teams") {
            const parsed = TeamSchema.safeParse(merged);
            if (parsed.success) {
              databaseState.teams.set(docId, parsed.data);
            }
          }
        }
      }
    );
  }

  if (firestoreMock.deleteDoc) {
    firestoreMock.deleteDoc.mockImplementation(async (docRef: unknown) => {
      const ref = docRef as MockDocRefLike;
      const docId = ref?.id || "";
      const collectionName = ref?.parent?.id || "elite_four_teams";
      databaseState.rawCollections.get(collectionName)?.delete(docId);
      if (collectionName === "elite_four_teams") {
        databaseState.teams.delete(docId);
      }
    });
  }
}

/**
 * Configures the mocked Firebase Auth state for `AuthProvider` and `getCurrentUser`.
 */
export function setMockAuthUser(user: AppUser | null, isAdmin = false): void {
  const mockFirebaseUser = user
    ? {
        uid: user.uid,
        email: user.email ?? null,
        displayName: user.displayName ?? null,
        getIdTokenResult: async () => ({
          claims: { admin: isAdmin },
        }),
      }
    : null;

  (auth as unknown as { currentUser: unknown }).currentUser = mockFirebaseUser;

  vi.mocked(firebaseAuth.onAuthStateChanged).mockImplementation(
    (_auth, nextOrObserver) => {
      const callback =
        typeof nextOrObserver === "function"
          ? nextOrObserver
          : nextOrObserver.next.bind(nextOrObserver);
      queueMicrotask(() => {
        callback(mockFirebaseUser as unknown as firebaseAuth.User | null);
      });
      return () => {
        /* noop */
      };
    }
  );
}

export interface RenderWithAppProvidersOptions {
  route?: string;
  user?: AppUser | null;
  isAdmin?: boolean;
  /** Optional RouteObject[] when testing data-router features such as loaders and useRevalidator */
  routes?: RouteObject[];
  /** Skip re-wiring Firestore mocks (useful when a test sets custom mockRejectedValue behavior) */
  skipFirestoreWire?: boolean;
}

/**
 * Renders a component or route tree wrapped in the real AppProviders
 * (PokedexProvider, MovesProvider, ConfirmationProvider, AuthProvider, ToastProvider)
 * and an in-memory router, wired to the offline mock Firestore & Auth harness.
 */
export function renderWithAppProviders(
  ui: ReactElement | null,
  options: RenderWithAppProvidersOptions = {}
): RenderResult {
  const {
    route = "/",
    user = null,
    isAdmin = false,
    routes,
    skipFirestoreWire = false,
  } = options;

  setMockAuthUser(user, isAdmin);
  if (!skipFirestoreWire) {
    wireMockDatabaseToFirestore();
  }

  const routerNode = routes
    ? createElement(RouterProvider, {
        router: createMemoryRouter(routes, { initialEntries: [route] }),
      })
    : createElement(MemoryRouter, { initialEntries: [route] }, ui);

  return render(createElement(AppProviders, null, routerNode));
}
