import type { Pokemon } from "@/types/pokemon";
import {
  generateDualTypeGradient,
  typeBackgrounds,
} from "@/utils/pokemonColors";

interface MoveLookupEntry {
  name: string;
  type: string;
}
type MovesByNameMap = Map<string, MoveLookupEntry>;

interface ColoredTextToken {
  text: string;
  gradient?: string;
}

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

const FEMALE_SIGN_CODE = 0x26_40; // ♀
const MALE_SIGN_CODE = 0x26_42; // ♂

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
  if (code >= 65 && code <= 90) {
    return code + 32;
  }
  if (code < 128) {
    return code;
  }
  return String.fromCharCode(code).toLowerCase().charCodeAt(0);
}

function createTrieNode(): TrieNode {
  return { children: new Map() };
}

function insertIntoTrie(root: TrieNode, name: string, gradient: string): void {
  let node = root;
  for (let i = 0; i < name.length; i += 1) {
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

function populateColorTrie(
  root: TrieNode,
  pokemonColorMap: Record<string, string>,
  effectiveMovesMap: MovesByNameMap
): boolean {
  let hasEntries = false;

  // Insert Pokémon first so moves take priority on name collisions
  for (const [name, gradient] of Object.entries(pokemonColorMap || {})) {
    if (name && gradient) {
      insertIntoTrie(root, name, gradient);
      hasEntries = true;
    }
  }

  for (const move of effectiveMovesMap.values()) {
    if (move.name) {
      const moveType = move.type;
      const gradient =
        moveType && moveType in typeBackgrounds
          ? (typeBackgrounds as Record<string, string>)[moveType] ||
            typeBackgrounds[""]
          : typeBackgrounds[""];
      insertIntoTrie(root, move.name, gradient);
      hasEntries = true;
    }
  }

  return hasEntries;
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
  const hasEntries = populateColorTrie(
    root,
    pokemonColorMap,
    effectiveMovesMap
  );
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

function resolvePokemonColor(types: string[]): string | undefined {
  if (types.length >= 2) {
    const [type1, type2] = types;
    return type1 && type2 ? generateDualTypeGradient(type1, type2) : undefined;
  }
  if (types.length === 1) {
    const [type] = types;
    return type
      ? (typeBackgrounds as Record<string, string>)[type] || "#999999"
      : undefined;
  }
  return "#999999";
}

function initializePokemonColorMap(pokedexData: Pokemon[]) {
  const newPokemonColorMap: Record<string, string> = {};
  if (!pokedexData || pokedexData.length === 0) {
    return newPokemonColorMap;
  }
  for (const pokemon of pokedexData) {
    const color = resolvePokemonColor(pokemon.types || []);
    if (color !== undefined) {
      newPokemonColorMap[pokemon.name] = color;
    }
  }
  return newPokemonColorMap;
}

const getPokemonGradient = (
  pokemonName: string,
  pokemonColorMap: Record<string, string>
): string => pokemonColorMap[pokemonName] || typeBackgrounds[""];

function findLongestTrieMatch(
  text: string,
  startIndex: number,
  root: TrieNode
): { end: number; gradient: string } | null {
  const len = text.length;
  let node: TrieNode = root;
  let bestEnd = -1;
  let bestGradient: string | undefined;

  for (let j = startIndex; j < len; j += 1) {
    const child = node.children.get(toLowerCharCode(text.charCodeAt(j)));
    if (!child) {
      break;
    }
    node = child;

    if (node.gradient !== undefined) {
      const nextIdx = j + 1;
      if (nextIdx === len || !isTokenChar(text.charCodeAt(nextIdx))) {
        bestEnd = nextIdx;
        bestGradient = node.gradient;
      }
    }
  }

  return bestEnd !== -1 && bestGradient !== undefined
    ? { end: bestEnd, gradient: bestGradient }
    : null;
}

/**
 * Tokenizes text into plain and colored segments matching known moves and Pokémon names.
 * Returns `null` when there are no matches (zero-allocation fast path).
 */
const tokenizeColoredText = (
  text: string,
  pokemonColorMap: Record<string, string>,
  movesByName?: MovesByNameMap
): ColoredTextToken[] | null => {
  if (!text) {
    return null;
  }

  const root = getColorTrie(pokemonColorMap, movesByName);
  if (!root) {
    return null;
  }

  const len = text.length;
  let tokens: ColoredTextToken[] | null = null;
  let i = 0;
  let lastPlainStart = 0;

  while (i < len) {
    const isWordStart = i === 0 || !isTokenChar(text.charCodeAt(i - 1));
    const match = isWordStart ? findLongestTrieMatch(text, i, root) : null;
    if (match) {
      tokens ??= [];
      if (i > lastPlainStart) {
        tokens.push({ text: text.slice(lastPlainStart, i) });
      }
      tokens.push({ text: text.slice(i, match.end), gradient: match.gradient });
      i = match.end;
      lastPlainStart = match.end;
    } else {
      i += 1;
    }
  }

  if (!tokens) {
    return null;
  }

  if (lastPlainStart < len) {
    tokens.push({ text: text.slice(lastPlainStart) });
  }

  return tokens;
};

export type { ColoredTextToken, MoveLookupEntry, MovesByNameMap };
export { getPokemonGradient, initializePokemonColorMap, tokenizeColoredText };
