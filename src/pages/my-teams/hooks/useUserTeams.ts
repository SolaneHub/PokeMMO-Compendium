import { useCallback } from "react";

import { useToast } from "@/context/ToastContext";
import { clearQueryCache, useDataQuery } from "@/hooks/useDataQuery";
import {
  createUserTeam,
  deleteUserTeam,
  getUserTeams,
} from "@/services/teamsService";
import type { Team } from "@/types/teams";

export function useUserTeams() {
  const showToast = useToast();
  const cacheKey = "user-teams:local";

  const { data, isLoading, error, refetch } = useDataQuery<Team[]>(
    cacheKey,
    () => getUserTeams(),
    { enabled: true }
  );

  const teams = data ?? [];

  const createTeam = useCallback(
    async (teamName: string) => {
      try {
        const newTeam: Team = {
          name: teamName,
          region: null,
          members: new Array(6).fill(null),
          strategies: {},
          enemyPools: {},
          status: "approved",
          isPublic: true,
        };
        const teamId = await createUserTeam(newTeam);
        clearQueryCache(cacheKey);
        clearQueryCache("teams:approved");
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
    [cacheKey, refetch, showToast]
  );

  const deleteTeam = useCallback(
    async (teamId: string) => {
      try {
        await deleteUserTeam(teamId);
        clearQueryCache(cacheKey);
        clearQueryCache("teams:approved");
        refetch().catch(() => {
          // Ignore background refetch errors
        });
        showToast("Team deleted successfully.", "success");
      } catch {
        showToast("Failed to delete team. Please try again.", "error");
      }
    },
    [cacheKey, refetch, showToast]
  );

  const updateStatus = useCallback(
    async (_teamId: string, _status: "pending" | "draft") => {
      // No-op in local static mode
    },
    []
  );

  return {
    teams,
    loading: isLoading,
    error,
    refetch,
    createTeam,
    deleteTeam,
    updateStatus,
    authLoading: false,
    currentUser: null,
  };
}

export type UseUserTeamsReturn = ReturnType<typeof useUserTeams>;
