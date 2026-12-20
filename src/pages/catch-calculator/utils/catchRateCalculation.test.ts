import { createMockPokemon } from "@tests/harness/factories";
import { describe, expect, it } from "vitest";

import { calculateCatchRate } from "./catchRateCalculation";

const mockPokemon = createMockPokemon({
  id: 1,
  name: "Bulbasaur",
  types: ["Grass", "Poison"],
  baseStats: { hp: 45, atk: 49, def: 49, spa: 65, spd: 65, spe: 45 },
  catchRate: 45,
  abilities: { main: ["Overgrow"], hidden: "Chlorophyll" },
});

const defaultProps = {
  selectedPokemon: mockPokemon,
  targetHpPercentage: 100,
  statusCondition: "None",
  ballType: "Poké Ball",
  dreamBallTurns: 0,
  targetLevel: 5,
  turnsPassed: 1,
  repeatBallCaptures: 0,
  isNightOrCave: false,
};

describe("calculateCatchRate", () => {
  it("returns 0 for null pokemon or invalid/non-positive catchRate", () => {
    expect(calculateCatchRate({ ...defaultProps, selectedPokemon: null })).toBe(
      0
    );
    expect(
      calculateCatchRate({
        ...defaultProps,
        selectedPokemon: { ...mockPokemon, catchRate: Number.NaN },
      })
    ).toBe(0);
    expect(
      calculateCatchRate({
        ...defaultProps,
        selectedPokemon: { ...mockPokemon, catchRate: 0 },
      })
    ).toBe(0);
    expect(
      calculateCatchRate({
        ...defaultProps,
        selectedPokemon: { ...mockPokemon, catchRate: -1 },
      })
    ).toBe(0);
  });

  it("returns 100% with Master Ball", () => {
    expect(
      calculateCatchRate({ ...defaultProps, ballType: "Master Ball" })
    ).toBe(100);
  });

  it("increases catch rate with asleep status condition", () => {
    const noneStatusRate = calculateCatchRate(defaultProps);
    const sleepStatusRate = calculateCatchRate({
      ...defaultProps,
      statusCondition: "Asleep",
    });
    expect(sleepStatusRate).toBeGreaterThan(noneStatusRate);
  });

  describe("special ball behaviors", () => {
    it("applies Dusk Ball bonus only at night or in caves", () => {
      const day = calculateCatchRate({
        ...defaultProps,
        ballType: "Dusk Ball",
        isNightOrCave: false,
      });
      const night = calculateCatchRate({
        ...defaultProps,
        ballType: "Dusk Ball",
        isNightOrCave: true,
      });
      expect(night).toBeGreaterThan(day);
    });

    it("applies Fast Ball bonus when base speed >= 100", () => {
      const slow = calculateCatchRate({
        ...defaultProps,
        ballType: "Fast Ball",
      });
      const fast = calculateCatchRate({
        ...defaultProps,
        ballType: "Fast Ball",
        selectedPokemon: {
          ...mockPokemon,
          baseStats: { ...mockPokemon.baseStats, spe: 100 },
        },
      });
      expect(fast).toBeGreaterThan(slow);
    });

    it("scales Dream Ball across sleep turns and caps at 3+", () => {
      const t0 = calculateCatchRate({
        ...defaultProps,
        ballType: "Dream Ball",
        dreamBallTurns: 0,
      });
      const t1 = calculateCatchRate({
        ...defaultProps,
        ballType: "Dream Ball",
        dreamBallTurns: 1,
      });
      const t2 = calculateCatchRate({
        ...defaultProps,
        ballType: "Dream Ball",
        dreamBallTurns: 2,
      });
      const t3 = calculateCatchRate({
        ...defaultProps,
        ballType: "Dream Ball",
        dreamBallTurns: 3,
      });
      const t5 = calculateCatchRate({
        ...defaultProps,
        ballType: "Dream Ball",
        dreamBallTurns: 5,
      });

      expect(t1).toBeGreaterThan(t0);
      expect(t2).toBeGreaterThan(t1);
      expect(t3).toBeGreaterThan(t2);
      expect(t5).toBe(t3);
    });

    it("scales Nest Ball down for higher levels down to base multiplier", () => {
      const level16 = calculateCatchRate({
        ...defaultProps,
        ballType: "Nest Ball",
        targetLevel: 16,
      });
      const level20 = calculateCatchRate({
        ...defaultProps,
        ballType: "Nest Ball",
        targetLevel: 20,
      });
      const level50 = calculateCatchRate({
        ...defaultProps,
        ballType: "Nest Ball",
        targetLevel: 50,
      });
      const pokeBall = calculateCatchRate(defaultProps);

      expect(level16).toBeGreaterThan(level20);
      expect(level20).toBeGreaterThan(level50);
      expect(level50).toBe(pokeBall);
    });

    it("scales Timer Ball up with turns passed", () => {
      const turn1 = calculateCatchRate({
        ...defaultProps,
        ballType: "Timer Ball",
        turnsPassed: 1,
      });
      const turn10 = calculateCatchRate({
        ...defaultProps,
        ballType: "Timer Ball",
        turnsPassed: 10,
      });
      expect(turn10).toBeGreaterThan(turn1);
    });

    it("scales Repeat Ball up with previous captures", () => {
      const none = calculateCatchRate({
        ...defaultProps,
        ballType: "Repeat Ball",
        repeatBallCaptures: 0,
      });
      const some = calculateCatchRate({
        ...defaultProps,
        ballType: "Repeat Ball",
        repeatBallCaptures: 10,
      });
      expect(some).toBeGreaterThan(none);
    });

    it("guarantees 100% with Quick Ball on turn 1 for high catchRate and boosts low catchRate", () => {
      const turn2 = calculateCatchRate({
        ...defaultProps,
        ballType: "Quick Ball",
        turnsPassed: 2,
      });
      const turn1Low = calculateCatchRate({
        ...defaultProps,
        ballType: "Quick Ball",
        turnsPassed: 1,
      });
      const turn1High = calculateCatchRate({
        ...defaultProps,
        ballType: "Quick Ball",
        turnsPassed: 1,
        selectedPokemon: { ...mockPokemon, catchRate: 154 },
      });

      expect(turn1Low).toBeGreaterThan(turn2);
      expect(turn1High).toBe(100);
    });
  });
});
