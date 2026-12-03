import type { DocumentSnapshot, QuerySnapshot } from "firebase/firestore/lite";
import { vi } from "vitest";

import type { AuthContextType } from "@/context/AuthContext";
import type { MovesContextType } from "@/context/MovesContext";
import type { PokedexContextType } from "@/context/PokedexContext";
import type { UseTeamEditorReturn } from "@/pages/my-teams/hooks/useTeamEditor";
import type { UseUserTeamsReturn } from "@/pages/my-teams/hooks/useUserTeams";
import type { AppUser } from "@/types/auth";
import type { BossFight, BossFightTeam } from "@/types/bossFights";
import type { PickupLocation, PickupRegion } from "@/types/pickup";
import type { MoveMaster, Pokemon } from "@/types/pokemon";
import type { Raid, RaidBuild, RaidStrategy } from "@/types/raids";
import type { SuperTrainer, SuperTrainerTeam } from "@/types/superTrainers";
import type { Team, TeamMember } from "@/types/teams";
import type { TrainerRerunData } from "@/types/trainerRerun";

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
    createTeam: vi.fn(async () => "new-id"),
    deleteTeam: vi.fn(async () => undefined),
    authLoading: false,
    currentUser: createMockAppUser(),
    refreshTeams: vi.fn(async () => undefined),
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
