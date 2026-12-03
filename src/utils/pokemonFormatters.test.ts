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
  it("formats height and weight from decimeters and hectograms", () => {
    expect(formatHeight(7)).toBe("0.7 m");
    expect(formatHeight(0)).toBe("-");
    expect(formatWeight(69)).toBe("6.9 kg");
    expect(formatWeight(0)).toBe("-");
  });

  it("formats PokéMMO gender_ratio values", () => {
    expect(formatGenderRatio(255)).toEqual({
      isGenderless: true,
      male: 0,
      female: 0,
    });
    expect(formatGenderRatio(0)).toEqual({
      isGenderless: false,
      male: 100,
      female: 0,
    });
    expect(formatGenderRatio(254)).toEqual({
      isGenderless: false,
      male: 0,
      female: 100,
    });
    expect(formatGenderRatio(31)).toEqual({
      isGenderless: false,
      male: 87.5,
      female: 12.5,
    });
    expect(formatGenderRatio(127)).toEqual({
      isGenderless: false,
      male: 50,
      female: 50,
    });
  });

  it("formats EV yields cleanly", () => {
    expect(
      formatEvYield({
        exp: 64,
        evHp: 0,
        evAtk: 0,
        evDef: 1,
        evSpa: 2,
        evSpd: 0,
        evSpe: 0,
      })
    ).toBe("1 Def, 2 SpA");
    expect(
      formatEvYield({
        exp: 0,
        evHp: 0,
        evAtk: 0,
        evDef: 0,
        evSpa: 0,
        evSpd: 0,
        evSpe: 0,
      })
    ).toBe("None");
  });

  it("formats evolution methods including move and partner references", () => {
    const movesById = new Map([
      [205, createMockMoveMaster({ id: 205, name: "Rollout" })],
    ]);
    expect(
      formatEvolutionMethod({ id: 2, name: "Ivysaur", type: "LEVEL", val: 16 })
    ).toBe("Lv. 16");
    expect(
      formatEvolutionMethod({
        id: 26,
        name: "Raichu",
        type: "ITEM",
        val: 5083,
        itemName: "Thunderstone",
      })
    ).toBe("Thunderstone");
    expect(
      formatEvolutionMethod(
        { id: 463, name: "Lickilicky", type: "LEVEL_WITH_SKILL", val: 205 },
        movesById
      )
    ).toBe("Knows Rollout");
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
    expect(stages).toHaveLength(3);
    expect(stages[0]?.[0]?.pokemon.name).toBe("Bulbasaur");
    expect(stages[1]?.[0]?.pokemon.name).toBe("Ivysaur");
    expect(stages[2]?.[0]?.pokemon.name).toBe("Venusaur");
  });
});
