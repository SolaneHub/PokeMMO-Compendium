import type { StrategyStep } from "@/types/strategy";
import type { Team, TeamMember } from "@/types/teams";
import type { EliteFourMember } from "@/utils/eliteFourMembers";

export const REGIONS = ["Kanto", "Johto", "Hoenn", "Sinnoh", "Unova"];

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
  memberName: string,
  pokemonName: string
): Team | null => {
  const currentPool = team.enemyPools?.[memberName];
  if (!currentPool) {
    return null;
  }
  return {
    ...team,
    enemyPools: {
      ...team.enemyPools,
      [memberName]: currentPool.filter((p) => p !== pokemonName),
    },
  };
};

export const addEnemyToTeamPool = (
  team: Team,
  memberName: string,
  pokemonName: string
): { team: Team; alreadyExists: boolean } => {
  const currentList = team.enemyPools?.[memberName] || [];
  if (currentList.includes(pokemonName)) {
    return { team, alreadyExists: true };
  }
  return {
    team: {
      ...team,
      enemyPools: {
        ...team.enemyPools,
        [memberName]: [...currentList, pokemonName],
      },
    },
    alreadyExists: false,
  };
};

export const getEnemyStrategies = (
  team: Team | null,
  memberName: string | null,
  enemyName: string | number | null
): StrategyStep[] => {
  if (!(team && memberName && enemyName) || typeof enemyName !== "string") {
    return [];
  }
  return team.strategies?.[memberName]?.[enemyName] || [];
};

export const updateEnemyStrategies = (
  team: Team,
  memberName: string,
  enemyName: string,
  steps: StrategyStep[]
): Team => ({
  ...team,
  strategies: {
    ...team.strategies,
    [memberName]: {
      ...team.strategies?.[memberName],
      [enemyName]: steps,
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
  const coveredCount = regionMembers.filter(
    (m) => Object.keys(strategies?.[m.name] || {}).length > 0
  ).length;
  return Math.round((coveredCount / regionMembers.length) * 100);
};
