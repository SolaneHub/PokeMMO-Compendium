import { useMemo } from "react";

import rawRaids from "@/data/raids.json";
import { type Raid, RaidSchema } from "@/types/raids";

export type { Raid } from "@/types/raids";

const raidsData: Raid[] = (rawRaids as unknown[])
  .map((item) => RaidSchema.safeParse(item))
  .filter((r) => r.success)
  .map((r) => r.data)
  .sort((a, b) => {
    if (a.stars !== b.stars) return a.stars - b.stars;
    return a.name.localeCompare(b.name);
  });

export const useRaidsData = () => {
  const raidsMap = useMemo(
    () => new Map(raidsData.map((r) => [r.name, r])),
    []
  );
  const starLevels = useMemo(
    () => [...new Set(raidsData.map((r) => r.stars))].sort((a, b) => a - b),
    []
  );

  return {
    raidsData,
    raidsMap,
    starLevels,
    isLoading: false,
    error: null as Error | null,
  };
};

export type UseRaidsDataReturn = ReturnType<typeof useRaidsData>;
