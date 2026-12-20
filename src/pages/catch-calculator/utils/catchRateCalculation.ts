import { BALL_TYPES, STATUS_CONDITIONS } from "@/constants/calculatorConstants";
import type { Pokemon } from "@/types/pokemon";

const BALL_MULTIPLIER_MAP = new Map(
  BALL_TYPES.map((b) => [b.name, b.multiplier])
);
const STATUS_MULTIPLIER_MAP = new Map(
  STATUS_CONDITIONS.map((s) => [s.name, s.multiplier])
);

const getNestBallMultiplier = (level: number) => {
  if (level <= 16) {
    return 4;
  }
  return Math.max(1, 4 - (level - 16) * 0.2);
};

const getDreamBallMultiplier = (turns: number) => {
  if (turns >= 3) {
    return 4;
  }
  if (turns === 2) {
    return 2.5;
  }
  if (turns === 1) {
    return 1.5;
  }
  return 1;
};

/**
 * Helper to calculate the specific multiplier for each Poke Ball type.
 * Extracted and decomposed to reduce cognitive complexity.
 */
const calculateBallMultiplier = (props: {
  ballType: string;
  isNightOrCave: boolean;
  baseSpeed: number;
  dreamBallTurns: number;
  targetLevel: number;
  turnsPassed: number;
  repeatBallCaptures: number;
  baseCatchRate: number;
}): number => {
  const {
    ballType,
    isNightOrCave,
    baseSpeed,
    dreamBallTurns,
    targetLevel,
    turnsPassed,
    repeatBallCaptures,
    baseCatchRate,
  } = props;

  switch (ballType) {
    case "Dusk Ball":
      return isNightOrCave ? 2.5 : 1;
    case "Fast Ball":
      return baseSpeed >= 100 ? 4 : 1;
    case "Dream Ball":
      return getDreamBallMultiplier(dreamBallTurns);
    case "Nest Ball":
      return getNestBallMultiplier(targetLevel);
    case "Timer Ball":
      return Math.min(4, 1 + (turnsPassed - 1) * 0.3);
    case "Repeat Ball":
      return Math.min(2.5, 1 + repeatBallCaptures * 0.1);
    case "Quick Ball":
      if (turnsPassed === 1) {
        return baseCatchRate >= 154 ? 255 : 5;
      }
      return 1;
    default:
      return BALL_MULTIPLIER_MAP.get(ballType) ?? 1;
  }
};

export interface CatchProbabilityProps {
  selectedPokemon: Pokemon | null;
  targetHpPercentage: number;
  statusCondition: string;
  ballType: string;
  dreamBallTurns: number;
  targetLevel: number;
  turnsPassed: number;
  repeatBallCaptures: number;
  isNightOrCave: boolean;
}

export function calculateCatchRate({
  selectedPokemon,
  targetHpPercentage,
  statusCondition,
  ballType,
  dreamBallTurns,
  targetLevel,
  turnsPassed,
  repeatBallCaptures,
  isNightOrCave,
}: CatchProbabilityProps): number {
  if (
    selectedPokemon?.catchRate === null ||
    selectedPokemon?.catchRate === undefined
  ) {
    return 0;
  }

  const baseCatchRate = selectedPokemon.catchRate;

  if (Number.isNaN(baseCatchRate)) {
    return 0;
  }

  const maxHp = 100;
  const currentHp = maxHp * (targetHpPercentage / 100);

  const ballMult = calculateBallMultiplier({
    ballType,
    isNightOrCave,
    baseSpeed: selectedPokemon.baseStats.spe || 0,
    dreamBallTurns,
    targetLevel,
    turnsPassed,
    repeatBallCaptures,
    baseCatchRate,
  });

  const statusMult = STATUS_MULTIPLIER_MAP.get(statusCondition) ?? 1;

  // Master Ball Check
  if (ballMult === 255) {
    return 100;
  }

  // Formula
  const x =
    (((maxHp * 3 - currentHp * 2) * baseCatchRate * ballMult) / (maxHp * 3)) *
    statusMult;

  if (x > 255) {
    return 100;
  }
  if (x <= 0) {
    return 0;
  }

  // Final Catch Rate logic
  const y = 65_536 / Math.sqrt(Math.sqrt(255 / x));
  const finalCatchRate = (y / 65_536) ** 4 * 100;

  return Math.min(finalCatchRate, 100);
}
