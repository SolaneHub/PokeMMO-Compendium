import type { MoveLearnMethod, Pokemon } from "@/types/pokemon";

export const INITIAL_POKEMON_STATE: Pokemon = {
  id: 0,
  dexId: 0,
  name: "",
  types: [],
  obtainable: true,
  expType: "Medium Fast",
  catchRate: 45,
  genderRatio: 127,
  height: 0,
  weight: 0,
  eggGroups: [],
  abilities: { main: [], hidden: null },
  baseStats: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
  yields: {
    exp: 0,
    evHp: 0,
    evAtk: 0,
    evDef: 0,
    evSpa: 0,
    evSpd: 0,
    evSpe: 0,
  },
  tiers: ["Untiered"],
  heldItems: [],
  evolutions: [],
  moves: [],
  locations: [],
};

export const LEARN_METHODS: MoveLearnMethod[] = [
  "level",
  "TM",
  "EGG",
  "TUTOR",
  "EVOLVE",
  "PREVO",
  "SPECIAL",
  "EGG & ITEM",
];
