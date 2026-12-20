import type { StrategyStep, StrategyVariation } from "@/types/strategy";
import type { Team, TeamCoverage, TeamSummary } from "@/types/teams";

const SAFE_TEAM_ID_REGEX = /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/u;

/** Convert a region or trainer name into a safe lowercase URL/file slug. */
function toTeamDataSlug(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/gu, "-")
    .replaceAll(/^-+|-+$/gu, "");
}

/** Validate a team ID before using it as a directory segment. */
function isSafeTeamId(teamId: string): boolean {
  return SAFE_TEAM_ID_REGEX.test(teamId);
}

/** Relative URL path under `public/data/` for a team's trainer strategy file. */
function getMemberStrategyRelativePath(
  teamId: string,
  region: string,
  member: string
): string {
  return `teams/${teamId}/${toTeamDataSlug(region)}/${toTeamDataSlug(member)}.json`;
}

/** Strip redundant/ephemeral fields from a StrategyVariation for lean JSON persistence. */
function cleanStrategyVariation(
  variation: StrategyVariation
): StrategyVariation {
  const cleaned: StrategyVariation = {};
  const trimmedName = variation.name?.trim();
  const trimmedWarning = variation.warning?.trim();
  if (trimmedName) {
    cleaned.name = trimmedName;
  }
  if (variation.kind) {
    cleaned.kind = variation.kind;
  }
  if (trimmedWarning) {
    cleaned.warning = trimmedWarning;
  }
  const cleanedSteps = cleanStrategySteps(variation.steps ?? []);
  if (cleanedSteps.length > 0) {
    cleaned.steps = cleanedSteps;
  }
  return cleaned;
}

function cleanActionList(actions?: string[]): string[] {
  return (actions ?? []).map((a) => a.trim()).filter((a) => a.length > 0);
}

function assignOptionalStepFields(
  target: StrategyStep,
  source: StrategyStep
): void {
  const player = source.player?.trim();
  const tip = source.tip?.trim();
  const warning = source.warning?.trim();
  const actions = cleanActionList(source.actions);

  if (player) {
    target.player = player;
  }
  if (actions.length > 0) {
    target.actions = actions;
  }
  if (tip) {
    target.tip = tip;
  }
  if (warning) {
    target.warning = warning;
  }
}

/** Strip redundant/ephemeral fields (id, type, empty warning/variations) for lean JSON persistence. */
function cleanStrategySteps(steps: StrategyStep[]): StrategyStep[] {
  const result: StrategyStep[] = [];
  for (const step of steps) {
    const cleaned: StrategyStep = {};
    assignOptionalStepFields(cleaned, step);
    const cleanedVariations = (step.variations ?? [])
      .map(cleanStrategyVariation)
      .filter(
        (v) =>
          v.name !== undefined ||
          v.warning !== undefined ||
          (v.steps !== undefined && v.steps.length > 0)
      );
    if (cleanedVariations.length > 0) {
      cleaned.variations = cleanedVariations;
    }
    if (Object.keys(cleaned).length > 0) {
      result.push(cleaned);
    }
  }
  return result;
}

/** Compute a team's minimal coverage manifest (region -> sorted member names). */
function computeTeamCoverage(
  enemyPools?: Team["enemyPools"],
  strategies?: Team["strategies"]
): TeamCoverage {
  const coverage: TeamCoverage = {};
  const regions = new Set([
    ...Object.keys(enemyPools ?? {}),
    ...Object.keys(strategies ?? {}),
  ]);

  for (const region of [...regions].sort((a, b) => a.localeCompare(b))) {
    const regionPools = enemyPools?.[region] ?? {};
    const regionStrategies = strategies?.[region] ?? {};
    const members = new Set([
      ...Object.keys(regionPools),
      ...Object.keys(regionStrategies),
    ]);

    const activeMembers: string[] = [];
    for (const member of members) {
      const enemyCount = regionPools[member]?.length ?? 0;
      const memberStrats = regionStrategies[member] ?? {};
      const strategyCount = Object.values(memberStrats).filter(
        (steps) => Array.isArray(steps) && steps.length > 0
      ).length;
      if (enemyCount > 0 || strategyCount > 0) {
        activeMembers.push(member);
      }
    }

    if (activeMembers.length > 0) {
      coverage[region] = activeMembers.sort((a, b) => a.localeCompare(b));
    }
  }

  return coverage;
}

/** Extract a minimal TeamSummary (for public/data/teams/index.json) from a full Team. */
function toTeamSummary(team: Team): TeamSummary {
  const { strategies, enemyPools, coverage, members, ...rest } = team;
  const computedCoverage =
    strategies !== undefined || enemyPools !== undefined
      ? computeTeamCoverage(enemyPools, strategies)
      : (coverage ?? {});
  const compactMembers = members
    .filter((m): m is NonNullable<typeof m> => m !== null)
    .map(({ dexId: _dexId, ivs, ...m }) => ({
      ...m,
      ...(ivs?.trim() ? { ivs: ivs.trim() } : {}),
    }));
  return {
    ...rest,
    id: team.id,
    members: compactMembers,
    coverage: computedCoverage,
  };
}

export {
  cleanStrategySteps,
  computeTeamCoverage,
  getMemberStrategyRelativePath,
  isSafeTeamId,
  toTeamDataSlug,
  toTeamSummary,
};
