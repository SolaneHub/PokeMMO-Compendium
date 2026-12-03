import { useCallback } from "react";

import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import {
  createUserTeam,
  deleteUserTeam,
  getUserTeams,
  updateTeamStatus,
} from "@/firebase/services/teamsService";
import { clearQueryCache, useDataQuery } from "@/hooks/useDataQuery";
import type { Team } from "@/types/teams";

export function useUserTeams() {
  const { currentUser, loading: authLoading } = useAuth();
  const showToast = useToast();
  const uid = currentUser?.uid ?? "";
  const cacheKey = `user-teams:${uid}`;

  const { data, isLoading, error, refetch } = useDataQuery<Team[]>(
    cacheKey,
    () => {
      if (!currentUser) return Promise.resolve([]);
      return getUserTeams(currentUser.uid);
    },
    { enabled: Boolean(currentUser) }
  );

  const teams = data ?? [];

  const createTeam = useCallback(
    async (teamName: string) => {
      if (!currentUser) return null;
      try {
        const newTeam: Team = {
          name: teamName,
          region: null,
          members: new Array(6).fill(null),
          strategies: {},
          enemyPools: {},
          status: "draft",
        };
        const teamId = await createUserTeam(currentUser.uid, newTeam);
        clearQueryCache(cacheKey);
        refetch().catch(() => {
          // Ignore background refetch errors
        });
        showToast("Team created successfully!", "success");
        return teamId;
      } catch {
        // Error handled by showing a toast notification to the user
        showToast("Failed to create team", "error");
        return null;
      }
    },
    [currentUser, cacheKey, refetch, showToast]
  );

  const deleteTeam = useCallback(
    async (teamId: string) => {
      if (!currentUser) return;
      try {
        await deleteUserTeam(currentUser.uid, teamId);
        clearQueryCache(cacheKey);
        refetch().catch(() => {
          // Ignore background refetch errors
        });
        showToast("Team deleted successfully.", "success");
      } catch {
        // Error handled by showing a toast notification to the user
        showToast("Failed to delete team. Please try again.", "error");
      }
    },
    [currentUser, cacheKey, refetch, showToast]
  );

  const updateStatus = useCallback(
    async (teamId: string, status: "pending" | "draft") => {
      if (!currentUser) return;
      try {
        await updateTeamStatus(currentUser.uid, teamId, status);
        clearQueryCache(cacheKey);
        refetch().catch(() => {
          // Ignore background refetch errors
        });
        if (status === "pending") {
          showToast("Team submitted for approval!", "success");
        } else {
          showToast("Team submission cancelled.", "info");
        }
      } catch {
        // Error handled by showing a toast notification to the user
        if (status === "pending") {
          showToast("Failed to submit team. Please try again.", "error");
        } else {
          showToast("Failed to cancel submission. Please try again.", "error");
        }
      }
    },
    [currentUser, cacheKey, refetch, showToast]
  );

  return {
    teams,
    loading: authLoading || isLoading,
    error,
    refetch,
    createTeam,
    deleteTeam,
    updateStatus,
    authLoading,
    currentUser,
  };
}

export type UseUserTeamsReturn = ReturnType<typeof useUserTeams>;
