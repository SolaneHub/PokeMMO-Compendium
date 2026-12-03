import React from "react";

import type { Pokemon } from "@/types/pokemon";
import {
  generateDualTypeGradient,
  typeBackgrounds,
} from "@/utils/pokemonColors";

type MoveLookupEntry = { name: string; type: string };
type MovesByNameMap = Map<string, MoveLookupEntry>;

// Cache for compiled pattern and color lookup map based on (pokemonColorMap, movesByName)
interface CachedColorData {
  pattern: RegExp;
  colorLookupMap: Map<string, string>;
}

const EMPTY_MOVES_MAP: MovesByNameMap = new Map();

const colorDataCache = new WeakMap<
  Record<string, string>,
  WeakMap<MovesByNameMap, CachedColorData | null>
>();

function getColorData(
  pokemonColorMap: Record<string, string>,
  movesByName?: MovesByNameMap
): CachedColorData | null {
  const isObject = pokemonColorMap && typeof pokemonColorMap === "object";
  const effectiveMovesMap = movesByName ?? EMPTY_MOVES_MAP;

  if (isObject) {
    const innerCache = colorDataCache.get(pokemonColorMap);
    if (innerCache?.has(effectiveMovesMap)) {
      return innerCache.get(effectiveMovesMap) ?? null;
    }
  }

  const pokemonNames = Object.keys(pokemonColorMap || {});
  const moveNames: string[] = [];
  for (const move of effectiveMovesMap.values()) {
    if (move?.name) {
      moveNames.push(move.name);
    }
  }

  if (pokemonNames.length === 0 && moveNames.length === 0) {
    if (isObject) {
      let innerCache = colorDataCache.get(pokemonColorMap);
      if (!innerCache) {
        innerCache = new WeakMap();
        colorDataCache.set(pokemonColorMap, innerCache);
      }
      innerCache.set(effectiveMovesMap, null);
    }
    return null;
  }

  const allNames = [...moveNames, ...pokemonNames];
  // Sort all names by length descending to match longest tokens first
  allNames.sort((a, b) => b.length - a.length);

  const escapedNames = allNames
    .map((name) => name.replaceAll(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`))
    .join("|");

  const pattern = new RegExp(
    `(?<![a-zA-Z0-9♀♂])(${escapedNames})(?![a-zA-Z0-9♀♂])`,
    "gi"
  );

  // Create unified O(1) lookup map (lowercase name -> gradient)
  // Moves take priority, followed by Pokémon
  const colorLookupMap = new Map<string, string>();
  for (const [name, gradient] of Object.entries(pokemonColorMap || {})) {
    colorLookupMap.set(name.toLowerCase(), gradient);
  }
  for (const move of effectiveMovesMap.values()) {
    if (!move?.name) continue;
    const moveType = move.type;
    const gradient =
      moveType && moveType in typeBackgrounds
        ? (typeBackgrounds as Record<string, string>)[moveType] ||
          typeBackgrounds[""]
        : typeBackgrounds[""];
    colorLookupMap.set(move.name.toLowerCase(), gradient);
  }

  const result: CachedColorData = { pattern, colorLookupMap };

  if (isObject) {
    let innerCache = colorDataCache.get(pokemonColorMap);
    if (!innerCache) {
      innerCache = new WeakMap();
      colorDataCache.set(pokemonColorMap, innerCache);
    }
    innerCache.set(effectiveMovesMap, result);
  }

  return result;
}

export function initializePokemonColorMap(pokedexData: Pokemon[]) {
  const newPokemonColorMap: Record<string, string> = {};
  if (!pokedexData || pokedexData.length === 0) {
    return newPokemonColorMap;
  }
  pokedexData.forEach((pokemon) => {
    const types = pokemon.types || [];
    if (types.length >= 2) {
      const type1 = types[0];
      const type2 = types[1];
      if (type1 && type2) {
        newPokemonColorMap[pokemon.name] = generateDualTypeGradient(
          type1,
          type2
        );
      }
    } else if (types.length === 1) {
      const type = types[0];
      if (type) {
        newPokemonColorMap[pokemon.name] =
          (typeBackgrounds as Record<string, string>)[type] || "#999999";
      }
    } else {
      newPokemonColorMap[pokemon.name] = "#999999";
    }
  });
  return newPokemonColorMap;
}

export const getPokemonGradient = (
  pokemonName: string,
  pokemonColorMap: Record<string, string>
): string => {
  return pokemonColorMap[pokemonName] || typeBackgrounds[""];
};

/**
 * Renders text with moves and pokemon names colored using React nodes instead of dangerouslySetInnerHTML.
 */
export const renderColoredText = (
  text: string,
  pokemonColorMap: Record<string, string>,
  movesByName?: Map<string, { name: string; type: string }>
): React.ReactNode => {
  if (!text) return text;

  const colorData = getColorData(pokemonColorMap, movesByName);
  if (!colorData) return text;

  const { pattern, colorLookupMap } = colorData;

  const parts = text.split(pattern);
  if (parts.length <= 1) return text;

  const partCounts = new Map<string, number>();

  return (
    <>
      {parts.map((part, i) => {
        const occurrence = (partCounts.get(part) ?? 0) + 1;
        partCounts.set(part, occurrence);
        const key = `${part}-${occurrence}`;

        // If it's a match (even indices are non-matches, odd indices are matches because of the capturing group in split)
        // Actually, split with capturing group returns [non-match, match, non-match, match, ...]
        if (i % 2 === 1) {
          const gradient = colorLookupMap.get(part.toLowerCase());

          if (gradient) {
            const isGradient = gradient.startsWith("linear-gradient");
            const style: React.CSSProperties = isGradient
              ? {
                  backgroundImage: gradient,
                  backgroundClip: "text",
                  WebkitBackgroundClip: "text",
                  color: "transparent",
                  fontWeight: "bold",
                }
              : {
                  color: gradient,
                  fontWeight: "bold",
                };

            return (
              <span key={key} style={style}>
                {part}
              </span>
            );
          }
        }
        return <React.Fragment key={key}>{part}</React.Fragment>;
      })}
    </>
  );
};
