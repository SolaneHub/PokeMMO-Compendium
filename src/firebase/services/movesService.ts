import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  setDoc,
} from "firebase/firestore/lite";

import { db } from "@/firebase/config";
import {
  assertFirestoreDocSizeBudget,
  commitBatchInChunks,
  MOVES_COLLECTION,
} from "@/firebase/services/common";
import { type Move, MoveSchema } from "@/types/pokemon";

const MOVES_SUMMARY_DOC_ID = "_summary";

export function getMoveDocId(id: number | string): string {
  return String(id);
}

/**
 * Fetches all Moves from the master list.
 * Reads the single '_summary' document first (1 Firestore read) and falls back
 * to querying the entire collection if '_summary' does not exist.
 */
export async function getMoves(): Promise<Move[]> {
  const summaryRef = doc(db, MOVES_COLLECTION, MOVES_SUMMARY_DOC_ID);
  const summaryDoc = await getDoc(summaryRef);

  if (summaryDoc.exists()) {
    const data = summaryDoc.data();
    const movesList = data["moves"];
    if (Array.isArray(movesList)) {
      const parsedMoves: Move[] = [];
      movesList.forEach((m, index) => {
        const result = MoveSchema.safeParse(m);
        if (result.success) {
          parsedMoves.push(result.data);
        } else {
          console.warn(
            `[Zod Validation] Invalid Move in summary at index: ${index}`,
            result.error
          );
        }
      });
      return parsedMoves.sort((a, b) => a.name.localeCompare(b.name));
    }
  }

  const movesRef = collection(db, MOVES_COLLECTION);
  const q = query(movesRef, orderBy("name"));
  const querySnapshot = await getDocs(q);
  const moves: Move[] = [];
  querySnapshot.forEach((docSnap) => {
    if (docSnap.id.startsWith("_")) return;
    const raw = docSnap.data();
    const parsedId =
      typeof raw["id"] === "number"
        ? raw["id"]
        : Number.parseInt(docSnap.id, 10);
    const data = { ...raw, id: parsedId };
    const result = MoveSchema.safeParse(data);
    if (result.success) {
      moves.push(result.data);
    } else {
      console.warn(
        `[Zod Validation] Invalid Move data for doc ID: ${docSnap.id}`,
        result.error
      );
    }
  });
  return moves;
}

function buildMovesSummaryPayload(movesList: Move[]) {
  const sorted = [...movesList].sort((a, b) => a.name.localeCompare(b.name));
  const payload = {
    moves: sorted,
    lastUpdated: new Date().toISOString(),
  };
  assertFirestoreDocSizeBudget(
    payload,
    `${MOVES_COLLECTION}/${MOVES_SUMMARY_DOC_ID}`
  );
  return payload;
}

/**
 * Updates the Moves '_summary' metadata document.
 */
export async function updateMovesSummary(movesList: Move[]) {
  const summaryRef = doc(db, MOVES_COLLECTION, MOVES_SUMMARY_DOC_ID);
  const payload = buildMovesSummaryPayload(movesList);
  await setDoc(summaryRef, payload);
}

/**
 * Saves a Move to the master list and updates '_summary' if provided.
 */
export async function saveMove(move: Move, currentMoves?: Move[]) {
  if (!move.name) throw new Error("Move name is required");
  if (!move.id || move.id <= 0) {
    throw new Error("Valid numeric Move ID is required");
  }
  const validated = MoveSchema.parse(move);
  const docId = getMoveDocId(validated.id);
  const docRef = doc(db, MOVES_COLLECTION, docId);
  const cleanMove = structuredClone(validated);

  const summaryPayload = currentMoves
    ? buildMovesSummaryPayload(
        currentMoves.some((m) => m.id === validated.id)
          ? currentMoves.map((m) => (m.id === validated.id ? cleanMove : m))
          : [...currentMoves, cleanMove]
      )
    : null;

  await setDoc(docRef, cleanMove);

  if (summaryPayload) {
    await setDoc(
      doc(db, MOVES_COLLECTION, MOVES_SUMMARY_DOC_ID),
      summaryPayload
    );
  }
}

/**
 * Deletes a Move from the master list and updates '_summary' if provided.
 */
export async function deleteMove(id: number | string, currentMoves?: Move[]) {
  const docId = getMoveDocId(id);
  const docRef = doc(db, MOVES_COLLECTION, docId);

  const summaryPayload = currentMoves
    ? buildMovesSummaryPayload(
        currentMoves.filter(
          (m) =>
            m.id !== (typeof id === "number" ? id : Number.parseInt(id, 10))
        )
      )
    : null;

  await deleteDoc(docRef);

  if (summaryPayload) {
    await setDoc(
      doc(db, MOVES_COLLECTION, MOVES_SUMMARY_DOC_ID),
      summaryPayload
    );
  }
}

/**
 * Completely replaces the 'moves' collection with a new dataset (e.g. from dump)
 * and regenerates '_summary'. Deletes any stale documents not present in the new dataset.
 */
export async function replaceAllMoves(
  movesList: Move[],
  onProgress?: (completed: number, total: number) => void
): Promise<number> {
  if (!movesList || movesList.length === 0) {
    return 0;
  }

  const validatedMoves = movesList.map((move) => MoveSchema.parse(move));
  const summaryPayload = buildMovesSummaryPayload(validatedMoves);

  const newDocIds = new Set(validatedMoves.map((m) => getMoveDocId(m.id)));
  const existingSnapshot = await getDocs(collection(db, MOVES_COLLECTION));
  const staleDocIds = existingSnapshot.docs
    .map((d) => d.id)
    .filter((id) => !id.startsWith("_") && !newDocIds.has(id));

  const totalSteps = staleDocIds.length + validatedMoves.length + 1;
  let completed = 0;

  if (staleDocIds.length > 0) {
    await commitBatchInChunks(staleDocIds, 400, (batch, staleId) => {
      batch.delete(doc(db, MOVES_COLLECTION, staleId));
    });
    completed += staleDocIds.length;
    onProgress?.(completed, totalSteps);
  }

  await commitBatchInChunks(validatedMoves, 400, (batch, move) => {
    const docId = getMoveDocId(move.id);
    const docRef = doc(db, MOVES_COLLECTION, docId);
    batch.set(docRef, structuredClone(move));
  });
  completed += validatedMoves.length;
  onProgress?.(completed, totalSteps);

  await setDoc(doc(db, MOVES_COLLECTION, MOVES_SUMMARY_DOC_ID), summaryPayload);
  completed += 1;
  onProgress?.(completed, totalSteps);

  return validatedMoves.length;
}
