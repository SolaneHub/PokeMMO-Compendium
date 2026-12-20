import { describe, expect, it } from "vitest";

import type { Pokemon } from "@/types/pokemon";

import {
  extractPokedexData,
  getPokemonIdByName,
} from "./pokedexDataExtraction";

describe("pokedexDataExtraction", () => {
  it("returns empty structure for null dataset and deduplicates/sorts entries", () => {
    expect(extractPokedexData(null)).toEqual({
      pokemonNames: [],
      abilityNames: [],
      itemNames: [],
    });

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
      { name: "Bulbasaur", catchRate: 45 },
      { name: "" },
    ];

    const result = extractPokedexData(mockData as Pokemon[]);

    expect(result.pokemonNames).toEqual(["Bulbasaur", "Charmander"]);
    expect(result.abilityNames).toEqual([
      "Blaze",
      "Chlorophyll",
      "Overgrow",
      "Solar Power",
    ]);
    expect(result.itemNames).toContain("Charcoal");
    expect(result.itemNames).toContain("Choice Band");
    expect(result.itemNames).not.toContain("None");
  });

  it("resolves Pokémon ID by name and returns null when missing or empty", () => {
    const mockData: Partial<Pokemon>[] = [{ id: 1, name: "Bulbasaur" }];

    expect(getPokemonIdByName("Bulbasaur", null)).toBeNull();
    expect(getPokemonIdByName("Bulbasaur", mockData as Pokemon[])).toBe(1);
    expect(getPokemonIdByName("Squirtle", mockData as Pokemon[])).toBeNull();
  });
});
