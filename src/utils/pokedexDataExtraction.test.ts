import { describe, expect, it } from "vitest";

import type { Pokemon } from "@/types/pokemon";

import {
  extractPokedexData,
  getPokemonIdByName,
} from "./pokedexDataExtraction";

describe("pokedexDataExtraction", () => {
  describe("extractPokedexData", () => {
    it("returns empty structure when pokedexData is null", () => {
      expect(extractPokedexData(null)).toEqual({
        pokemonNames: [],
        abilityNames: [],
        itemNames: [],
      });
    });

    it("extracts unique sorted names, abilities, and held items", () => {
      const mockData: Partial<Pokemon>[] = [
        {
          name: "Bulbasaur",
          catchRate: 45,
          abilities: { main: ["Overgrow"], hidden: "Chlorophyll" },
          heldItems: [],
        },
        {
          name: "Charmander",
          catchRate: 45,
          abilities: { main: ["Blaze"], hidden: "Solar Power" },
          heldItems: [{ id: 5249, name: "Charcoal" }],
        },
        {
          name: "Squirtle",
          catchRate: 45,
          abilities: { main: ["Torrent", "Rain Dish"], hidden: null },
          heldItems: [{ id: 5243, name: "Mystic Water" }],
        },
        { name: "Bulbasaur", catchRate: 45 },
        { name: "" },
      ];

      const result = extractPokedexData(mockData as Pokemon[]);

      expect(result.pokemonNames).toEqual([
        "Bulbasaur",
        "Charmander",
        "Squirtle",
      ]);
      expect(result.abilityNames).toEqual([
        "Blaze",
        "Chlorophyll",
        "Overgrow",
        "Rain Dish",
        "Solar Power",
        "Torrent",
      ]);
      expect(result.itemNames).toContain("Charcoal");
      expect(result.itemNames).toContain("Mystic Water");
      expect(result.itemNames).toContain("Choice Band");
      expect(result.itemNames).not.toContain("None");
    });
  });

  describe("getPokemonIdByName", () => {
    const mockData: Partial<Pokemon>[] = [
      { id: 1, name: "Bulbasaur" },
      { id: 4, name: "Charmander" },
    ];

    it.each([
      ["null dataset", "Bulbasaur", null, null],
      ["existing entry", "Bulbasaur", mockData as Pokemon[], 1],
      ["second existing entry", "Charmander", mockData as Pokemon[], 4],
      ["missing entry", "Squirtle", mockData as Pokemon[], null],
    ])("returns expected ID for %s", (_label, name, data, expected) => {
      expect(getPokemonIdByName(name, data)).toBe(expected);
    });
  });
});
