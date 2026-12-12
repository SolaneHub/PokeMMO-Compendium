import rawTrainerRerun from "@/data/trainerRerun.json";
import {
  type TrainerRerunData,
  TrainerRerunDataSchema,
} from "@/types/trainerRerun";

const parsedTrainerRerun = TrainerRerunDataSchema.safeParse(rawTrainerRerun);
const trainerRerunData: TrainerRerunData | null = parsedTrainerRerun.success
  ? parsedTrainerRerun.data
  : null;

export const useTrainerRerunData = () => {
  return {
    trainerRerunData,
    isLoading: false,
    error: parsedTrainerRerun.success ? null : parsedTrainerRerun.error,
  };
};

export type UseTrainerRerunDataReturn = ReturnType<typeof useTrainerRerunData>;
