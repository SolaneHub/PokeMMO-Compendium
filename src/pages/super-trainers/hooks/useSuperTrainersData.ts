import rawSuperTrainers from "@/data/superTrainers.json";
import { type SuperTrainer, SuperTrainerSchema } from "@/types/superTrainers";

const superTrainersData: SuperTrainer[] = (rawSuperTrainers as unknown[])
  .map((item) => SuperTrainerSchema.safeParse(item))
  .filter((r) => r.success)
  .map((r) => r.data)
  .sort((a, b) => (a.name || "").localeCompare(b.name || ""));

export const useSuperTrainersData = () => {
  return {
    superTrainersData,
    isLoading: false,
    error: null as Error | null,
  };
};

export type UseSuperTrainersDataReturn = ReturnType<
  typeof useSuperTrainersData
>;
