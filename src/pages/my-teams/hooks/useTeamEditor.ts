import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import { useToast } from "@/context/ToastContext";
import { clearQueryCache } from "@/hooks/useDataQuery";
import {
  getUserTeam,
  TEAMS_QUERY_KEY,
  updateUserTeam,
} from "@/services/teamsService";
import type { StrategyStep, StrategyVariation } from "@/types/strategy";
import type { Team } from "@/types/teams";

const ensureStepIds = (steps: StrategyStep[]): StrategyStep[] => {
  if (!Array.isArray(steps)) {
    return [];
  }
  return steps.map((step) => {
    const newStep: StrategyStep = {
      ...step,
      id: step.id || crypto.randomUUID(),
      type: step.type || "main",
    };
    if (newStep.variations && Array.isArray(newStep.variations)) {
      newStep.variations = newStep.variations.map((v: StrategyVariation) => ({
        ...v,
        type: v.type || "step",
        steps: ensureStepIds(v.steps || []),
      }));
    }
    return newStep;
  });
};

const sanitizeMemberStrategies = (
  memberStrats: Record<string, StrategyStep[]>
): void => {
  for (const enemyName of Object.keys(memberStrats)) {
    const steps = memberStrats[enemyName];
    if (steps) {
      memberStrats[enemyName] = ensureStepIds(steps);
    }
  }
};

const sanitizeStrategies = (
  strategies: Team["strategies"]
): Team["strategies"] => {
  if (!strategies || typeof strategies !== "object") {
    return {};
  }
  for (const regionStrats of Object.values(strategies)) {
    if (regionStrats && typeof regionStrats === "object") {
      for (const memberStrats of Object.values(regionStrats)) {
        if (memberStrats && typeof memberStrats === "object") {
          sanitizeMemberStrategies(memberStrats);
        }
      }
    }
  }
  return strategies;
};

const sanitizeRegionPools = (
  regionPools: Record<string, string[]>
): Record<string, string[]> => {
  for (const member of Object.keys(regionPools)) {
    if (!Array.isArray(regionPools[member])) {
      regionPools[member] = [];
    }
  }
  return regionPools;
};

const sanitizeTeam = (teamData: Team | null): Team | null => {
  if (!teamData) {
    return null;
  }
  const sanitized: Team = structuredClone(teamData);
  sanitized.strategies = sanitizeStrategies(sanitized.strategies);
  sanitized.enemyPools ??= {};
  sanitized.members ??= [];
  if (sanitized.region === undefined) {
    sanitized.region = null;
  }

  for (const region of Object.keys(sanitized.enemyPools)) {
    const regionPools = sanitized.enemyPools[region];
    sanitized.enemyPools[region] =
      regionPools && typeof regionPools === "object"
        ? sanitizeRegionPools(regionPools)
        : {};
  }
  return sanitized;
};

export function useTeamEditor() {
  const { id: teamId } = useParams<{
    id: string;
  }>();
  const navigate = useNavigate();
  const showToast = useToast();
  const [team, setTeam] = useState<Team | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function load() {
      if (!teamId) {
        return;
      }
      try {
        const found = await getUserTeam(teamId);
        if (found) {
          const sanitized = sanitizeTeam(found);
          setTeam(sanitized);
        } else {
          showToast("Team not found", "error");
          navigate("/my-teams");
        }
      } catch {
        // Error is handled by showing a toast notification to the user
        showToast("Error loading team", "error");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [teamId, navigate, showToast]);

  const saveTeam = async (updatedTeam?: Team) => {
    const teamToSave = updatedTeam || team;
    if (!(teamToSave && teamId)) {
      return;
    }
    setSaving(true);
    const sanitizedToSave = sanitizeTeam(teamToSave);
    if (!sanitizedToSave) {
      return;
    }

    try {
      await updateUserTeam(teamId, {
        name: sanitizedToSave.name,
        region: sanitizedToSave.region,
        members: sanitizedToSave.members,
        strategies: sanitizedToSave.strategies,
        enemyPools: sanitizedToSave.enemyPools,
      });
      clearQueryCache(TEAMS_QUERY_KEY);
      showToast("Team saved successfully!", "success");
      setTeam(sanitizedToSave);
    } catch {
      // Error is handled by showing a toast notification to the user
      showToast("Failed to save team. Data might be invalid.", "error");
    } finally {
      setSaving(false);
    }
  };

  return { team, setTeam, loading, saving, saveTeam };
}

export type UseTeamEditorReturn = ReturnType<typeof useTeamEditor>;
