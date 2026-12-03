import fc from "fast-check";
import { describe, expect, it } from "vitest";

import { MoveSchema, PokemonSchema } from "@/types/pokemon";
import {
  type RawDumpAbility,
  type RawDumpEvolution,
  type RawDumpForm,
  type RawDumpHeldItem,
  type RawDumpLocation,
  type RawDumpMonster,
  type RawDumpMove,
  type RawDumpSkill,
  transformDumpMonsters,
  transformDumpSkills,
} from "@/utils/dumpTransformer";

const FUZZ_OPTIONS = { numRuns: 100, seed: 42 } as const;

const arbitraryTypeString = fc.oneof(
  fc.constantFrom(
    "Normal",
    "Fire",
    "WATER",
    "grass",
    "Electric",
    "Psychic",
    "Dragon",
    "Fairy",
    "Various",
    "",
    "UnknownType",
    "Shadow"
  ),
  fc.string({ maxLength: 12 })
);

const arbitraryDamageType = fc.oneof(
  fc.constantFrom("Physical", "Special", "Status", "physical", "OTHER", ""),
  fc.string({ maxLength: 12 })
);

const arbitraryLearnMethod = fc.oneof(
  fc.constantFrom(
    "level",
    "TM",
    "TM??",
    "EGG",
    "TUTOR",
    "EVOLVE",
    "PREVO",
    "SPECIAL",
    "EGG & ITEM",
    "UNKNOWN",
    ""
  ),
  fc.string({ maxLength: 12 })
);

const arbitraryRawSkill: fc.Arbitrary<RawDumpSkill> = fc.record({
  id: fc.integer({ min: 1, max: 10_000 }),
  name: fc.string({ minLength: 1, maxLength: 30 }),
  skill_damage_type: arbitraryDamageType,
  base_power: fc.oneof(
    fc.integer({ min: 0, max: 250 }),
    fc.constant(undefined as unknown as number)
  ),
  base_accuracy: fc.oneof(
    fc.integer({ min: 0, max: 100 }),
    fc.constant(undefined as unknown as number)
  ),
  base_pp: fc.oneof(
    fc.integer({ min: 0, max: 40 }),
    fc.constant(undefined as unknown as number)
  ),
  priority: fc.oneof(
    fc.integer({ min: -7, max: 7 }),
    fc.constant(undefined as unknown as number)
  ),
  type: arbitraryTypeString,
  target_type: fc.oneof(
    fc.integer({ min: 0, max: 10 }),
    fc.constant(undefined as unknown as number)
  ),
  true_damage: fc.oneof(
    fc.boolean(),
    fc.constant(undefined as unknown as boolean)
  ),
});

const arbitraryRawAbility: fc.Arbitrary<RawDumpAbility> = fc.record({
  id: fc.integer({ min: 0, max: 300 }),
  name: fc.oneof(
    fc.constantFrom("--", "", "Overgrow", "Blaze", "Intimidate", "Levitate"),
    fc.string({ maxLength: 20 })
  ),
});

const arbitraryRawForm: fc.Arbitrary<RawDumpForm> = fc.record({
  form_id: fc.integer({ min: 0, max: 20 }),
  id: fc.integer({ min: 1, max: 999 }),
  name: fc.string({ maxLength: 25 }),
  is_costume: fc.boolean(),
  is_released: fc.boolean(),
});

const arbitraryRawEvolution: fc.Arbitrary<RawDumpEvolution> = fc.record(
  {
    id: fc.integer({ min: 1, max: 999 }),
    name: fc.string({ minLength: 1, maxLength: 20 }),
    type: fc.constantFrom("LEVEL", "ITEM", "TRADE", "HAPPINESS"),
    val: fc.integer({ min: 0, max: 100 }),
    item_name: fc.string({ minLength: 1, maxLength: 20 }),
  },
  { requiredKeys: ["id", "name", "type", "val"] }
);

const arbitraryRawMove: fc.Arbitrary<RawDumpMove> = fc.record(
  {
    id: fc.integer({ min: 1, max: 1000 }),
    name: fc.string({ minLength: 1, maxLength: 25 }),
    type: arbitraryLearnMethod,
    level: fc.integer({ min: 1, max: 100 }),
  },
  { requiredKeys: ["id", "name", "type"] }
);

const arbitraryRawHeldItem: fc.Arbitrary<RawDumpHeldItem> = fc.record({
  id: fc.integer({ min: 1, max: 500 }),
  name: fc.string({ minLength: 1, maxLength: 25 }),
});

const arbitraryRawLocation: fc.Arbitrary<RawDumpLocation> = fc.record(
  {
    form: fc.integer({ min: 0, max: 5 }),
    type: fc.constantFrom("Grass", "Water", "Cave", "Fishing"),
    region_id: fc.integer({ min: 0, max: 4 }),
    region_name: fc.constantFrom("Kanto", "Johto", "Hoenn", "Sinnoh", "Unova"),
    location_id: fc.integer({ min: 1, max: 200 }),
    location_name: fc.string({ maxLength: 25 }),
    location_name_full: fc.constantFrom(
      "Route 1",
      "Cerulean Cave",
      "Safari Zone"
    ),
    min_level: fc.integer({ min: 1, max: 50 }),
    max_level: fc.integer({ min: 5, max: 100 }),
    season: fc.constantFrom("Spring", "Summer", "Autumn", "Winter", "Any"),
    is_horde_3x: fc.boolean(),
    is_horde_5x: fc.boolean(),
    rarity_flags: fc.integer({ min: 0, max: 15 }),
    rarity_morning: fc.constantFrom("Common", "Uncommon", "Rare", "Very Rare"),
    rarity_day: fc.constantFrom("Common", "Uncommon", "Rare", "Very Rare"),
    rarity_night: fc.constantFrom("Common", "Uncommon", "Rare", "Very Rare"),
  },
  {
    requiredKeys: [
      "type",
      "region_name",
      "location_name_full",
      "min_level",
      "max_level",
      "season",
      "rarity_morning",
      "rarity_day",
      "rarity_night",
    ],
  }
);

const arbitraryMonsterId = fc.oneof(
  fc.integer({ min: -50, max: 0 }),
  fc.integer({ min: 1, max: 649 }),
  fc.integer({ min: 650, max: 667 }),
  fc.integer({ min: 668, max: 999 }),
  fc.integer({ min: 1000, max: 2000 })
);

const arbitraryRawMonster: fc.Arbitrary<RawDumpMonster> = fc.record(
  {
    id: arbitraryMonsterId,
    name: fc.string({ minLength: 1, maxLength: 30 }),
    exp_type: fc.integer({ min: 0, max: 5 }),
    exp_type_name: fc.constantFrom("Medium Fast", "Slow", "Fast", ""),
    catch_rate: fc.oneof(
      fc.integer({ min: 0, max: 255 }),
      fc.constant(undefined as unknown as number)
    ),
    obtainable: fc.oneof(
      fc.boolean(),
      fc.constant(undefined as unknown as boolean)
    ),
    gender_ratio: fc.oneof(
      fc.integer({ min: 0, max: 255 }),
      fc.constant(undefined as unknown as number)
    ),
    height: fc.oneof(
      fc.integer({ min: 0, max: 500 }),
      fc.constant(undefined as unknown as number)
    ),
    weight: fc.oneof(
      fc.integer({ min: 0, max: 10_000 }),
      fc.constant(undefined as unknown as number)
    ),
    egg_groups: fc.array(
      fc.oneof(
        fc.constantFrom("Monster", "water 1", "DRAGON", "  field  ", ""),
        fc.string({ maxLength: 15 })
      ),
      { maxLength: 3 }
    ),
    abilities: fc.array(arbitraryRawAbility, { maxLength: 4 }),
    forms: fc.array(arbitraryRawForm, { maxLength: 3 }),
    evolutions: fc.array(arbitraryRawEvolution, { maxLength: 3 }),
    moves: fc.array(arbitraryRawMove, { maxLength: 8 }),
    types: fc.array(arbitraryTypeString, { maxLength: 4 }),
    stats: fc.record({
      hp: fc.integer({ min: 1, max: 255 }),
      attack: fc.integer({ min: 1, max: 255 }),
      defense: fc.integer({ min: 1, max: 255 }),
      speed: fc.integer({ min: 1, max: 255 }),
      sp_attack: fc.integer({ min: 1, max: 255 }),
      sp_defense: fc.integer({ min: 1, max: 255 }),
    }),
    yields: fc.record({
      exp: fc.integer({ min: 0, max: 500 }),
      ev_hp: fc.integer({ min: 0, max: 3 }),
      ev_attack: fc.integer({ min: 0, max: 3 }),
      ev_defense: fc.integer({ min: 0, max: 3 }),
      ev_speed: fc.integer({ min: 0, max: 3 }),
      ev_sp_attack: fc.integer({ min: 0, max: 3 }),
      ev_sp_defense: fc.integer({ min: 0, max: 3 }),
    }),
    tiers: fc.array(fc.constantFrom("OU", "UU", "NU", "Untiered"), {
      maxLength: 2,
    }),
    held_items: fc.array(arbitraryRawHeldItem, { maxLength: 3 }),
    locations: fc.array(arbitraryRawLocation, { maxLength: 6 }),
  },
  {
    requiredKeys: [
      "id",
      "name",
      "catch_rate",
      "obtainable",
      "gender_ratio",
      "height",
      "weight",
    ],
  }
);

describe("dumpTransformer Fuzzer", () => {
  it("transforms arbitrary RawDumpSkill[] deterministically and satisfies MoveSchema and ID invariants", () => {
    fc.assert(
      fc.property(
        fc.uniqueArray(arbitraryRawSkill, {
          selector: (skill) => skill.id,
          minLength: 0,
          maxLength: 20,
        }),
        (rawSkills) => {
          const first = transformDumpSkills(rawSkills);
          const second = transformDumpSkills(rawSkills);

          // Determinism
          expect(first).toEqual(second);
          expect(first).toHaveLength(rawSkills.length);

          // Schema validity, non-negative IDs, no duplicate IDs
          const seenIds = new Set<number>();
          for (const move of first) {
            expect(() => MoveSchema.parse(move)).not.toThrow();
            expect(move.id).toBeGreaterThan(0);
            expect(seenIds.has(move.id)).toBe(false);
            seenIds.add(move.id);
          }
        }
      ),
      FUZZ_OPTIONS
    );
  });

  it("transforms arbitrary RawDumpMonster[] deterministically and satisfies PokemonSchema and ID invariants", () => {
    fc.assert(
      fc.property(
        fc.uniqueArray(arbitraryRawMonster, {
          selector: (monster) => monster.id,
          minLength: 0,
          maxLength: 15,
        }),
        (rawMonsters) => {
          const first = transformDumpMonsters(rawMonsters);
          const second = transformDumpMonsters(rawMonsters);

          // Determinism
          expect(first).toEqual(second);

          const expectedCount = rawMonsters.filter(
            (m) => m.id > 0 && m.id <= 999
          ).length;
          expect(first).toHaveLength(expectedCount);

          // Schema validity, positive bounded IDs, no duplicate IDs, sorted by ID
          const seenIds = new Set<number>();
          let prevId = 0;
          for (const pokemon of first) {
            expect(() => PokemonSchema.parse(pokemon)).not.toThrow();
            expect(pokemon.id).toBeGreaterThan(0);
            expect(pokemon.id).toBeLessThanOrEqual(999);
            expect(seenIds.has(pokemon.id)).toBe(false);
            seenIds.add(pokemon.id);
            expect(pokemon.id).toBeGreaterThan(prevId);
            prevId = pokemon.id;
          }
        }
      ),
      FUZZ_OPTIONS
    );
  });
});
