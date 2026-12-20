import fc from "fast-check";
import { describe, expect, it } from "vitest";

import type { StrategyStep, StrategyVariation } from "@/types/strategy";
import {
  type createInitialStrategyState,
  initializeStrategyState,
  navigateBackState,
  navigateToVariationState,
  resetStrategyState,
} from "@/utils/strategyStateMachine";

// Arbitrary generator for recursive StrategyStep and StrategyVariation trees
const generateStrategyArbitrary = () => {
  const stepIdArb = fc.nat().map((n) => `step_${n}`);

  const leafStepArb = fc.record<StrategyStep>({
    id: stepIdArb,
    type: fc.constantFrom("move", "switch", "item", "text", "faint"),
    description: fc.option(fc.string({ minLength: 1, maxLength: 50 }), {
      nil: undefined,
    }),
    notes: fc.option(fc.string({ minLength: 1, maxLength: 50 }), {
      nil: undefined,
    }),
    player: fc.option(fc.constantFrom("Player 1", "Player 2", "Boss"), {
      nil: undefined,
    }),
    warning: fc.option(fc.string({ minLength: 1, maxLength: 30 }), {
      nil: undefined,
    }),
    variations: fc.constant(undefined),
  });

  const stepArb: fc.Memo<StrategyStep> = fc.memo((n) => {
    if (n <= 0) {
      return leafStepArb;
    }

    const variationArb = fc.record<StrategyVariation>({
      type: fc.constantFrom("branch", "critical", "alternate", "contingency"),
      name: fc.option(fc.string({ minLength: 1, maxLength: 30 }), {
        nil: undefined,
      }),
      warning: fc.option(fc.string({ minLength: 1, maxLength: 30 }), {
        nil: undefined,
      }),
      steps: fc.option(
        fc.array(stepArb(n - 1), { minLength: 1, maxLength: 3 }),
        { nil: undefined }
      ),
    });

    return fc.record<StrategyStep>({
      id: stepIdArb,
      type: fc.constantFrom("move", "switch", "item", "text", "faint"),
      description: fc.option(fc.string({ minLength: 1, maxLength: 50 }), {
        nil: undefined,
      }),
      notes: fc.option(fc.string({ minLength: 1, maxLength: 50 }), {
        nil: undefined,
      }),
      player: fc.option(fc.constantFrom("Player 1", "Player 2", "Boss"), {
        nil: undefined,
      }),
      warning: fc.option(fc.string({ minLength: 1, maxLength: 30 }), {
        nil: undefined,
      }),
      variations: fc.option(
        fc.array(variationArb, { minLength: 1, maxLength: 2 }),
        { nil: undefined }
      ),
    });
  });

  return fc.array(stepArb(2), { minLength: 1, maxLength: 5 });
};

// Also arbitrary variations to fuzz navigation with valid and invalid/malformed inputs
const arbitraryFuzzVariation: fc.Arbitrary<StrategyVariation> = fc.oneof(
  // Valid variation with steps
  fc.record<StrategyVariation>({
    type: fc.string(),
    name: fc.option(fc.string(), { nil: undefined }),
    steps: fc.array(
      fc.record<StrategyStep>({
        id: fc.string({ minLength: 1 }),
        type: fc.string(),
      }),
      { minLength: 0, maxLength: 4 }
    ),
  }),
  // Variation with undefined / null / malformed steps
  fc.record<StrategyVariation>({
    type: fc.string(),
    name: fc.option(fc.string(), { nil: undefined }),
    steps: fc.constant(undefined),
  }),
  // Completely untyped or null object cast as StrategyVariation
  fc.constant(null as unknown as StrategyVariation),
  fc.constant(undefined as unknown as StrategyVariation),
  fc.constant({ type: "empty" } as StrategyVariation)
);

type ActionCommand =
  | {
      type: "NAVIGATE";
      pickFromCurrent: boolean;
      variationIndex: number;
      fallbackVar: StrategyVariation;
    }
  | { type: "BACK" }
  | { type: "RESET" }
  | { type: "INITIALIZE"; useNull: boolean };

const arbitraryActionCommand: fc.Arbitrary<ActionCommand> = fc.oneof(
  fc.record({
    type: fc.constant("NAVIGATE" as const),
    pickFromCurrent: fc.boolean(),
    variationIndex: fc.nat(),
    fallbackVar: arbitraryFuzzVariation,
  }),
  fc.constant({ type: "BACK" as const }),
  fc.constant({ type: "RESET" as const }),
  fc.record({
    type: fc.constant("INITIALIZE" as const),
    useNull: fc.boolean(),
  })
);

function collectAllStepIds(steps: StrategyStep[]): Set<string> {
  const ids = new Set<string>();
  const stack: (StrategyStep[] | undefined)[] = [steps];
  while (stack.length > 0) {
    const stepList = stack.pop();
    for (const step of stepList ?? []) {
      if (step.id) {
        ids.add(step.id);
      }
      for (const variation of step.variations ?? []) {
        stack.push(variation.steps);
      }
    }
  }
  return ids;
}

function findTargetVariation(
  state: ReturnType<typeof createInitialStrategyState>,
  pickFromCurrent: boolean,
  variationIndex: number,
  fallbackVar: StrategyVariation | null | undefined
): StrategyVariation | null | undefined {
  if (!pickFromCurrent || state.currentStrategyView.length === 0) {
    return fallbackVar;
  }
  for (const step of state.currentStrategyView) {
    if (step.variations && step.variations.length > 0) {
      const selectedVar =
        step.variations[variationIndex % step.variations.length];
      if (selectedVar) {
        return selectedVar;
      }
    }
  }
  return fallbackVar;
}

describe("Strategy State Machine Fuzzer", () => {
  it("maintains invariants across random sequences of navigation, branching, and backtracking", () => {
    fc.assert(
      fc.property(
        generateStrategyArbitrary(),
        fc.array(arbitraryActionCommand, { minLength: 1, maxLength: 50 }),
        (initialSteps, commands) => {
          let state = initializeStrategyState(initialSteps);
          const initialValidIds = collectAllStepIds(initialSteps);

          const applySafely = (
            fn: () => ReturnType<typeof createInitialStrategyState>
          ) => {
            let nextState = state;
            expect(() => {
              nextState = fn();
            }).not.toThrow();
            state = nextState;
          };

          const executeCommand = (cmd: (typeof commands)[number]): void => {
            switch (cmd.type) {
              case "NAVIGATE": {
                const target = findTargetVariation(
                  state,
                  cmd.pickFromCurrent,
                  cmd.variationIndex,
                  cmd.fallbackVar
                );
                const currentState = state;
                applySafely(() =>
                  navigateToVariationState(currentState, target)
                );
                break;
              }
              case "BACK": {
                const currentState = state;
                applySafely(() => navigateBackState(currentState));
                break;
              }
              case "RESET": {
                applySafely(() => resetStrategyState());
                break;
              }
              case "INITIALIZE": {
                const initArg = cmd.useNull ? null : initialSteps;
                applySafely(() => initializeStrategyState(initArg));
                break;
              }
              default: {
                throw new Error(
                  `Unhandled strategy command: ${JSON.stringify(cmd)}`
                );
              }
            }
          };

          const assertStateInvariants = () => {
            const historyLen = state.strategyHistory.length;
            const breadcrumbsLen = state.breadcrumbs.length;
            expect(historyLen).toBeGreaterThanOrEqual(0);
            expect(breadcrumbsLen).toBeGreaterThanOrEqual(0);
            expect(historyLen).toBe(breadcrumbsLen);

            const currentView = state.currentStrategyView;
            expect(Array.isArray(currentView)).toBe(true);
            for (const step of currentView) {
              expect(step).toBeDefined();
              expect(typeof step.id).toBe("string");
              expect(step.id.length).toBeGreaterThan(0);
            }

            for (const histView of state.strategyHistory) {
              expect(Array.isArray(histView)).toBe(true);
              for (const step of histView) {
                expect(step).toBeDefined();
                expect(typeof step.id).toBe("string");
                expect(step.id.length).toBeGreaterThan(0);
              }
            }
          };

          for (const cmd of commands) {
            executeCommand(cmd);
            assertStateInvariants();
          }

          // Resetting returns to initial empty state without leaving dangling references
          state = resetStrategyState();
          expect(state.currentStrategyView).toEqual([]);
          expect(state.strategyHistory).toEqual([]);
          expect(state.breadcrumbs).toEqual([]);

          // Re-initializing to initialSteps restores valid step 0 references
          state = initializeStrategyState(initialSteps);
          expect(state.currentStrategyView).toBe(initialSteps);
          expect(state.strategyHistory).toEqual([]);
          expect(state.breadcrumbs).toEqual([]);
          if (initialSteps.length > 0 && state.currentStrategyView[0]?.id) {
            expect(initialValidIds.has(state.currentStrategyView[0].id)).toBe(
              true
            );
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});
