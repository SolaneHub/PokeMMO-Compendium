import { type Move, MoveSchema } from "@/types/pokemon";

const BASE = import.meta.env.BASE_URL || "/";

export async function getMoves(): Promise<Move[]> {
  const response = await fetch(`${BASE}data/moves.json`);
  if (!response.ok) {
    throw new Error(`Failed to load moves: ${response.status}`);
  }
  const rawList = (await response.json()) as unknown[];
  const moves: Move[] = [];
  rawList.forEach((m, index) => {
    const result = MoveSchema.safeParse(m);
    if (result.success) {
      moves.push(result.data);
    } else {
      console.warn(
        `[Zod Validation] Invalid Move at index: ${index}`,
        result.error
      );
    }
  });
  return moves.sort((a, b) => a.name.localeCompare(b.name));
}
