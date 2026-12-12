import { type Pokemon, PokemonSchema } from "@/types/pokemon";

const BASE = import.meta.env.BASE_URL || "/";

export async function getPokedexSummary(): Promise<Pokemon[]> {
  const response = await fetch(`${BASE}data/pokedex-summary.json`);
  if (!response.ok) {
    throw new Error(`Failed to load pokedex summary: ${response.status}`);
  }
  const rawList = (await response.json()) as unknown[];
  const pokedex: Pokemon[] = [];
  rawList.forEach((p, index) => {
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

export async function getPokemonById(
  id: string | number
): Promise<Pokemon | null> {
  const response = await fetch(`${BASE}data/pokemon/${id}.json`);
  if (!response.ok) {
    if (response.status === 404) return null;
    throw new Error(`Failed to load pokemon ${id}: ${response.status}`);
  }
  const raw = (await response.json()) as unknown;
  const result = PokemonSchema.safeParse(raw);
  if (result.success) {
    return result.data;
  }
  console.warn(
    `[Zod Validation] Invalid Pokemon data for ID: ${id}`,
    result.error
  );
  return null;
}
