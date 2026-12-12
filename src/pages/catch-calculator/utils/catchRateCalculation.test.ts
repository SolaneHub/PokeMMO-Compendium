import { createMockPokemon } from "@tests/harness/factories";
import { describe, expect, it } from "vitest";

import {
  calculateBallMultiplier,
  calculateCatchRate,
  getDreamBallMultiplier,
  getNestBallMultiplier,
} from "./catchRateCalculation";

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

describe("catchRateCalculation pure functions", () => {
  describe("getNestBallMultiplier", () => {
    it("returns 4 for level <= 16", () => {
      expect(getNestBallMultiplier(5)).toBe(4);
      expect(getNestBallMultiplier(16)).toBe(4);
    });

    it("scales down for level > 16 down to minimum 1", () => {
      expect(getNestBallMultiplier(20)).toBe(4 - 4 * 0.2);
      expect(getNestBallMultiplier(50)).toBe(1);
    });
  });

  describe("getDreamBallMultiplier", () => {
    it("returns appropriate multipliers based on turns", () => {
      expect(getDreamBallMultiplier(0)).toBe(1);
      expect(getDreamBallMultiplier(1)).toBe(1.5);
      expect(getDreamBallMultiplier(2)).toBe(2.5);
      expect(getDreamBallMultiplier(3)).toBe(4);
      expect(getDreamBallMultiplier(5)).toBe(4);
    });
  });

  describe("calculateBallMultiplier", () => {
    it("returns Dusk Ball multiplier based on night/cave", () => {
      expect(
        calculateBallMultiplier({
          ...defaultProps,
          ballType: "Dusk Ball",
          isNightOrCave: true,
          baseSpeed: 45,
          baseCatchRate: 45,
        })
      ).toBe(2.5);

      expect(
        calculateBallMultiplier({
          ...defaultProps,
          ballType: "Dusk Ball",
          isNightOrCave: false,
          baseSpeed: 45,
          baseCatchRate: 45,
        })
      ).toBe(1);
    });

    it("returns Fast Ball multiplier based on speed", () => {
      expect(
        calculateBallMultiplier({
          ...defaultProps,
          ballType: "Fast Ball",
          baseSpeed: 105,
          baseCatchRate: 45,
        })
      ).toBe(4);

      expect(
        calculateBallMultiplier({
          ...defaultProps,
          ballType: "Fast Ball",
          baseSpeed: 95,
          baseCatchRate: 45,
        })
      ).toBe(1);
    });

    it("returns Quick Ball 255 on turn 1 for high catch rate", () => {
      expect(
        calculateBallMultiplier({
          ...defaultProps,
          ballType: "Quick Ball",
          turnsPassed: 1,
          baseSpeed: 45,
          baseCatchRate: 160,
        })
      ).toBe(255);
    });
  });

  describe("calculateCatchRate", () => {
    it("returns 0 if no pokemon or catch rate is 0", () => {
      expect(
        calculateCatchRate({ ...defaultProps, selectedPokemon: null })
      ).toBe(0);

      expect(
        calculateCatchRate({
          ...defaultProps,
          selectedPokemon: createMockPokemon({
            ...mockPokemon,
            catchRate: 0,
          }),
        })
      ).toBe(0);
    });

    it("returns 100% with Master Ball", () => {
      const rate = calculateCatchRate({
        ...defaultProps,
        ballType: "Master Ball",
      });
      expect(rate).toBe(100);
    });

    it("increases catch rate when HP is lower", () => {
      const fullHpRate = calculateCatchRate({
        ...defaultProps,
        targetHpPercentage: 100,
      });
      const lowHpRate = calculateCatchRate({
        ...defaultProps,
        targetHpPercentage: 10,
      });
      expect(lowHpRate).toBeGreaterThan(fullHpRate);
    });

    it("increases catch rate with asleep status condition", () => {
      const noneStatusRate = calculateCatchRate({
        ...defaultProps,
        statusCondition: "None",
      });
      const sleepStatusRate = calculateCatchRate({
        ...defaultProps,
        statusCondition: "Asleep",
      });
      expect(sleepStatusRate).toBeGreaterThan(noneStatusRate);
    });

    it("returns 0 if catchRate is NaN", () => {
      expect(
        calculateCatchRate({
          ...defaultProps,
          selectedPokemon: { ...mockPokemon, catchRate: Number.NaN },
        })
      ).toBe(0);
    });

    it("calculates basic catch probability", () => {
      const rate = calculateCatchRate(defaultProps);
      expect(rate).toBeGreaterThan(0);
      expect(rate).toBeLessThan(100);
    });

    describe("Custom Ball Logic", () => {
      it("handles Dusk Ball inside and outside caves", () => {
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

      it("handles Fast Ball based on speed", () => {
        const slow = calculateCatchRate({
          ...defaultProps,
          ballType: "Fast Ball",
        });
        const fast = calculateCatchRate({
          ...defaultProps,
          ballType: "Fast Ball",
          selectedPokemon: {
            ...mockPokemon,
            baseStats: { ...mockPokemon.baseStats, spe: 120 },
          },
        });
        expect(fast).toBeGreaterThan(slow);
      });

      it("handles Dream Ball based on turns", () => {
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

        expect(t1).toBeGreaterThan(t0);
        expect(t2).toBeGreaterThan(t1);
        expect(t3).toBeGreaterThan(t2);
      });

      it("handles Nest Ball based on level", () => {
        const lowLevel = calculateCatchRate({
          ...defaultProps,
          ballType: "Nest Ball",
          targetLevel: 10,
        });
        const highLevel = calculateCatchRate({
          ...defaultProps,
          ballType: "Nest Ball",
          targetLevel: 30,
        });
        expect(lowLevel).toBeGreaterThan(highLevel);
      });

      it("handles Timer Ball based on turns passed", () => {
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

      it("handles Repeat Ball based on captures", () => {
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

      it("handles Quick Ball", () => {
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
          selectedPokemon: { ...mockPokemon, catchRate: 200 },
        });

        expect(turn1Low).toBeGreaterThan(turn2);
        expect(turn1High).toBe(100);
      });
    });

    describe("Edge cases", () => {
      it("returns 0 if mathematical rate is 0 or less", () => {
        expect(
          calculateCatchRate({
            ...defaultProps,
            selectedPokemon: { ...mockPokemon, catchRate: -1 },
          })
        ).toBe(0);
      });

      it("caps final catch rate at 100 if formula slightly exceeds it without triggering Masterball rule", () => {
        expect(
          calculateCatchRate({
            ...defaultProps,
            targetHpPercentage: 1,
            statusCondition: "Asleep",
            ballType: "Ultra Ball",
            selectedPokemon: { ...mockPokemon, catchRate: 250 },
          })
        ).toBe(100);
      });
    });
  });
});
