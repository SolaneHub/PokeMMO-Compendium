import { useCallback } from "react";

import { useToast } from "@/context/ToastContext";
import { clearQueryCache, useDataQuery } from "@/hooks/useDataQuery";
import {
  createUserTeam,
  deleteUserTeam,
  getTeams,
  TEAMS_QUERY_KEY,
} from "@/services/teamsService";
import type { Team, TeamSummary } from "@/types/teams";

export function useUserTeams() {
  const showToast = useToast();

  const { data, isLoading, error, refetch } = useDataQuery<TeamSummary[]>(
    TEAMS_QUERY_KEY,
    () => getTeams(),
    { enabled: true }
  );

  const teams = data ?? [];

  const createTeam = useCallback(
    async (teamName: string) => {
      try {
        const newTeam: Omit<Team, "id"> = {
          name: teamName,
          region: null,
          members: new Array(6).fill(null),
          strategies: {},
          enemyPools: {},
        };
        const teamId = await createUserTeam(newTeam);
        clearQueryCache(TEAMS_QUERY_KEY);
        refetch().catch(() => {
          // Ignore background refetch errors
        });
        showToast("Team created successfully!", "success");
        return teamId;
      } catch {
        showToast("Failed to create team", "error");
        return null;
      }
    },
    [refetch, showToast]
  );

  const deleteTeam = useCallback(
    async (teamId: string) => {
      try {
        await deleteUserTeam(teamId);
        clearQueryCache(TEAMS_QUERY_KEY);
        refetch().catch(() => {
          // Ignore background refetch errors
        });
        showToast("Team deleted successfully.", "success");
      } catch {
        showToast("Failed to delete team. Please try again.", "error");
      }
    },
    [refetch, showToast]
  );

  return {
    teams,
    loading: isLoading,
    error,
    refetch,
    createTeam,
    deleteTeam,
  };
}

export type UseUserTeamsReturn = ReturnType<typeof useUserTeams>;
