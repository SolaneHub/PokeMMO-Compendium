import type { Move } from "@/types/pokemon";

export const createEmptyMove = (nextId: number): Move => ({
  id: nextId,
  name: "",
  type: "Normal",
  category: "Physical",
  power: 0,
  accuracy: 100,
  pp: 10,
  priority: 0,
  targetType: 0,
  trueDamage: false,
});

export const getNextMoveId = (moves: Move[]): number =>
  moves.length > 0 ? Math.max(...moves.map((m) => m.id)) + 1 : 1;

export const parseIntOrZero = (value: string): number =>
  Number.parseInt(value, 10) || 0;

export const isMoveFormValid = (formData: Move): boolean =>
  Boolean(formData.name) && formData.id > 0;
