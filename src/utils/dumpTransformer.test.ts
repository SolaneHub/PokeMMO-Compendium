import { describe, expect, it } from "vitest";

import {
  compactLocations,
  transformDumpMonsters,
  transformDumpSkills,
} from "./dumpTransformer";

describe("dumpTransformer", () => {
  it("transforms raw skills.json entries and sorts by name", () => {
    const moves = transformDumpSkills([
      {
        id: 85,
        name: "Thunderbolt",
        skill_damage_type: "Special",
        base_power: 90,
        base_accuracy: 100,
        base_pp: 15,
        priority: 0,
        type: "ELECTRIC",
        target_type: 0,
        true_damage: false,
      },
      {
        id: 1,
        name: "Pound",
        skill_damage_type: "Physical",
        base_power: 40,
        base_accuracy: 100,
        base_pp: 35,
        priority: 0,
        type: "NORMAL",
        target_type: 0,
        true_damage: false,
      },
    ]);

    expect(moves).toHaveLength(2);
    expect(moves[0]).toEqual({
      id: 1,
      name: "Pound",
      type: "Normal",
      category: "Physical",
      power: 40,
      accuracy: 100,
      pp: 35,
      priority: 0,
      targetType: 0,
      trueDamage: false,
    });
    expect(moves[1]?.type).toBe("Electric");
  });

  it("transforms monsters, deduplicates types/abilities, maps alt forms, and excludes id >= 1000", () => {
    const pokemon = transformDumpMonsters([
      {
        id: 25,
        name: "Pikachu",
        exp_type_name: "Medium Fast",
        catch_rate: 190,
        obtainable: true,
        gender_ratio: 127,
        height: 4,
        weight: 60,
        egg_groups: ["field", "fairy"],
        abilities: [
          { id: 9, name: "Static" },
          { id: 9, name: "Static" },
          { id: 31, name: "Lightningrod" },
        ],
        evolutions: [
          {
            id: 26,
            name: "Raichu",
            type: "ITEM",
            val: 5083,
            item_name: "Thunderstone",
          },
        ],
        moves: [
          { id: 84, name: "ThunderShock", type: "level", level: 1 },
          { id: 85, name: "Thunderbolt", type: "TM??" },
        ],
        types: ["ELECTRIC", "ELECTRIC"],
        stats: {
          hp: 35,
          attack: 55,
          defense: 40,
          speed: 90,
          sp_attack: 50,
          sp_defense: 50,
        },
        yields: {
          exp: 112,
          ev_hp: 0,
          ev_attack: 0,
          ev_defense: 0,
          ev_speed: 2,
          ev_sp_attack: 0,
          ev_sp_defense: 0,
        },
        tiers: ["Untiered"],
        held_items: [{ id: 5236, name: "Light Ball" }],
        locations: [],
      },
      {
        id: 657,
        name: "Rotom",
        catch_rate: 45,
        obtainable: false,
        gender_ratio: 255,
        height: 3,
        weight: 3,
        abilities: [
          { id: 26, name: "Levitate" },
          { id: 26, name: "Levitate" },
          { id: 0, name: "--" },
        ],
        types: ["ELECTRIC", "FIRE"],
      },
      {
        id: 1000,
        name: "Pumpking",
        catch_rate: 0,
        obtainable: false,
        gender_ratio: 255,
        height: 10,
        weight: 10,
      },
    ]);

    expect(pokemon).toHaveLength(2);
    expect(pokemon[0]?.types).toEqual(["Electric"]);
    expect(pokemon[0]?.abilities).toEqual({
      main: ["Static"],
      hidden: "Lightningrod",
    });
    expect(pokemon[0]?.moves[1]).toEqual({
      id: 85,
      name: "Thunderbolt",
      learnMethod: "TM",
    });
    expect(pokemon[0]?.eggGroups).toEqual(["Field", "Fairy"]);

    expect(pokemon[1]?.name).toBe("Heat Rotom");
    expect(pokemon[1]?.dexId).toBe(479);
    expect(pokemon[1]?.abilities.hidden).toBeNull();
  });

  it("compacts identical seasonal locations into Any", () => {
    const compacted = compactLocations([
      {
        region_name: "Kanto",
        location_name_full: "Berry Forest",
        type: "Old Rod",
        min_level: 5,
        max_level: 10,
        season: "Spring",
        rarity_morning: "100%",
        rarity_day: "100%",
        rarity_night: "100%",
      },
      {
        region_name: "Kanto",
        location_name_full: "Berry Forest",
        type: "Old Rod",
        min_level: 5,
        max_level: 10,
        season: "Summer",
        rarity_morning: "100%",
        rarity_day: "100%",
        rarity_night: "100%",
      },
      {
        region_name: "Kanto",
        location_name_full: "Berry Forest",
        type: "Old Rod",
        min_level: 5,
        max_level: 10,
        season: "Autumn",
        rarity_morning: "100%",
        rarity_day: "100%",
        rarity_night: "100%",
      },
      {
        region_name: "Kanto",
        location_name_full: "Berry Forest",
        type: "Old Rod",
        min_level: 5,
        max_level: 10,
        season: "Winter",
        rarity_morning: "100%",
        rarity_day: "100%",
        rarity_night: "100%",
      },
    ]);

    expect(compacted).toHaveLength(1);
    expect(compacted[0]?.season).toBe("Any");
  });
});
