import type { StrategyStep, StrategyVariation } from "@/types/strategy";

export interface StrategyNavigationState {
  currentStrategyView: StrategyStep[];
  strategyHistory: StrategyStep[][];
  breadcrumbs: string[];
}

export function createInitialStrategyState(): StrategyNavigationState {
  return {
    currentStrategyView: [],
    strategyHistory: [],
    breadcrumbs: [],
  };
}

export function initializeStrategyState(
  strategy: StrategyStep[] | null
): StrategyNavigationState {
  return {
    currentStrategyView: strategy || [],
    strategyHistory: [],
    breadcrumbs: [],
  };
}

export function navigateToVariationState(
  state: StrategyNavigationState,
  item: StrategyVariation | null | undefined
): StrategyNavigationState {
  if (item?.steps && Array.isArray(item.steps)) {
    return {
      currentStrategyView: item.steps,
      strategyHistory: [...state.strategyHistory, state.currentStrategyView],
      breadcrumbs: [...state.breadcrumbs, item.name || "Next"],
    };
  }
  return state;
}

export function navigateBackState(
  state: StrategyNavigationState
): StrategyNavigationState {
  const previousView = state.strategyHistory.at(-1);
  if (previousView) {
    return {
      currentStrategyView: previousView,
      strategyHistory: state.strategyHistory.slice(0, -1),
      breadcrumbs: state.breadcrumbs.slice(0, -1),
    };
  }
  return state;
}

export function resetStrategyState(): StrategyNavigationState {
  return createInitialStrategyState();
}
