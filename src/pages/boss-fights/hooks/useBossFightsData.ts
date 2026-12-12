import rawBossFights from "@/data/bossFights.json";
import { type BossFight, BossFightSchema } from "@/types/bossFights";

const bossFightsData: BossFight[] = (rawBossFights as unknown[])
  .map((item) => BossFightSchema.safeParse(item))
  .filter((r) => r.success)
  .map((r) => r.data)
  .sort((a, b) => (a.name || "").localeCompare(b.name || ""));

export const useBossFightsData = () => {
  return {
    bossFightsData,
    isLoading: false,
    error: null as Error | null,
  };
};

export type UseBossFightsDataReturn = ReturnType<typeof useBossFightsData>;
