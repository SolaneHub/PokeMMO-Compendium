import { doc, setDoc } from "firebase/firestore/lite";

import { db } from "@/firebase/config";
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

/**
 * Updates Trainer Rerun document.
 */
export async function updateTrainerRerun(data: TrainerRerunData) {
  const validatedData = TrainerRerunDataSchema.parse(data);
  const docRef = doc(db, TRAINER_RERUN_COLLECTION, "main");
  const cleanData = structuredClone(validatedData);
  await setDoc(docRef, cleanData);
}
