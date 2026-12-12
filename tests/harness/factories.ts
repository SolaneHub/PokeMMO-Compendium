import type { Move, Pokemon } from "@/types/pokemon";
import type { Raid } from "@/types/raids";

export function createMockPokemon(overrides: Partial<Pokemon> = {}): Pokemon {
  return {
    id: 1,
    dexId: 1,
    name: "Bulbasaur",
    types: ["Grass", "Poison"],
    obtainable: true,
    expType: "Medium Slow",
    catchRate: 45,
    genderRatio: 31,
    height: 7,
    weight: 69,
    eggGroups: ["Monster", "Grass"],
    abilities: {
      main: ["Overgrow"],
      hidden: "Chlorophyll",
    },
    baseStats: {
      hp: 45,
      atk: 49,
      def: 49,
      spa: 65,
      spd: 65,
      spe: 45,
    },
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
    ...overrides,
  };
}

export function createMockMove(overrides: Partial<Move> = {}): Move {
  return {
    id: 1,
    name: "Tackle",
    type: "Normal",
    category: "Physical",
    power: 40,
    accuracy: 100,
    pp: 35,
    priority: 0,
    trueDamage: false,
    ...overrides,
  } as Move;
}

export const createMockMoveMaster = createMockMove;

export function createMockRaid(overrides: Partial<Raid> = {}): Raid {
  return {
    id: "mock-raid",
    name: "Mock Raid",
    stars: 3,
    pokemon: "Gengar",
    types: ["Ghost", "Poison"],
    ability: "Cursed Body",
    nature: "Timid",
    moves: ["Shadow Ball", "Sludge Bomb"],
    strategies: [],
    ...overrides,
  } as Raid;
}
