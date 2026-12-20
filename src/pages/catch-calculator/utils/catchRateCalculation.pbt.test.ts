import { createMockPokemon } from "@tests/harness/factories";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { BALL_TYPES } from "@/constants/calculatorConstants";
import type { Pokemon } from "@/types/pokemon";

import { calculateCatchRate } from "./catchRateCalculation";

describe("catchRateCalculation property-based testing", () => {
  // Mapping status arbitrary strings to actual constants supported in calculator
  const statusConditionArbitrary = fc
    .constantFrom(
      "sleep",
      "freeze",
      "paralysis",
      "burn",
      "poison",
      "none",
      "Asleep",
      "Frozen",
      "Paralyzed",
      "Burned",
      "Poisoned",
      "None"
    )
    .map((status) => {
      switch (status.toLowerCase()) {
        case "sleep":
          return "Asleep";
        case "freeze":
          return "Frozen";
        case "paralysis":
          return "Paralyzed";
        case "burn":
          return "Burned";
        case "poison":
          return "Poisoned";
        default:
          return "None";
      }
    });

  const ballTypeArbitrary = fc.constantFrom(...BALL_TYPES.map((b) => b.name));

  const hpArbitrary = fc
    .integer({ min: 1, max: 1000 })
    .chain((maxHp) =>
      fc
        .integer({ min: 1, max: maxHp })
        .map((currentHp) => ({ currentHp, maxHp }))
    );

  it("always returns a valid rate between 0 and 100 without NaN/Infinity for random inputs", () => {
    fc.assert(
      fc.property(
        fc.record({
          hp: hpArbitrary,
          catchRate: fc.integer({ min: 1, max: 255 }),
          ballType: ballTypeArbitrary,
          statusCondition: statusConditionArbitrary,
          targetLevel: fc.integer({ min: 1, max: 100 }),
          turnsPassed: fc.integer({ min: 1, max: 50 }),
          dreamBallTurns: fc.integer({ min: 0, max: 10 }),
          repeatBallCaptures: fc.integer({ min: 0, max: 30 }),
          isNightOrCave: fc.boolean(),
          baseSpeed: fc.integer({ min: 1, max: 200 }),
        }),
        ({
          hp: { currentHp, maxHp },
          catchRate,
          ballType,
          statusCondition,
          targetLevel,
          turnsPassed,
          dreamBallTurns,
          repeatBallCaptures,
          isNightOrCave,
          baseSpeed,
        }) => {
          const targetHpPercentage = (currentHp / maxHp) * 100;
          const pokemon: Pokemon = createMockPokemon({
            id: 1,
            dexId: 1,
            name: "TestPokemon",
            types: ["Normal"],
            baseStats: {
              hp: 50,
              atk: 50,
              def: 50,
              spa: 50,
              spd: 50,
              spe: baseSpeed,
            },
            catchRate,
            abilities: { main: ["Run Away"], hidden: null },
          });

          const result = calculateCatchRate({
            selectedPokemon: pokemon,
            targetHpPercentage,
            statusCondition,
            ballType,
            dreamBallTurns,
            targetLevel,
            turnsPassed,
            repeatBallCaptures,
            isNightOrCave,
          });

          // Valida che non sia MAI NaN, null, undefined o Infinity
          expect(typeof result).toBe("number");
          expect(Number.isNaN(result)).toBe(false);
          expect(Number.isFinite(result)).toBe(true);

          // Valida che sia compreso tra 0 e 100 inclusi
          expect(result).toBeGreaterThanOrEqual(0);
          expect(result).toBeLessThanOrEqual(100);
        }
      ),
      { numRuns: 1000 }
    );
  });

  it("satisfies monotonicity: lower current HP never decreases the catch rate", () => {
    fc.assert(
      fc.property(
        fc.record({
          maxHp: fc.integer({ min: 1, max: 1000 }),
          rawHp1: fc.integer({ min: 1, max: 1000 }),
          rawHp2: fc.integer({ min: 1, max: 1000 }),
          catchRate: fc.integer({ min: 1, max: 255 }),
          ballType: ballTypeArbitrary,
          statusCondition: statusConditionArbitrary,
          targetLevel: fc.integer({ min: 1, max: 100 }),
          turnsPassed: fc.integer({ min: 1, max: 50 }),
          dreamBallTurns: fc.integer({ min: 0, max: 10 }),
          repeatBallCaptures: fc.integer({ min: 0, max: 30 }),
          isNightOrCave: fc.boolean(),
          baseSpeed: fc.integer({ min: 1, max: 200 }),
        }),
        ({
          maxHp,
          rawHp1,
          rawHp2,
          catchRate,
          ballType,
          statusCondition,
          targetLevel,
          turnsPassed,
          dreamBallTurns,
          repeatBallCaptures,
          isNightOrCave,
          baseSpeed,
        }) => {
          const hpA = (rawHp1 % maxHp) + 1;
          const hpB = (rawHp2 % maxHp) + 1;

          const lowerHp = Math.min(hpA, hpB);
          const higherHp = Math.max(hpA, hpB);

          const lowerHpPercentage = (lowerHp / maxHp) * 100;
          const higherHpPercentage = (higherHp / maxHp) * 100;

          const pokemon: Pokemon = createMockPokemon({
            id: 1,
            dexId: 1,
            name: "TestPokemon",
            types: ["Normal"],
            baseStats: {
              hp: 50,
              atk: 50,
              def: 50,
              spa: 50,
              spd: 50,
              spe: baseSpeed,
            },
            catchRate,
            abilities: { main: ["Run Away"], hidden: null },
          });

          const rateWithLowerHp = calculateCatchRate({
            selectedPokemon: pokemon,
            targetHpPercentage: lowerHpPercentage,
            statusCondition,
            ballType,
            dreamBallTurns,
            targetLevel,
            turnsPassed,
            repeatBallCaptures,
            isNightOrCave,
          });

          const rateWithHigherHp = calculateCatchRate({
            selectedPokemon: pokemon,
            targetHpPercentage: higherHpPercentage,
            statusCondition,
            ballType,
            dreamBallTurns,
            targetLevel,
            turnsPassed,
            repeatBallCaptures,
            isNightOrCave,
          });

          // Avere meno HP correnti non può MAI diminuire la probabilità di cattura
          expect(rateWithLowerHp).toBeGreaterThanOrEqual(rateWithHigherHp);
        }
      ),
      { numRuns: 1000 }
    );
  });

  it("returns 0 for null pokemon, NaN catchRate, or non-positive catchRate with standard balls", () => {
    fc.assert(
      fc.property(
        fc.record({
          hp: hpArbitrary,
          statusCondition: statusConditionArbitrary,
          targetLevel: fc.integer({ min: 1, max: 100 }),
          turnsPassed: fc.integer({ min: 1, max: 50 }),
          dreamBallTurns: fc.integer({ min: 0, max: 10 }),
          repeatBallCaptures: fc.integer({ min: 0, max: 30 }),
          isNightOrCave: fc.boolean(),
          nonPositiveCatchRate: fc.integer({ min: -255, max: 0 }),
          nonGuaranteedBall: ballTypeArbitrary.filter(
            (name) => name !== "Master Ball"
          ),
        }),
        ({
          hp: { currentHp, maxHp },
          statusCondition,
          targetLevel,
          turnsPassed,
          dreamBallTurns,
          repeatBallCaptures,
          isNightOrCave,
          nonPositiveCatchRate,
          nonGuaranteedBall,
        }) => {
          const baseProps = {
            targetHpPercentage: (currentHp / maxHp) * 100,
            statusCondition,
            dreamBallTurns,
            targetLevel,
            turnsPassed,
            repeatBallCaptures,
            isNightOrCave,
          };

          expect(
            calculateCatchRate({
              ...baseProps,
              selectedPokemon: null,
              ballType: "Master Ball",
            })
          ).toBe(0);

          expect(
            calculateCatchRate({
              ...baseProps,
              selectedPokemon: createMockPokemon({
                catchRate: Number.NaN,
              }),
              ballType: "Master Ball",
            })
          ).toBe(0);

          const effectiveTurns =
            nonGuaranteedBall === "Quick Ball" && turnsPassed === 1
              ? 2
              : turnsPassed;

          expect(
            calculateCatchRate({
              ...baseProps,
              turnsPassed: effectiveTurns,
              selectedPokemon: createMockPokemon({
                catchRate: nonPositiveCatchRate,
              }),
              ballType: nonGuaranteedBall,
            })
          ).toBe(0);
        }
      ),
      { numRuns: 200 }
    );
  });

  it("always returns 100% with Master Ball for any valid pokemon and battle state", () => {
    fc.assert(
      fc.property(
        fc.record({
          hp: hpArbitrary,
          catchRate: fc.integer({ min: 0, max: 255 }),
          statusCondition: statusConditionArbitrary,
          targetLevel: fc.integer({ min: 1, max: 100 }),
          turnsPassed: fc.integer({ min: 1, max: 50 }),
          dreamBallTurns: fc.integer({ min: 0, max: 10 }),
          repeatBallCaptures: fc.integer({ min: 0, max: 30 }),
          isNightOrCave: fc.boolean(),
          baseSpeed: fc.integer({ min: 1, max: 200 }),
        }),
        ({
          hp: { currentHp, maxHp },
          catchRate,
          statusCondition,
          targetLevel,
          turnsPassed,
          dreamBallTurns,
          repeatBallCaptures,
          isNightOrCave,
          baseSpeed,
        }) => {
          const pokemon = createMockPokemon({
            catchRate,
            baseStats: {
              hp: 50,
              atk: 50,
              def: 50,
              spa: 50,
              spd: 50,
              spe: baseSpeed,
            },
          });

          expect(
            calculateCatchRate({
              selectedPokemon: pokemon,
              targetHpPercentage: (currentHp / maxHp) * 100,
              statusCondition,
              ballType: "Master Ball",
              dreamBallTurns,
              targetLevel,
              turnsPassed,
              repeatBallCaptures,
              isNightOrCave,
            })
          ).toBe(100);
        }
      ),
      { numRuns: 200 }
    );
  });

  it("preserves special ball and status invariants", () => {
    fc.assert(
      fc.property(
        fc.record({
          hp: hpArbitrary,
          catchRate: fc.integer({ min: 1, max: 255 }),
          statusCondition: statusConditionArbitrary,
          targetLevel: fc.integer({ min: 1, max: 100 }),
          turnsPassed: fc.integer({ min: 1, max: 50 }),
          dreamBallTurns: fc.integer({ min: 0, max: 10 }),
          repeatBallCaptures: fc.integer({ min: 0, max: 30 }),
          isNightOrCave: fc.boolean(),
        }),
        ({
          hp: { currentHp, maxHp },
          catchRate,
          statusCondition,
          targetLevel,
          turnsPassed,
          dreamBallTurns,
          repeatBallCaptures,
          isNightOrCave,
        }) => {
          const pokemon = createMockPokemon({
            catchRate,
            baseStats: { hp: 50, atk: 50, def: 50, spa: 50, spd: 50, spe: 50 },
          });
          const fastPokemon = createMockPokemon({
            catchRate,
            baseStats: { hp: 50, atk: 50, def: 50, spa: 50, spd: 50, spe: 100 },
          });
          const baseProps = {
            selectedPokemon: pokemon,
            targetHpPercentage: (currentHp / maxHp) * 100,
            statusCondition,
            dreamBallTurns,
            targetLevel,
            turnsPassed,
            repeatBallCaptures,
            isNightOrCave,
          };

          // Sleep never decreases rate vs None
          expect(
            calculateCatchRate({
              ...baseProps,
              statusCondition: "Asleep",
              ballType: "Poké Ball",
            })
          ).toBeGreaterThanOrEqual(
            calculateCatchRate({
              ...baseProps,
              statusCondition: "None",
              ballType: "Poké Ball",
            })
          );

          // Dusk Ball bonus only at night or in caves
          expect(
            calculateCatchRate({
              ...baseProps,
              ballType: "Dusk Ball",
              isNightOrCave: true,
            })
          ).toBeGreaterThanOrEqual(
            calculateCatchRate({
              ...baseProps,
              ballType: "Dusk Ball",
              isNightOrCave: false,
            })
          );

          // Fast Ball bonus when base speed >= 100
          expect(
            calculateCatchRate({
              ...baseProps,
              selectedPokemon: fastPokemon,
              ballType: "Fast Ball",
            })
          ).toBeGreaterThanOrEqual(
            calculateCatchRate({
              ...baseProps,
              selectedPokemon: pokemon,
              ballType: "Fast Ball",
            })
          );

          // Dream Ball scales up to 3 sleep turns and saturates at 3+
          const dream3 = calculateCatchRate({
            ...baseProps,
            ballType: "Dream Ball",
            dreamBallTurns: 3,
          });
          expect(dream3).toBeGreaterThanOrEqual(
            calculateCatchRate({
              ...baseProps,
              ballType: "Dream Ball",
              dreamBallTurns: Math.min(dreamBallTurns, 3),
            })
          );
          expect(
            calculateCatchRate({
              ...baseProps,
              ballType: "Dream Ball",
              dreamBallTurns: 3 + dreamBallTurns,
            })
          ).toBe(dream3);

          // Nest Ball decreases with level and matches Poké Ball at level >= 31
          expect(
            calculateCatchRate({
              ...baseProps,
              ballType: "Nest Ball",
              targetLevel: 16,
            })
          ).toBeGreaterThanOrEqual(
            calculateCatchRate({
              ...baseProps,
              ballType: "Nest Ball",
              targetLevel: Math.max(16, targetLevel),
            })
          );
          expect(
            calculateCatchRate({
              ...baseProps,
              ballType: "Nest Ball",
              targetLevel: 50,
            })
          ).toBe(
            calculateCatchRate({
              ...baseProps,
              ballType: "Poké Ball",
              targetLevel: 50,
            })
          );

          // Timer Ball never decreases with more turns passed
          expect(
            calculateCatchRate({
              ...baseProps,
              ballType: "Timer Ball",
              turnsPassed: turnsPassed + 5,
            })
          ).toBeGreaterThanOrEqual(
            calculateCatchRate({
              ...baseProps,
              ballType: "Timer Ball",
              turnsPassed,
            })
          );

          // Repeat Ball never decreases with more captures
          expect(
            calculateCatchRate({
              ...baseProps,
              ballType: "Repeat Ball",
              repeatBallCaptures: repeatBallCaptures + 5,
            })
          ).toBeGreaterThanOrEqual(
            calculateCatchRate({
              ...baseProps,
              ballType: "Repeat Ball",
              repeatBallCaptures,
            })
          );

          // Quick Ball on turn 1 is >= turn 2
          const quickTurn1 = calculateCatchRate({
            ...baseProps,
            ballType: "Quick Ball",
            turnsPassed: 1,
          });
          expect(quickTurn1).toBeGreaterThanOrEqual(
            calculateCatchRate({
              ...baseProps,
              ballType: "Quick Ball",
              turnsPassed: 2,
            })
          );
        }
      ),
      { numRuns: 300 }
    );
  });

  it("guarantees 100% catch rate with Quick Ball on turn 1 when catchRate >= 154", () => {
    fc.assert(
      fc.property(
        fc.record({
          hp: hpArbitrary,
          catchRate: fc.integer({ min: 154, max: 255 }),
          statusCondition: statusConditionArbitrary,
          targetLevel: fc.integer({ min: 1, max: 100 }),
          dreamBallTurns: fc.integer({ min: 0, max: 10 }),
          repeatBallCaptures: fc.integer({ min: 0, max: 30 }),
          isNightOrCave: fc.boolean(),
        }),
        ({
          hp: { currentHp, maxHp },
          catchRate,
          statusCondition,
          targetLevel,
          dreamBallTurns,
          repeatBallCaptures,
          isNightOrCave,
        }) => {
          expect(
            calculateCatchRate({
              selectedPokemon: createMockPokemon({ catchRate }),
              targetHpPercentage: (currentHp / maxHp) * 100,
              statusCondition,
              ballType: "Quick Ball",
              dreamBallTurns,
              targetLevel,
              turnsPassed: 1,
              repeatBallCaptures,
              isNightOrCave,
            })
          ).toBe(100);
        }
      ),
      { numRuns: 200 }
    );
  });
});
