import type { DocumentSnapshot, QuerySnapshot } from "firebase/firestore/lite";
import { vi } from "vitest";

import type { AuthContextType } from "@/context/AuthContext";
import type { MovesContextType } from "@/context/MovesContext";
import type { PokedexContextType } from "@/context/PokedexContext";
import type { UseTeamEditorReturn } from "@/pages/my-teams/hooks/useTeamEditor";
import type { UseUserTeamsReturn } from "@/pages/my-teams/hooks/useUserTeams";
import type { AppUser } from "@/types/auth";
import {
  type BossFight,
  BossFightSchema,
  type BossFightTeam,
} from "@/types/bossFights";
import {
  type PickupLocation,
  type PickupRegion,
  PickupRegionSchema,
} from "@/types/pickup";
import {
  type MoveMaster,
  MoveMasterSchema,
  type Pokemon,
  PokemonSchema,
} from "@/types/pokemon";
import {
  type Raid,
  type RaidBuild,
  RaidSchema,
  type RaidStrategy,
} from "@/types/raids";
import { type StrategyStep, StrategyStepSchema } from "@/types/strategy";
import {
  type SuperTrainer,
  SuperTrainerSchema,
  type SuperTrainerTeam,
} from "@/types/superTrainers";
import { type Team, type TeamMember, TeamSchema } from "@/types/teams";
import {
  type TrainerRerunData,
  TrainerRerunDataSchema,
} from "@/types/trainerRerun";

export function createMockBossFightTeam(
  overrides?: Partial<BossFightTeam>
): BossFightTeam {
  return {
    pokemonNames: ["Nidoking"],
    pokemonStrategies: { Nidoking: ["Use Earthquake"] },
    ...overrides,
  };
}

export function createMockBossFight(overrides?: Partial<BossFight>): BossFight {
  return {
    name: "Giovanni",
    region: "Kanto",
    type: "Ground",
    teams: {
      "Hard Team": createMockBossFightTeam(),
    },
    ...overrides,
  };
}

export function createMockPokemon(overrides?: Partial<Pokemon>): Pokemon {
  return {
    id: 25,
    dexId: 25,
    name: "Pikachu",
    types: ["Electric"],
    obtainable: true,
    expType: "Medium Fast",
    catchRate: 190,
    genderRatio: 127,
    height: 4,
    weight: 60,
    eggGroups: ["Field", "Fairy"],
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
    tiers: ["Untiered"],
    heldItems: [],
    abilities: { main: ["Static"], hidden: "Lightningrod" },
    moves: [],
    evolutions: [],
    locations: [],
    ...overrides,
  };
}

export function createMockTeamMember(
  overrides?: Partial<TeamMember>
): TeamMember {
  return {
    name: "Pikachu",
    item: "Light Ball",
    ability: "Static",
    nature: "Jolly",
    evs: "252 Atk / 252 Spe",
    ivs: "31/31/31/31/31/31",
    moves: ["Volt Tackle"],
    ...overrides,
  };
}

export function createMockTeam(overrides?: Partial<Team>): Team {
  return {
    id: "team-1",
    name: "Test Team",
    region: "Kanto",
    members: [],
    status: "approved",
    isPublic: true,
    strategies: {},
    enemyPools: {},
    ...overrides,
  };
}

export function createMockPokedexContext(
  overrides?: Partial<PokedexContextType>
): PokedexContextType {
  return {
    pokemonNames: ["Pikachu"],
    abilityNames: ["Static"],
    itemNames: ["Light Ball"],
    allPokemonData: [],
    pokemonMap: new Map([["Pikachu", createMockPokemon()]]),
    pokemonColorMap: { Pikachu: "#F8D030" },
    isLoading: false,
    fullList: [],
    refetch: vi.fn(async () => undefined),
    getPokemonDetails: vi.fn(async () => null),
    ...overrides,
  };
}

export function createMockSuperTrainerTeam(
  overrides?: Partial<SuperTrainerTeam>
): SuperTrainerTeam {
  return {
    pokemonNames: ["Pikachu"],
    pokemonStrategies: {
      Pikachu: [{ id: "1", type: "text", description: "Step 1" }],
    },
    ...overrides,
  };
}

export function createMockSuperTrainer(
  overrides?: Partial<SuperTrainer>
): SuperTrainer {
  return {
    name: "Trainer 1",
    region: "Kanto",
    type: "Various",
    image: "img.png",
    teams: {
      Hard: createMockSuperTrainerTeam(),
    },
    ...overrides,
  };
}

export function createMockRaidBuild(overrides?: Partial<RaidBuild>): RaidBuild {
  return {
    name: "Pikachu",
    item: "Light Ball",
    ability: "Static",
    nature: "Jolly",
    evs: "252 Atk / 252 Spe",
    ivs: "31/31/31/31/31/31",
    moves: ["Volt Tackle"],
    ...overrides,
  };
}

export function createMockRaidStrategy(
  overrides?: Partial<RaidStrategy>
): RaidStrategy {
  return {
    id: "1",
    label: "Main",
    roles: {},
    recommended: [createMockRaidBuild()],
    ...overrides,
  };
}

export function createMockRaid(overrides?: Partial<Raid>): Raid {
  return {
    name: "Pikachu",
    stars: 5,
    moves: ["Thunderbolt"],
    teamStrategies: [createMockRaidStrategy()],
    locations: {},
    mechanics: null,
    ...overrides,
  };
}

export function createMockPickupLocation(
  overrides?: Partial<PickupLocation>
): PickupLocation {
  return {
    name: "Route 1",
    items: { Common: ["Potion"] },
    ...overrides,
  };
}

export function createMockPickupRegion(
  overrides?: Partial<PickupRegion>
): PickupRegion {
  return {
    id: "kanto",
    name: "Kanto",
    locations: [createMockPickupLocation()],
    ...overrides,
  };
}

export function createMockTrainerRerunData(
  overrides?: Partial<TrainerRerunData>
): TrainerRerunData {
  return {
    intro: { title: "Rerun Guide", description: ["Desc 1"] },
    requirements: { title: "Reqs", items: ["Item 1"] },
    tips_tricks: { title: "Tips", items: ["Tip 1"] },
    regions: [
      {
        name: "Kanto",
        routes: [
          {
            name: "Route 1",
            trainers: [{ name: "Youngster Joey", money: 500 }],
          },
        ],
      },
    ],
    ...overrides,
  };
}

export function createMockAppUser(overrides?: Partial<AppUser>): AppUser {
  return {
    uid: "user123",
    email: "user@test.com",
    displayName: "Test User",
    ...overrides,
  };
}

export function createMockAuthContext(
  overrides?: Partial<AuthContextType>
): AuthContextType {
  return {
    currentUser: createMockAppUser(),
    isAdmin: false,
    loading: false,
    logout: vi.fn(async () => undefined),
    googleSignIn: vi.fn(async () => undefined),
    ...overrides,
  };
}

export function createMockMoveMaster(
  overrides?: Partial<MoveMaster>
): MoveMaster {
  return {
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
    ...overrides,
  };
}

export function createMockMovesContext(
  overrides?: Partial<MovesContextType>
): MovesContextType {
  const moves = overrides?.moves ?? [createMockMoveMaster()];
  const movesById =
    overrides?.movesById ?? new Map(moves.map((m) => [m.id, m]));
  const movesByName =
    overrides?.movesByName ??
    new Map(moves.map((m) => [m.name.toLowerCase(), m]));
  return {
    moves,
    movesById,
    movesByName,
    isLoading: false,
    refetch: vi.fn(async () => undefined),
    ...overrides,
  };
}

export function createMockUseUserTeamsReturn(
  overrides?: Partial<UseUserTeamsReturn>
): UseUserTeamsReturn {
  return {
    teams: [],
    loading: false,
    error: null,
    refetch: vi.fn(async () => []),
    createTeam: vi.fn(async () => "new-id"),
    deleteTeam: vi.fn(async () => undefined),
    updateStatus: vi.fn(async () => undefined),
    authLoading: false,
    currentUser: createMockAppUser(),
    ...overrides,
  };
}

export function createMockUseTeamEditorReturn(
  overrides?: Partial<UseTeamEditorReturn>
): UseTeamEditorReturn {
  return {
    team: createMockTeam(),
    setTeam: vi.fn(),
    loading: false,
    saving: false,
    saveTeam: vi.fn(async () => undefined),
    ...overrides,
  };
}

export function createMockDocumentSnapshot<T = unknown>(
  id: string,
  data: T | null
): DocumentSnapshot {
  return {
    id,
    exists: () => data !== null,
    data: () => data,
    ref: { id },
  } as unknown as DocumentSnapshot;
}

export function createMockQuerySnapshot<T = unknown>(
  docs: { id: string; data: T; userId?: string }[]
): QuerySnapshot {
  const mappedDocs = docs.map((doc) => ({
    id: doc.id,
    data: () => doc.data,
    ref: {
      id: doc.id,
      parent: {
        id: "teams",
        parent: {
          id: doc.userId || "user123",
        },
      },
    },
  }));

  return {
    empty: docs.length === 0,
    docs: mappedDocs,
    forEach: (cb: (doc: (typeof mappedDocs)[number]) => void) => {
      mappedDocs.forEach(cb);
    },
  } as unknown as QuerySnapshot;
}

export function createMockStrategyStep(
  overrides?: Partial<StrategyStep>
): StrategyStep {
  return StrategyStepSchema.parse({
    id: "step-1",
    type: "main",
    description: "Default strategy step",
    ...overrides,
  });
}

export const mockPokemonList: Pokemon[] = [
  PokemonSchema.parse(
    createMockPokemon({
      id: 87,
      dexId: 87,
      name: "Dewgong",
      types: ["Water", "Ice"],
      catchRate: 75,
      height: 17,
      weight: 1200,
      eggGroups: ["Water A", "Field"],
      heldItems: [{ id: 5153, name: "Aspear Berry" }],
      abilities: { main: ["Thick Fat", "Hydration"], hidden: "Ice Body" },
      baseStats: { hp: 90, atk: 70, def: 80, spa: 70, spd: 95, spe: 70 },
      yields: {
        exp: 166,
        evHp: 0,
        evAtk: 0,
        evDef: 0,
        evSpa: 0,
        evSpd: 2,
        evSpe: 0,
      },
      moves: [
        { id: 58, name: "Ice Beam", learnMethod: "TM" },
        { id: 57, name: "Surf", learnMethod: "TM" },
        { id: 329, name: "Sheer Cold", learnMethod: "level", level: 65 },
        { id: 156, name: "Rest", learnMethod: "level", level: 27 },
      ],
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
    })
  ),
  PokemonSchema.parse(
    createMockPokemon({
      id: 131,
      dexId: 131,
      name: "Lapras",
      types: ["Water", "Ice"],
      expType: "Slow",
      catchRate: 45,
      height: 25,
      weight: 2200,
      eggGroups: ["Monster", "Water A"],
      heldItems: [{ id: 5243, name: "Mystic Water" }],
      abilities: { main: ["Water Absorb", "Shell Armor"], hidden: "Hydration" },
      baseStats: { hp: 130, atk: 85, def: 80, spa: 85, spd: 95, spe: 60 },
      yields: {
        exp: 187,
        evHp: 2,
        evAtk: 0,
        evDef: 0,
        evSpa: 0,
        evSpd: 0,
        evSpe: 0,
      },
      moves: [
        { id: 56, name: "Hydro Pump", learnMethod: "level", level: 43 },
        { id: 58, name: "Ice Beam", learnMethod: "level", level: 32 },
        { id: 85, name: "Thunderbolt", learnMethod: "TM" },
        { id: 47, name: "Sing", learnMethod: "level", level: 1 },
      ],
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
    })
  ),
  PokemonSchema.parse(
    createMockPokemon({
      id: 91,
      dexId: 91,
      name: "Cloyster",
      types: ["Water", "Ice"],
      expType: "Slow",
      catchRate: 60,
      height: 15,
      weight: 1325,
      eggGroups: ["Water C"],
      heldItems: [{ id: 5088, name: "Pearl" }],
      abilities: { main: ["Skill Link", "Shell Armor"], hidden: "Overcoat" },
      baseStats: { hp: 50, atk: 95, def: 180, spa: 85, spd: 45, spe: 70 },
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
    })
  ),
  PokemonSchema.parse(
    createMockPokemon({
      id: 6,
      dexId: 6,
      name: "Charizard",
      types: ["Fire", "Flying"],
      expType: "Medium Slow",
      catchRate: 45,
      genderRatio: 31,
      height: 17,
      weight: 905,
      eggGroups: ["Monster", "Dragon"],
      abilities: { main: ["Blaze"], hidden: "Solar Power" },
      baseStats: { hp: 78, atk: 84, def: 78, spa: 109, spd: 85, spe: 100 },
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
    })
  ),
  PokemonSchema.parse(
    createMockPokemon({
      id: 121,
      dexId: 121,
      name: "Starmie",
      types: ["Water", "Psychic"],
      expType: "Slow",
      catchRate: 60,
      genderRatio: 255,
      height: 11,
      weight: 800,
      eggGroups: ["Water C"],
      heldItems: [{ id: 5090, name: "Stardust" }],
      abilities: { main: ["Natural Cure", "Illuminate"], hidden: "Analytic" },
      baseStats: { hp: 60, atk: 75, def: 85, spa: 100, spd: 85, spe: 115 },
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
    })
  ),
];

export const mockMovesList: MoveMaster[] = [
  MoveMasterSchema.parse(
    createMockMoveMaster({
      id: 58,
      name: "Ice Beam",
      type: "Ice",
      category: "Special",
      power: 90,
      pp: 10,
    })
  ),
  MoveMasterSchema.parse(
    createMockMoveMaster({
      id: 57,
      name: "Surf",
      type: "Water",
      category: "Special",
      power: 90,
      pp: 15,
    })
  ),
  MoveMasterSchema.parse(
    createMockMoveMaster({
      id: 329,
      name: "Sheer Cold",
      type: "Ice",
      category: "Special",
      power: 0,
      accuracy: 30,
      pp: 5,
    })
  ),
  MoveMasterSchema.parse(
    createMockMoveMaster({
      id: 156,
      name: "Rest",
      type: "Psychic",
      category: "Status",
      power: 0,
      accuracy: 0,
      pp: 10,
    })
  ),
  MoveMasterSchema.parse(
    createMockMoveMaster({
      id: 85,
      name: "Thunderbolt",
      type: "Electric",
      category: "Special",
      power: 90,
      pp: 15,
    })
  ),
  MoveMasterSchema.parse(
    createMockMoveMaster({
      id: 56,
      name: "Hydro Pump",
      type: "Water",
      category: "Special",
      power: 110,
      accuracy: 80,
      pp: 5,
    })
  ),
  MoveMasterSchema.parse(
    createMockMoveMaster({
      id: 53,
      name: "Flamethrower",
      type: "Fire",
      category: "Special",
      power: 90,
      pp: 15,
    })
  ),
  MoveMasterSchema.parse(
    createMockMoveMaster({
      id: 370,
      name: "Close Combat",
      type: "Fighting",
      category: "Physical",
      power: 120,
      pp: 5,
    })
  ),
  MoveMasterSchema.parse(
    createMockMoveMaster({
      id: 446,
      name: "Stealth Rock",
      type: "Rock",
      category: "Status",
      power: 0,
      accuracy: 0,
      pp: 20,
    })
  ),
];

const dewgongStrategySteps: StrategyStep[] = [
  createMockStrategyStep({
    id: "lorelei-dewgong-step-1",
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
          createMockStrategyStep({
            id: "lorelei-dewgong-substep-1",
            player: "Use Rock Blast to knock out Dewgong.",
            description:
              "Click Rock Blast immediately for a clean multi-hit knockout.",
            notes: "Guaranteed KO after Shell Smash boost.",
          }),
        ],
      },
    ],
  }),
  createMockStrategyStep({
    id: "lorelei-dewgong-step-2",
    player: "Cast Thunderbolt with Starmie if Cloyster is down.",
    description: "Cast Thunderbolt with Starmie.",
    notes:
      "Deals 80-95% HP damage. Finish off with Surf or a second Thunderbolt.",
    warning: "Dewgong may use Rest if HP drops below 25%.",
  }),
];

export const mockApprovedTeams: Team[] = [
  TeamSchema.parse(
    createMockTeam({
      id: "team-kanto-elite4-lorelei",
      userId: "trainer-pro-1",
      name: "Kanto E4 Speed Clear (Lorelei Counter)",
      createdAt: new Date("2026-01-15T10:00:00.000Z"),
      updatedAt: new Date("2026-02-01T12:00:00.000Z"),
      members: [
        createMockTeamMember({
          name: "Starmie",
          item: "Life Orb",
          ability: "Natural Cure",
          nature: "Timid",
          evs: "252 SpA / 4 SpD / 252 Spe",
          ivs: "31/0/31/31/31/31",
          moves: ["Thunderbolt", "Ice Beam", "Hydro Pump", "Psychic"],
          dexId: 121,
        }),
        createMockTeamMember({
          name: "Cloyster",
          item: "Focus Sash",
          ability: "Skill Link",
          nature: "Adamant",
          evs: "252 Atk / 4 Def / 252 Spe",
          moves: ["Shell Smash", "Icicle Spear", "Rock Blast", "Ice Shard"],
          dexId: 91,
        }),
        createMockTeamMember({
          name: "Charizard",
          item: "Choice Specs",
          ability: "Solar Power",
          nature: "Timid",
          evs: "252 SpA / 4 SpD / 252 Spe",
          ivs: "31/0/31/31/31/31",
          moves: ["Flamethrower", "Air Slash", "Dragon Pulse", "Solar Beam"],
          dexId: 6,
        }),
      ],
      enemyPools: {
        Lorelei: ["Dewgong", "Cloyster", "Lapras"],
        Bruno: ["Onix", "Hitmonchan", "Hitmonlee", "Machamp"],
      },
      strategies: {
        Lorelei: {
          Dewgong: dewgongStrategySteps,
          Lapras: [
            createMockStrategyStep({
              id: "lorelei-lapras-step-1",
              type: "action",
              description:
                "Switch to Cloyster, setup Shell Smash, and sweep with Rock Blast.",
            }),
          ],
          Cloyster: [
            createMockStrategyStep({
              id: "lorelei-cloyster-step-1",
              type: "action",
              description:
                "Use Special Electric moves; Cloyster has weak Sp. Def (45).",
            }),
          ],
        },
      },
    })
  ),
  TeamSchema.parse(
    createMockTeam({
      id: "team-general-rerun-balanced",
      userId: "trainer-pro-2",
      name: "All-Round Competitive Balanced Team",
      createdAt: new Date("2026-02-10T08:30:00.000Z"),
      updatedAt: new Date("2026-02-12T14:20:00.000Z"),
      members: [
        createMockTeamMember({
          name: "Charizard",
          item: "Heavy-Duty Boots",
          ability: "Blaze",
          evs: "252 Atk / 4 Def / 252 Spe",
          moves: ["Flare Blitz", "Dragon Dance", "Earthquake", "Roost"],
          dexId: 6,
        }),
        createMockTeamMember({
          name: "Lapras",
          item: "Leftovers",
          ability: "Water Absorb",
          nature: "Modest",
          evs: "248 HP / 252 SpA / 8 SpD",
          ivs: "31/0/31/31/31/31",
          moves: ["Freeze-Dry", "Surf", "Thunderbolt", "Ice Shard"],
          dexId: 131,
        }),
      ],
      enemyPools: { Bruno: ["Machamp", "Hitmonlee"] },
      strategies: {
        Bruno: {
          Machamp: [
            createMockStrategyStep({
              id: "bruno-machamp-step-1",
              type: "action",
              description:
                "Lead with Flying/Psychic move to KO before Dynamic Punch.",
            }),
          ],
        },
      },
    })
  ),
];

export const mockBossFightsList: BossFight[] = [
  BossFightSchema.parse(
    createMockBossFight({
      name: "Cynthia",
      region: "Sinnoh",
      type: "Dragon",
      image: "cynthia.png",
      teams: {
        "Standard Team": createMockBossFightTeam({
          pokemonNames: ["Lapras", "Charizard"],
          pokemonStrategies: {
            Lapras: [
              createMockStrategyStep({
                id: "boss-cynthia-lapras-1",
                player: "Lead with Starmie and use Thunderbolt.",
                description: "Use Thunderbolt to pressure Lapras immediately.",
                warning: "Watch out for Freeze-Dry.",
              }),
            ],
            Charizard: ["Set Stealth Rock early and KO with Surf."],
          },
        }),
      },
    })
  ),
  BossFightSchema.parse(
    createMockBossFight({
      name: "Red",
      region: "Kanto",
      type: "Fire",
      image: "red.png",
      teams: {
        "Mt. Silver Team": createMockBossFightTeam({
          pokemonNames: ["Cloyster", "Starmie"],
          pokemonStrategies: {
            Cloyster: [
              createMockStrategyStep({
                id: "boss-red-cloyster-1",
                player: "Use Thunderbolt with Starmie.",
                description: "Target Cloyster's low Special Defense.",
              }),
            ],
            Starmie: ["Hit with Thunderbolt or Crunch."],
          },
        }),
      },
    })
  ),
];

export const mockSuperTrainersList: SuperTrainer[] = [
  SuperTrainerSchema.parse(
    createMockSuperTrainer({
      name: "Morimoto",
      region: "Unova",
      type: "Normal",
      image: "morimoto.png",
      teams: {
        "Daily Team": createMockSuperTrainerTeam({
          pokemonNames: ["Dewgong", "Charizard"],
          pokemonStrategies: {
            Dewgong: [
              createMockStrategyStep({
                id: "st-morimoto-dewgong-1",
                player: "Use Close Combat or Thunderbolt.",
                description:
                  "Break through Dewgong's bulk with super-effective STAB.",
                warning: "Watch out for Thick Fat.",
              }),
            ],
            Charizard: [
              createMockStrategyStep({
                id: "st-morimoto-charizard-1",
                player: "Use Surf or Rock Blast.",
                description:
                  "Punish Charizard's 4x Rock weakness or Water weakness.",
              }),
            ],
          },
        }),
      },
    })
  ),
  SuperTrainerSchema.parse(
    createMockSuperTrainer({
      name: "Steven",
      region: "Hoenn",
      type: "Steel",
      image: "steven.png",
      teams: {
        "Rematch Team": createMockSuperTrainerTeam({
          pokemonNames: ["Cloyster"],
          pokemonStrategies: {
            Cloyster: [
              createMockStrategyStep({
                id: "st-steven-cloyster-1",
                player: "Use Special Electric moves.",
                description: "KO Cloyster before Shell Smash.",
              }),
            ],
          },
        }),
      },
    })
  ),
];

export const mockRaidsList: Raid[] = [
  RaidSchema.parse(
    createMockRaid({
      name: "Charizard",
      moves: ["Flamethrower", "Air Slash", "Dragon Pulse", "Solar Beam"],
      teamStrategies: [
        createMockRaidStrategy({
          id: "charizard-rain",
          label: "Rain Sweep",
          roles: {
            "Player 1": ["Lead Starmie with Surf"],
            "Player 2": ["Support with Lapras"],
          },
          recommended: [
            createMockRaidBuild({
              name: "Starmie",
              player: "Player 1",
              item: "Life Orb",
              ability: "Natural Cure",
              nature: "Timid",
              evs: "252 SpA / 4 SpD / 252 Spe",
              ivs: "31/0/31/31/31/31",
              moves: ["Surf", "Hydro Pump", "Thunderbolt", "Ice Beam"],
              order: 1,
            }),
          ],
        }),
      ],
      locations: {
        Kanto: { area: "Mt. Ember", requirements: ["Surf", "Rock Smash"] },
      },
      mechanics: {
        ability: "Solar Power",
        heldItem: "Charcoal",
        notes: "Sets harsh sunlight at 50% HP.",
        thresholds: { "50%": "Triggers Sunny Day" },
      },
    })
  ),
  RaidSchema.parse(
    createMockRaid({
      name: "Lapras",
      stars: 4,
      moves: ["Hydro Pump", "Ice Beam", "Thunderbolt", "Sing"],
      teamStrategies: [
        createMockRaidStrategy({
          id: "lapras-electric",
          label: "Electric Offense",
          roles: { "Player 1": ["Spam Thunderbolt"] },
          recommended: [
            createMockRaidBuild({
              name: "Cloyster",
              player: "Player 1",
              item: "Focus Sash",
              ability: "Skill Link",
              nature: "Adamant",
              evs: undefined,
              ivs: undefined,
              moves: ["Shell Smash", "Rock Blast"],
              order: 1,
            }),
          ],
        }),
      ],
      locations: { Kanto: "Icefall Cave" },
      mechanics: {
        ability: "Water Absorb",
        notes: "Avoid Water-type attacks.",
      },
    })
  ),
];

export const mockPickupRegionsList: PickupRegion[] = [
  PickupRegionSchema.parse(
    createMockPickupRegion({
      id: "kanto",
      name: "Kanto",
      note: "Best spots for early Pickup farming.",
      locations: [
        createMockPickupLocation({
          name: "Berry Forest",
          items: {
            Common: ["Oran Berry", "Super Potion"],
            Rare: ["Leftovers", "PP Up"],
          },
        }),
      ],
    })
  ),
  PickupRegionSchema.parse(
    createMockPickupRegion({
      id: "hoenn",
      name: "Hoenn",
      locations: [
        createMockPickupLocation({
          name: "Route 119",
          items: { Common: ["Hyper Potion"], Rare: ["Rare Candy"] },
        }),
      ],
    })
  ),
];

export const mockTrainerRerunData: TrainerRerunData =
  TrainerRerunDataSchema.parse(
    createMockTrainerRerunData({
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
    })
  );
