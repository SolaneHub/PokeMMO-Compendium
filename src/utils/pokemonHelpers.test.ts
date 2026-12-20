import { createMockPokemon, createMockRaid } from "@tests/harness/factories";
import { describe, expect, it } from "vitest";

import type { Pokemon } from "../types/pokemon";
import {
  getActiveStrategyFromRaid,
  getFamilyName,
  getPokedexMainList,
  getPokemonVariants,
} from "./pokemonHelpers";

describe("pokemonHelpers", () => {
  describe("getActiveStrategyFromRaid", () => {
    const strat1 = { id: "1", label: "Strategy 1", roles: {}, recommended: [] };
    const strat2 = { id: "2", label: "Strategy 2", roles: {}, recommended: [] };

    it.each([
      ["null raid", null, undefined, null],
      [
        "empty teamStrategies",
        createMockRaid({ teamStrategies: [] }),
        undefined,
        null,
      ],
      [
        "valid index",
        createMockRaid({ teamStrategies: [strat1, strat2] }),
        1,
        strat2,
      ],
      [
        "out-of-bounds index falls back to first",
        createMockRaid({ teamStrategies: [strat1] }),
        5,
        strat1,
      ],
    ])("resolves %s", (_label, raid, index, expected) => {
      expect(getActiveStrategyFromRaid(raid, index)).toEqual(expected);
    });
  });

  describe("getFamilyName", () => {
    it.each([
      ["Heat Rotom", "Rotom"],
      ["Charizard (Mega X)", "Charizard"],
      ["Pikachu", "Pikachu"],
    ])("maps %s -> %s", (name, expected) => {
      expect(getFamilyName(name)).toBe(expected);
    });
  });

  describe("getPokemonVariants", () => {
    const allPokemon = [
      createMockPokemon({ name: "Rotom" }),
      createMockPokemon({ name: "Heat Rotom" }),
      createMockPokemon({ name: "Pikachu" }),
    ];

    it("returns all members of the same family and handles missing data", () => {
      const result = getPokemonVariants("Wash Rotom", allPokemon);
      expect(result).toEqual(["Rotom", "Heat Rotom"]);
      expect(
        getPokemonVariants("Pikachu", null as unknown as Pokemon[])
      ).toEqual([]);
    });
  });

  describe("getPokedexMainList", () => {
    it("deduplicates families preferring the base entry over variants", () => {
      const pokedexData = [
        createMockPokemon({ name: "Pikachu" }),
        createMockPokemon({ name: "Heat Rotom" }),
        createMockPokemon({ name: "Rotom" }),
        createMockPokemon({ name: "Wash Rotom" }),
      ];

      expect(getPokedexMainList(pokedexData).map((p) => p.name)).toEqual([
        "Pikachu",
        "Rotom",
      ]);
    });

    it("falls back to the first variant when the base family entry is missing", () => {
      const pokedexData = [
        createMockPokemon({ name: "Heat Rotom" }),
        createMockPokemon({ name: "Wash Rotom" }),
      ];

      expect(getPokedexMainList(pokedexData).map((p) => p.name)).toEqual([
        "Heat Rotom",
      ]);
    });
  });
});
