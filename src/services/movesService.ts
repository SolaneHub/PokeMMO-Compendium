import type { Move } from "@/types/pokemon";

const BASE = import.meta.env.BASE_URL || "/";

export async function getMoves(): Promise<Move[]> {
  const response = await fetch(`${BASE}data/moves.json`);
  if (!response.ok) {
    throw new Error(`Failed to load moves: ${response.status}`);
  }
  const rawList: unknown = await response.json();
  if (!Array.isArray(rawList)) {
    console.warn("[movesService] Expected array for moves payload");
    return [];
  }
  return [...(rawList as Move[])].sort((a, b) => a.name.localeCompare(b.name));
}
