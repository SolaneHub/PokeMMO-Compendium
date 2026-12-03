import { describe, expect, it } from "vitest";

import { MoveSchema, PokemonSchema } from "./pokemon";

describe("PokemonSchema", () => {
  const minimalValidPokemon = {
    id: 1,
    dexId: 1,
    name: "Bulbasaur",
  };

  it("successfully parses a minimal pokemon with all default fallbacks triggered", () => {
    const result = PokemonSchema.safeParse(minimalValidPokemon);

    expect(result.success).toBe(true);
    if (result.success) {
      const data = result.data;
      expect(data.types).toEqual([]);
      expect(data.abilities).toEqual({ main: [], hidden: null });
      expect(data.baseStats).toEqual({
        hp: 0,
        atk: 0,
        def: 0,
        spa: 0,
        spd: 0,
        spe: 0,
      });
      expect(data.yields).toEqual({
        exp: 0,
        evHp: 0,
        evAtk: 0,
        evDef: 0,
        evSpa: 0,
        evSpd: 0,
        evSpe: 0,
      });
      expect(data.heldItems).toEqual([]);
      expect(data.moves).toEqual([]);
      expect(data.evolutions).toEqual([]);
      expect(data.locations).toEqual([]);
    }
  });

  it("successfully parses a full pokemon object", () => {
    const fullPokemon = {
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
      abilities: { main: ["Static"], hidden: "Lightningrod" },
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
      heldItems: [{ id: 5236, name: "Light Ball" }],
      moves: [{ id: 85, name: "Thunderbolt", learnMethod: "level", level: 26 }],
      evolutions: [
        {
          id: 26,
          name: "Raichu",
          type: "ITEM",
          val: 5083,
          itemName: "Thunderstone",
        },
      ],
      locations: [
        {
          region: "Kanto",
          location: "Viridian Forest",
          type: "Grass",
          minLevel: 3,
          maxLevel: 5,
          season: "Any",
          rarityMorning: "Rare",
          rarityDay: "Rare",
          rarityNight: "Rare",
        },
      ],
      _isFullData: true,
    };

    const result = PokemonSchema.safeParse(fullPokemon);
    expect(result.success).toBe(true);
  });

  it("handles explicit nulls or undefined values in preprocessed fields", () => {
    const nullFieldsPokemon = {
      id: 2,
      dexId: 2,
      name: "Ivysaur",
      types: null,
      abilities: undefined,
      baseStats: null,
      yields: null,
      heldItems: null,
      moves: null,
      evolutions: undefined,
      locations: null,
    };

    const result = PokemonSchema.safeParse(nullFieldsPokemon);

    expect(result.success).toBe(true);
    if (result.success) {
      const data = result.data;
      expect(data.types).toEqual([]);
      expect(data.abilities).toEqual({ main: [], hidden: null });
      expect(data.baseStats).toEqual({
        hp: 0,
        atk: 0,
        def: 0,
        spa: 0,
        spd: 0,
        spe: 0,
      });
      expect(data.moves).toEqual([]);
      expect(data.evolutions).toEqual([]);
      expect(data.locations).toEqual([]);
    }
  });

  it("fails if required fields are completely missing or invalid type", () => {
    const invalidPokemon = {
      id: "invalid-id",
    };

    const result = PokemonSchema.safeParse(invalidPokemon);
    expect(result.success).toBe(false);
  });

  it("validates MoveSchema correctly", () => {
    const validMove = MoveSchema.safeParse({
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
    });
    expect(validMove.success).toBe(true);
  });
});
