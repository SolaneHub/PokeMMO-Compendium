import { useCallback, useState } from "react";

import type { StrategyStep, StrategyVariation } from "@/types/strategy";
import {
  createInitialStrategyState,
  initializeStrategyState,
  navigateBackState,
  navigateToVariationState,
  resetStrategyState,
  type StrategyNavigationState,
} from "@/utils/strategyStateMachine";

export function useStrategyNavigation() {
  const [state, setState] = useState<StrategyNavigationState>(
    createInitialStrategyState
  );

  const initializeStrategy = useCallback((strategy: StrategyStep[] | null) => {
    setState(initializeStrategyState(strategy));
  }, []);

  const navigateToStep = useCallback((item: StrategyVariation) => {
    setState((prev) => navigateToVariationState(prev, item));
  }, []);

  const navigateBack = useCallback(() => {
    setState((prev) => navigateBackState(prev));
  }, []);

  const resetStrategy = useCallback(() => {
    setState(resetStrategyState());
  }, []);

  return {
    currentStrategyView: state.currentStrategyView,
    strategyHistory: state.strategyHistory,
    breadcrumbs: state.breadcrumbs,
    initializeStrategy,
    navigateToStep,
    navigateBack,
    resetStrategy,
  };
}
