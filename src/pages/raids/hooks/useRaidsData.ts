import { useMemo } from "react";

import { RAIDS_COLLECTION } from "@/firebase/services/common";
import { useCollectionData } from "@/hooks/useCollectionData";
import { RaidSchema } from "@/types/raids";

export type { Raid } from "@/types/raids";

export const useRaidsData = () => {
  const { data, isLoading, error } = useCollectionData(
    RAIDS_COLLECTION,
    RaidSchema,
    {
      sortFn: (a, b) => {
        if (a.stars !== b.stars) return a.stars - b.stars;
        return a.name.localeCompare(b.name);
      },
    }
  );

  const raidsData = useMemo(() => data ?? [], [data]);
  const raidsMap = useMemo(
    () => new Map(raidsData.map((r) => [r.name, r])),
    [raidsData]
  );
  const starLevels = useMemo(
    () => [...new Set(raidsData.map((r) => r.stars))].sort((a, b) => a - b),
    [raidsData]
  );

  return {
    raidsData,
    raidsMap,
    starLevels,
    isLoading,
    error,
  };
};

export type UseRaidsDataReturn = ReturnType<typeof useRaidsData>;
