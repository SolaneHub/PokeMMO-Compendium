import React from "react";

import type { Pokemon } from "@/types/pokemon";
import {
  generateDualTypeGradient,
  typeBackgrounds,
} from "@/utils/pokemonColors";

type MoveLookupEntry = { name: string; type: string };
type MovesByNameMap = Map<string, MoveLookupEntry>;

// Case-insensitive Trie node keyed by lowercased UTF-16 charCode
interface TrieNode {
  children: Map<number, TrieNode>;
  gradient?: string;
}

const EMPTY_MOVES_MAP: MovesByNameMap = new Map();

// Cache for compiled Trie per (pokemonColorMap, movesByName)
const trieCache = new WeakMap<
  Record<string, string>,
  WeakMap<MovesByNameMap, TrieNode | null>
>();

const FEMALE_SIGN_CODE = 0x2640; // ♀
const MALE_SIGN_CODE = 0x2642; // ♂

function isTokenChar(code: number): boolean {
  return (
    (code >= 65 && code <= 90) || // A-Z
    (code >= 97 && code <= 122) || // a-z
    (code >= 48 && code <= 57) || // 0-9
    code === FEMALE_SIGN_CODE ||
    code === MALE_SIGN_CODE
  );
}

function toLowerCharCode(code: number): number {
  if (code >= 65 && code <= 90) return code + 32;
  if (code < 128) return code;
  return String.fromCharCode(code).toLowerCase().charCodeAt(0);
}

function createTrieNode(): TrieNode {
  return { children: new Map() };
}

function insertIntoTrie(root: TrieNode, name: string, gradient: string): void {
  let node = root;
  for (let i = 0; i < name.length; i++) {
    const code = toLowerCharCode(name.charCodeAt(i));
    let child = node.children.get(code);
    if (!child) {
      child = createTrieNode();
      node.children.set(code, child);
    }
    node = child;
  }
  node.gradient = gradient;
}

function getColorTrie(
  pokemonColorMap: Record<string, string>,
  movesByName?: MovesByNameMap
): TrieNode | null {
  const isObject = Boolean(
    pokemonColorMap && typeof pokemonColorMap === "object"
  );
  const effectiveMovesMap = movesByName ?? EMPTY_MOVES_MAP;

  if (isObject) {
    const innerCache = trieCache.get(pokemonColorMap);
    if (innerCache?.has(effectiveMovesMap)) {
      return innerCache.get(effectiveMovesMap) ?? null;
    }
  }

  const root = createTrieNode();
  let hasEntries = false;

  // Insert Pokémon first so moves take priority on name collisions
  for (const [name, gradient] of Object.entries(pokemonColorMap || {})) {
    if (!name || !gradient) continue;
    insertIntoTrie(root, name, gradient);
    hasEntries = true;
  }

  for (const move of effectiveMovesMap.values()) {
    if (!move?.name) continue;
    const moveType = move.type;
    const gradient =
      moveType && moveType in typeBackgrounds
        ? (typeBackgrounds as Record<string, string>)[moveType] ||
          typeBackgrounds[""]
        : typeBackgrounds[""];
    insertIntoTrie(root, move.name, gradient);
    hasEntries = true;
  }

  const result = hasEntries ? root : null;

  if (isObject) {
    let innerCache = trieCache.get(pokemonColorMap);
    if (!innerCache) {
      innerCache = new WeakMap();
      trieCache.set(pokemonColorMap, innerCache);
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

  const root = getColorTrie(pokemonColorMap, movesByName);
  if (!root) return text;

  const len = text.length;
  const tokens: Array<{ text: string; gradient?: string }> = [];
  let i = 0;
  let lastPlainStart = 0;

  while (i < len) {
    if (i === 0 || !isTokenChar(text.charCodeAt(i - 1))) {
      let node: TrieNode = root;
      let bestEnd = -1;
      let bestGradient: string | undefined;

      for (let j = i; j < len; j++) {
        const child = node.children.get(toLowerCharCode(text.charCodeAt(j)));
        if (!child) break;
        node = child;

        if (node.gradient !== undefined) {
          const nextIdx = j + 1;
          if (nextIdx === len || !isTokenChar(text.charCodeAt(nextIdx))) {
            bestEnd = nextIdx;
            bestGradient = node.gradient;
          }
        }
      }

      if (bestEnd !== -1 && bestGradient !== undefined) {
        if (i > lastPlainStart) {
          tokens.push({ text: text.slice(lastPlainStart, i) });
        }
        tokens.push({ text: text.slice(i, bestEnd), gradient: bestGradient });
        i = bestEnd;
        lastPlainStart = bestEnd;
        continue;
      }
    }
    i++;
  }

  if (tokens.length === 0) return text;

  if (lastPlainStart < len) {
    tokens.push({ text: text.slice(lastPlainStart) });
  }

  const partCounts = new Map<string, number>();

  return (
    <>
      {tokens.map((token) => {
        const occurrence = (partCounts.get(token.text) ?? 0) + 1;
        partCounts.set(token.text, occurrence);
        const key = `${token.text}-${occurrence}`;

        if (token.gradient) {
          const isGradient = token.gradient.startsWith("linear-gradient");
          const style: React.CSSProperties = isGradient
            ? {
                backgroundImage: token.gradient,
                backgroundClip: "text",
                WebkitBackgroundClip: "text",
                color: "transparent",
                fontWeight: "bold",
              }
            : {
                color: token.gradient,
                fontWeight: "bold",
              };

          return (
            <span key={key} style={style}>
              {token.text}
            </span>
          );
        }

        return <React.Fragment key={key}>{token.text}</React.Fragment>;
      })}
    </>
  );
};
