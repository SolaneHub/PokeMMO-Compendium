import {
  createMockMoveMaster,
  createMockPokemon,
} from "@tests/harness/factories";
import { describe, expect, it } from "vitest";

import {
  buildEvolutionStages,
  formatEvolutionMethod,
  formatEvYield,
  formatGenderRatio,
  formatHeight,
  formatWeight,
} from "./pokemonFormatters";

describe("pokemonFormatters", () => {
  it.each([
    [7, "0.7 m", 69, "6.9 kg"],
    [0, "-", 0, "-"],
  ])(
    "formats height (%i -> %s) and weight (%i -> %s)",
    (height, expectedHeight, weight, expectedWeight) => {
      expect(formatHeight(height)).toBe(expectedHeight);
      expect(formatWeight(weight)).toBe(expectedWeight);
    }
  );

  it.each([
    [255, { isGenderless: true, male: 0, female: 0 }],
    [0, { isGenderless: false, male: 100, female: 0 }],
    [254, { isGenderless: false, male: 0, female: 100 }],
    [31, { isGenderless: false, male: 87.5, female: 12.5 }],
    [127, { isGenderless: false, male: 50, female: 50 }],
  ])("formats PokéMMO gender ratio %i", (ratio, expected) => {
    expect(formatGenderRatio(ratio)).toEqual(expected);
  });

  it.each([
    [
      {
        exp: 64,
        evHp: 0,
        evAtk: 0,
        evDef: 1,
        evSpa: 2,
        evSpd: 0,
        evSpe: 0,
      },
      "1 Def, 2 SpA",
    ],
    [
      {
        exp: 0,
        evHp: 0,
        evAtk: 0,
        evDef: 0,
        evSpa: 0,
        evSpd: 0,
        evSpe: 0,
      },
      "None",
    ],
  ])("formats EV yields", (yields, expected) => {
    expect(formatEvYield(yields)).toBe(expected);
  });

  describe("formatEvolutionMethod", () => {
    const movesById = new Map([
      [205, createMockMoveMaster({ id: 205, name: "Rollout" })],
    ]);

    it.each([
      [{ id: 2, name: "Ivysaur", type: "LEVEL", val: 16 }, "Lv. 16"],
      [
        {
          id: 26,
          name: "Raichu",
          type: "ITEM",
          val: 5083,
          itemName: "Thunderstone",
        },
        "Thunderstone",
      ],
      [
        { id: 463, name: "Lickilicky", type: "LEVEL_WITH_SKILL", val: 205 },
        "Knows Rollout",
      ],
    ])("formats evolution method %o -> %s", (evo, expected) => {
      expect(formatEvolutionMethod(evo, movesById)).toBe(expected);
    });
  });

  it("builds full evolution stages from any member of the family", () => {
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
