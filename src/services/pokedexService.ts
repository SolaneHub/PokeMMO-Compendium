import type { Pokemon } from "@/types/pokemon";

const BASE = import.meta.env.BASE_URL || "/";

export async function getPokedexSummary(): Promise<Pokemon[]> {
  const response = await fetch(`${BASE}data/pokedex-summary.json`);
  if (!response.ok) {
    throw new Error(`Failed to load pokedex summary: ${response.status}`);
  }
  const rawList: unknown = await response.json();
  if (!Array.isArray(rawList)) {
    console.warn("[pokedexService] Expected array for pokedex summary payload");
    return [];
  }
  return rawList as Pokemon[];
}

export async function getPokemonById(
  id: string | number
): Promise<Pokemon | null> {
  const response = await fetch(`${BASE}data/pokemon/${id}.json`);
  if (!response.ok) {
    if (response.status === 404) {
      return null;
    }
    throw new Error(`Failed to load pokemon ${id}: ${response.status}`);
  }
  const raw: unknown = await response.json();
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) {
    console.warn(`[pokedexService] Invalid Pokemon payload for ID: ${id}`);
    return null;
  }
  return raw as Pokemon;
}
