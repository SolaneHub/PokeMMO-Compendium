import {
  type TrainerRerunData,
  TrainerRerunDataSchema,
} from "@/types/trainerRerun";

import { fetchDocumentData, TRAINER_RERUN_COLLECTION } from "./common";

/**
 * Fetches Trainer Rerun data from Firestore.
 * There's only one main document for trainer rerun.
 */
export async function getTrainerRerun(): Promise<TrainerRerunData | null> {
  return fetchDocumentData<TrainerRerunData>(
    TRAINER_RERUN_COLLECTION,
    "main",
    TrainerRerunDataSchema
  );
}
