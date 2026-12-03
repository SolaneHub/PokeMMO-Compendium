import type { PokemonType } from "@/types/pokemon";

export const togglePokemonType = (
  currentTypes: PokemonType[],
  type: PokemonType
): PokemonType[] => {
  if (currentTypes.includes(type)) {
    return currentTypes.filter((t) => t !== type);
  }
  if (currentTypes.length < 2) {
    return [...currentTypes, type];
  }
  return [currentTypes[1] ?? type, type];
};

export const parseCommaSeparatedList = (value: string): string[] =>
  value
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

export const parseIntOrZero = (value: string): number =>
  Number.parseInt(value, 10) || 0;
