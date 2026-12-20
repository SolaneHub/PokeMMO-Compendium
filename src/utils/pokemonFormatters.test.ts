import {
  createMockMoveMaster,
  createMockPokemon,
} from "@tests/harness/factories";
import { describe, expect, it } from "vitest";

import {
  buildEvolutionStages,
  formatEvolutionMethod,
  formatGenderRatio,
} from "./pokemonFormatters";

describe("pokemonFormatters", () => {
  it.each([
    [255, { isGenderless: true, male: 0, female: 0 }],
    [0, { isGenderless: false, male: 100, female: 0 }],
    [254, { isGenderless: false, male: 0, female: 100 }],
    [31, { isGenderless: false, male: 87.5, female: 12.5 }],
  ])("formats PokéMMO gender ratio %i", (ratio, expected) => {
    expect(formatGenderRatio(ratio)).toEqual(expected);
  });

  it("resolves move-based evolution method from movesById", () => {
    const movesById = new Map([
      [205, createMockMoveMaster({ id: 205, name: "Rollout" })],
    ]);

    expect(
      formatEvolutionMethod(
        { id: 463, name: "Lickilicky", type: "LEVEL_WITH_SKILL", val: 205 },
        movesById
      )
    ).toBe("Knows Rollout");
  });

  it("builds full multi-stage evolution chain starting from the final stage", () => {
    const bulbasaur = createMockPokemon({
      id: 1,
      dexId: 1,
      name: "Bulbasaur",
      evolutions: [{ id: 2, name: "Ivysaur", type: "LEVEL", val: 16 }],
    });
    const ivysaur = createMockPokemon({
      id: 2,
      dexId: 2,
      name: "Ivysaur",
      evolutions: [{ id: 3, name: "Venusaur", type: "LEVEL", val: 32 }],
    });
    const venusaur = createMockPokemon({
      id: 3,
      dexId: 3,
      name: "Venusaur",
      evolutions: [],
    });

    const stages = buildEvolutionStages(venusaur, [
      bulbasaur,
      ivysaur,
      venusaur,
    ]);
    expect(stages.map((s) => s[0]?.pokemon.name)).toEqual([
      "Bulbasaur",
      "Ivysaur",
      "Venusaur",
    ]);
  });
});
