import { z } from "zod";

export const PokemonTypeSchema = z.enum([
  "Normal",
  "Fighting",
  "Flying",
  "Poison",
  "Ground",
  "Rock",
  "Bug",
  "Ghost",
  "Steel",
  "Fire",
  "Water",
  "Grass",
  "Electric",
  "Psychic",
  "Ice",
  "Dragon",
  "Dark",
  "Fairy",
  "Various",
  "",
]);
export type PokemonType = z.infer<typeof PokemonTypeSchema>;

export const MoveCategorySchema = z.enum(["Physical", "Special", "Status"]);
export type MoveCategory = z.infer<typeof MoveCategorySchema>;

export const MoveLearnMethodSchema = z.enum([
  "level",
  "TM",
  "EGG",
  "TUTOR",
  "EVOLVE",
  "PREVO",
  "SPECIAL",
  "EGG & ITEM",
]);
export type MoveLearnMethod = z.infer<typeof MoveLearnMethodSchema>;

export const BaseStatsSchema = z.object({
  hp: z.number(),
  atk: z.number(),
  def: z.number(),
  spa: z.number(),
  spd: z.number(),
  spe: z.number(),
});

export const PokemonYieldsSchema = z.object({
  exp: z.number(),
  evHp: z.number(),
  evAtk: z.number(),
  evDef: z.number(),
  evSpa: z.number(),
  evSpd: z.number(),
  evSpe: z.number(),
});

export const PokemonAbilitiesSchema = z.object({
  main: z.array(z.string()),
  hidden: z.string().nullable(),
});

export const HeldItemSchema = z.object({
  id: z.number(),
  name: z.string(),
});

export const MoveSchema = z.object({
  id: z.number(),
  name: z.string(),
  type: PokemonTypeSchema,
  category: MoveCategorySchema,
  power: z.number(),
  accuracy: z.number(),
  pp: z.number(),
  priority: z.number().default(0),
  targetType: z.number().default(0),
  trueDamage: z.boolean().default(false),
});

// Alias for compatibility where MoveMaster name is used
export const MoveMasterSchema = MoveSchema;

export const PokemonMoveSchema = z.object({
  id: z.number(),
  name: z.string(),
  learnMethod: MoveLearnMethodSchema,
  level: z.number().optional(),
});

export const EvolutionSchema = z.object({
  id: z.number(),
  name: z.string(),
  type: z.string(),
  val: z.number(),
  itemName: z.string().optional(),
});

export const LocationSchema = z.object({
  region: z.string(),
  location: z.string(),
  type: z.string(),
  minLevel: z.number(),
  maxLevel: z.number(),
  season: z.string(),
  rarityMorning: z.string(),
  rarityDay: z.string(),
  rarityNight: z.string(),
  isHorde3x: z.boolean().optional(),
  isHorde5x: z.boolean().optional(),
});

export const PokemonFormSchema = z.object({
  formId: z.number(),
  id: z.number(),
  name: z.string(),
  isCostume: z.boolean(),
  isReleased: z.boolean(),
});

export const PokemonSchema = z.object({
  id: z.number(),
  dexId: z.number(),
  name: z.string(),
  types: z.preprocess((val) => val || [], z.array(PokemonTypeSchema)),
  obtainable: z.boolean().default(true),
  expType: z.string().default(""),
  catchRate: z.number().default(0),
  genderRatio: z.number().default(255),
  height: z.number().default(0),
  weight: z.number().default(0),
  eggGroups: z.preprocess((val) => val || [], z.array(z.string())),
  abilities: z.preprocess(
    (val) => val || { main: [], hidden: null },
    PokemonAbilitiesSchema
  ),
  baseStats: z.preprocess(
    (val) => val || { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
    BaseStatsSchema
  ),
  yields: z.preprocess(
    (val) =>
      val || {
        exp: 0,
        evHp: 0,
        evAtk: 0,
        evDef: 0,
        evSpa: 0,
        evSpd: 0,
        evSpe: 0,
      },
    PokemonYieldsSchema
  ),
  tiers: z.preprocess((val) => val || [], z.array(z.string())),
  heldItems: z.preprocess((val) => val || [], z.array(HeldItemSchema)),
  evolutions: z.preprocess((val) => val || [], z.array(EvolutionSchema)),
  moves: z.preprocess((val) => val || [], z.array(PokemonMoveSchema)),
  locations: z.preprocess((val) => val || [], z.array(LocationSchema)),
  forms: z.array(PokemonFormSchema).optional(),
  _isFullData: z.boolean().optional(),
});

export type BaseStats = z.infer<typeof BaseStatsSchema>;
export type PokemonYields = z.infer<typeof PokemonYieldsSchema>;
export type PokemonAbilities = z.infer<typeof PokemonAbilitiesSchema>;
export type HeldItem = z.infer<typeof HeldItemSchema>;
export type Move = z.output<typeof MoveSchema>;
export type MoveMaster = Move;
export type PokemonMove = z.infer<typeof PokemonMoveSchema>;
export type Evolution = z.infer<typeof EvolutionSchema>;
export type Location = z.infer<typeof LocationSchema>;
export type PokemonForm = z.infer<typeof PokemonFormSchema>;
export type Pokemon = z.output<typeof PokemonSchema>;
