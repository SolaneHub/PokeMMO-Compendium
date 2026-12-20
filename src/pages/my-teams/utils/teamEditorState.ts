import type { StrategyStep } from "@/types/strategy";
import type { Team, TeamMember } from "@/types/teams";
import type { EliteFourMember } from "@/utils/eliteFourMembers";

export const REGIONS = ["Kanto", "Johto", "Hoenn", "Sinnoh", "Unova"];

export interface StrategyTarget {
  region: string;
  memberName: string;
}

export const updateTeamMemberAt = (
  team: Team,
  slotIndex: number,
  member: TeamMember
): Team => {
  const members = [...team.members];
  members[slotIndex] = member;
  return { ...team, members };
};

export const removeEnemyFromTeamPool = (
  team: Team,
  region: string,
  memberName: string,
  pokemonName: string
): Team | null => {
  const regionPools = team.enemyPools?.[region];
  const currentPool = regionPools?.[memberName];
  if (!currentPool) {
    return null;
  }
  return {
    ...team,
    enemyPools: {
      ...team.enemyPools,
      [region]: {
        ...regionPools,
        [memberName]: currentPool.filter((p) => p !== pokemonName),
      },
    },
  };
};

export const addEnemyToTeamPool = (
  team: Team,
  region: string,
  memberName: string,
  pokemonName: string
): { team: Team; alreadyExists: boolean } => {
  const regionPools = team.enemyPools?.[region];
  const currentList = regionPools?.[memberName] || [];
  if (currentList.includes(pokemonName)) {
    return { team, alreadyExists: true };
  }
  return {
    team: {
      ...team,
      enemyPools: {
        ...team.enemyPools,
        [region]: {
          ...regionPools,
          [memberName]: [...currentList, pokemonName],
        },
      },
    },
    alreadyExists: false,
  };
};

export const getEnemyStrategies = (
  team: Team | null,
  region: string | null,
  memberName: string | null,
  enemyName: string | number | null
): StrategyStep[] => {
  if (
    !(team && region && memberName && enemyName) ||
    typeof enemyName !== "string"
  ) {
    return [];
  }
  return team.strategies?.[region]?.[memberName]?.[enemyName] || [];
};

export const updateEnemyStrategies = (
  team: Team,
  target: StrategyTarget,
  enemyName: string,
  steps: StrategyStep[]
): Team => ({
  ...team,
  strategies: {
    ...team.strategies,
    [target.region]: {
      ...team.strategies?.[target.region],
      [target.memberName]: {
        ...team.strategies?.[target.region]?.[target.memberName],
        [enemyName]: steps,
      },
    },
  },
});

export const calculateRegionCoveragePercent = (
  region: string,
  availableMembers: EliteFourMember[],
  strategies?: Team["strategies"]
): number => {
  const regionMembers = availableMembers.filter((m) => m.region === region);
  if (regionMembers.length === 0) {
    return 0;
  }
  const regionStrategies = strategies?.[region];
  const coveredCount = regionMembers.filter(
    (m) => Object.keys(regionStrategies?.[m.name] || {}).length > 0
  ).length;
  return Math.round((coveredCount / regionMembers.length) * 100);
};
