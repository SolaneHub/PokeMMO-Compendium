import {
  collection,
  type DocumentData,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
} from "firebase/firestore/lite";

import { db } from "@/firebase/config";
import {
  commitBatchInChunks,
  getPokemonDocId,
  POKEDEX_COLLECTION,
} from "@/firebase/services/common";
import { type Pokemon, PokemonSchema } from "@/types/pokemon";

const POKEDEX_SUMMARY_DOC_ID = "_summary";

function toPokedexSummaryEntry(p: Pokemon): Pokemon {
  return {
    id: p.id,
    dexId: p.dexId,
    name: p.name,
    types: p.types || [],
    obtainable: p.obtainable,
    expType: p.expType,
    catchRate: p.catchRate,
    genderRatio: p.genderRatio,
    height: p.height,
    weight: p.weight,
    eggGroups: p.eggGroups || [],
    abilities: p.abilities || { main: [], hidden: null },
    baseStats: p.baseStats || {
      hp: 0,
      atk: 0,
      def: 0,
      spa: 0,
      spd: 0,
      spe: 0,
    },
    yields: p.yields || {
      exp: 0,
      evHp: 0,
      evAtk: 0,
      evDef: 0,
      evSpa: 0,
      evSpd: 0,
      evSpe: 0,
    },
    tiers: p.tiers || [],
    heldItems: p.heldItems || [],
    evolutions: p.evolutions || [],
    moves: [],
    locations: [],
  };
}

/**
 * Fetches all Pokemon data from the 'pokedex' collection.
 */
export async function getPokedexData(): Promise<Pokemon[]> {
  const pokedexRef = collection(db, POKEDEX_COLLECTION);
  const q = query(pokedexRef);
  const querySnapshot = await getDocs(q);
  const pokedex: Pokemon[] = [];
  querySnapshot.forEach((docSnap) => {
    if (docSnap.id.startsWith("_")) return;
    const raw = docSnap.data();
    const parsedId =
      typeof raw["id"] === "number"
        ? raw["id"]
        : Number.parseInt(docSnap.id, 10);
    const data = { ...raw, id: parsedId };
    const result = PokemonSchema.safeParse(data);
    if (result.success) {
      pokedex.push(result.data);
    } else {
      console.warn(
        `[Zod Validation] Invalid Pokemon data for doc ID: ${docSnap.id}`,
        result.error
      );
    }
  });
  return pokedex;
}

/**
 * Fetches the lightweight Pokedex summary (1 Firestore read).
 */
export async function getPokedexSummary(): Promise<Pokemon[]> {
  const summaryRef = doc(db, POKEDEX_COLLECTION, POKEDEX_SUMMARY_DOC_ID);
  const summaryDoc = await getDoc(summaryRef);

  if (summaryDoc.exists()) {
    const data = summaryDoc.data();
    const pokemonList = data["pokemonList"];
    if (Array.isArray(pokemonList)) {
      const pokedex: Pokemon[] = [];
      pokemonList.forEach((p, index) => {
        const result = PokemonSchema.safeParse(p);
        if (result.success) {
          pokedex.push(result.data);
        } else {
          console.warn(
            `[Zod Validation] Invalid Pokemon in summary at index: ${index}`,
            result.error
          );
        }
      });
      return pokedex;
    }
  }

  // Fallback: Fetch everything and generate summary if it doesn't exist
  const fullData = await getPokedexData();
  return fullData.map(toPokedexSummaryEntry);
}

/**
 * Fetches a single Pokemon by ID.
 */
export async function getPokemonById(
  id: string | number
): Promise<Pokemon | null> {
  const docId = getPokemonDocId(id);
  const docRef = doc(db, POKEDEX_COLLECTION, docId);
  const docSnap = await getDoc(docRef);

  if (docSnap.exists()) {
    const raw = docSnap.data();
    const parsedId =
      typeof raw["id"] === "number"
        ? raw["id"]
        : Number.parseInt(docSnap.id, 10);
    const data = { ...raw, id: parsedId };
    const result = PokemonSchema.safeParse(data);
    if (result.success) {
      return result.data;
    } else {
      console.warn(
        `[Zod Validation] Invalid Pokemon data for doc ID: ${docSnap.id}`,
        result.error
      );
      return null;
    }
  }
  return null;
}

/**
 * Updates the Pokedex summary metadata.
 */
export async function updatePokedexSummary(pokemonList: Pokemon[]) {
  const summary = pokemonList.map(toPokedexSummaryEntry);

  const summaryRef = doc(db, POKEDEX_COLLECTION, POKEDEX_SUMMARY_DOC_ID);
  await setDoc(summaryRef, {
    pokemonList: summary,
    lastUpdated: new Date().toISOString(),
  });
}

/**
 * Updates Pokedex data in batch.
 */
export async function updatePokedexData(pokedexArray: Pokemon[]) {
  if (!pokedexArray || pokedexArray.length === 0) {
    return;
  }
  const validPokemon = pokedexArray.filter((pokemon) => pokemon.id > 0);
  await commitBatchInChunks(validPokemon, 400, (batch, pokemon) => {
    const docId = getPokemonDocId(pokemon.id);
    const docRef = doc(db, POKEDEX_COLLECTION, docId);
    const { _isFullData: _, ...cleanPokemon } = structuredClone(pokemon);
    batch.set(docRef, cleanPokemon, { merge: true });
  });
}

/**
 * Completely replaces the 'pokedex' collection with a new dataset (e.g. from dump)
 * and regenerates '_summary'. Deletes any stale documents not present in the new dataset.
 */
export async function replaceAllPokedex(
  pokedexArray: Pokemon[],
  onProgress?: (completed: number, total: number) => void
): Promise<number> {
  if (!pokedexArray || pokedexArray.length === 0) {
    return 0;
  }

  const newDocIds = new Set(pokedexArray.map((p) => getPokemonDocId(p.id)));
  const existingSnapshot = await getDocs(collection(db, POKEDEX_COLLECTION));
  const staleDocIds = existingSnapshot.docs
    .map((d) => d.id)
    .filter((id) => !id.startsWith("_") && !newDocIds.has(id));

  const totalSteps = staleDocIds.length + pokedexArray.length + 1;
  let completed = 0;

  if (staleDocIds.length > 0) {
    await commitBatchInChunks(staleDocIds, 400, (batch, staleId) => {
      batch.delete(doc(db, POKEDEX_COLLECTION, staleId));
    });
    completed += staleDocIds.length;
    onProgress?.(completed, totalSteps);
  }

  // Use smaller chunks (100) because full Pokemon docs (especially Magikarp) can be ~100KB
  const chunkSize = 100;
  for (let i = 0; i < pokedexArray.length; i += chunkSize) {
    const chunk = pokedexArray.slice(i, i + chunkSize);
    await commitBatchInChunks(chunk, chunkSize, (batch, pokemon) => {
      const docId = getPokemonDocId(pokemon.id);
      const docRef = doc(db, POKEDEX_COLLECTION, docId);
      const { _isFullData: _, ...cleanPokemon } = structuredClone(pokemon);
      batch.set(docRef, cleanPokemon);
    });
    completed += chunk.length;
    onProgress?.(completed, totalSteps);
  }

  await updatePokedexSummary(pokedexArray);
  completed += 1;
  onProgress?.(completed, totalSteps);

  return pokedexArray.length;
}

/**
 * Saves a single Pokedex entry.
 */
export async function savePokedexEntry(pokemon: Pokemon) {
  if (!pokemon.name) throw new Error("Pokemon name is required");
  if (!pokemon.id || pokemon.id <= 0) {
    throw new Error("Valid numeric Pokemon ID is required");
  }
  const validated = PokemonSchema.parse(pokemon);
  const docId = getPokemonDocId(validated.id);
  const docRef = doc(db, POKEDEX_COLLECTION, docId);
  const { _isFullData: _, ...cleanPokemon } = structuredClone(validated);
  await setDoc(docRef, cleanPokemon);
}

/**
 * Updates a single Pokedex entry.
 */
export async function updatePokedexEntry(
  id: string | number,
  updates: Partial<Pokemon>
) {
  const validatedUpdates = PokemonSchema.partial().parse(updates);
  const docId = getPokemonDocId(id);
  const docRef = doc(db, POKEDEX_COLLECTION, docId);
  await updateDoc(docRef, validatedUpdates as DocumentData);
}

/**
 * Deletes a Pokedex entry.
 */
export async function deletePokedexEntry(id: string | number) {
  const docId = getPokemonDocId(id);
  const docRef = doc(db, POKEDEX_COLLECTION, docId);
  await deleteDoc(docRef);
}
