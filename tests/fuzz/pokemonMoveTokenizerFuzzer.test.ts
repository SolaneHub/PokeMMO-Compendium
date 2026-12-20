import fc from "fast-check";
import { describe, expect, it } from "vitest";

import type { PokemonType } from "@/types/pokemon";
import { typeBackgrounds } from "@/utils/pokemonColors";
import {
  type MovesByNameMap,
  tokenizeColoredText,
} from "@/utils/pokemonMoveTokenizer";

const KNOWN_TYPES = (Object.keys(typeBackgrounds) as PokemonType[]).filter(
  (t) => t !== ""
);

const TOKEN_CHARS = [
  ..."abcdefghijklmnopqrstuvwxyz",
  ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  ..."0123456789",
  "♀",
  "♂",
];

const NON_TOKEN_CHARS = [
  " ",
  ",",
  ".",
  "!",
  "?",
  ":",
  ";",
  "(",
  ")",
  "[",
  "]",
  "-",
  "/",
  "\n",
  "\t",
  "'",
  '"',
];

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

function isTokenCharAt(text: string, idx: number): boolean {
  if (idx < 0 || idx >= text.length) {
    return false;
  }
  return isTokenChar(text.charCodeAt(idx));
}

function randomCaseVariant(
  name: string,
  upperFlags: readonly boolean[]
): string {
  let result = "";
  for (let i = 0; i < name.length; i += 1) {
    const ch = name[i] ?? "";
    const makeUpper = upperFlags[i % Math.max(upperFlags.length, 1)] ?? false;
    result += makeUpper ? ch.toUpperCase() : ch.toLowerCase();
  }
  return result;
}

const pokemonBaseNameArb = fc
  .array(
    fc.constantFrom(
      ..."abcdefghijklmnopqrstuvwxyz0123456789",
      "♀",
      "♂",
      " ",
      "-",
      "'"
    ),
    { minLength: 1, maxLength: 10 }
  )
  .map((chars) => chars.join(""))
  .filter(
    (name) =>
      name !== "__proto__" &&
      isTokenCharAt(name, 0) &&
      isTokenCharAt(name, name.length - 1)
  );

const identifierTokenArb = fc
  .array(fc.constantFrom(...TOKEN_CHARS), { minLength: 1, maxLength: 8 })
  .map((chars) => chars.join(""))
  .filter((name) => name !== "__proto__");

const separatorArb = fc
  .array(fc.constantFrom(...NON_TOKEN_CHARS), { minLength: 1, maxLength: 3 })
  .map((chars) => chars.join(""));

const moveTypeArb = fc.constantFrom<PokemonType>(...KNOWN_TYPES);

const dictEntryArb = fc.record({
  pokemonNames: fc.uniqueArray(identifierTokenArb, {
    selector: (s) => s.toLowerCase(),
    maxLength: 8,
  }),
  moveEntries: fc.uniqueArray(
    fc.record({
      name: identifierTokenArb,
      type: moveTypeArb,
    }),
    {
      selector: (m) => m.name.toLowerCase(),
      maxLength: 8,
    }
  ),
});

function buildDictionaries(
  pokemonNames: string[],
  moveEntries: { name: string; type: PokemonType }[]
): { pokemonColorMap: Record<string, string>; movesByName: MovesByNameMap } {
  const pokemonColorMap: Record<string, string> = {};
  for (let i = 0; i < pokemonNames.length; i += 1) {
    const name = pokemonNames[i];
    if (name) {
      pokemonColorMap[name] = `pokemon-gradient-${i}`;
    }
  }
  const movesByName: MovesByNameMap = new Map();
  for (const move of moveEntries) {
    movesByName.set(move.name.toLowerCase(), {
      name: move.name,
      type: move.type,
    });
  }
  return { pokemonColorMap, movesByName };
}

function assertValidTokenBoundaries(
  text: string,
  tokens: NonNullable<ReturnType<typeof tokenizeColoredText>>
): void {
  let hasColoredToken = false;
  let offset = 0;

  for (const token of tokens) {
    expect(token.text.length).toBeGreaterThan(0);
    if (token.gradient !== undefined) {
      hasColoredToken = true;
      // Token boundary invariant: no match inside alphanumeric or ♀/♂ identifiers
      expect(isTokenCharAt(text, offset - 1)).toBe(false);
      expect(isTokenCharAt(text, offset + token.text.length)).toBe(false);
    }
    offset += token.text.length;
  }

  // Must never return tokens without at least one matched segment
  expect(hasColoredToken).toBe(true);
}

describe("Pokemon Move Tokenizer Fuzzer", () => {
  it("preserves lossless reconstruction and valid token boundaries on arbitrary dictionaries and punctuated text", () => {
    fc.assert(
      fc.property(
        dictEntryArb,
        fc.array(
          fc.oneof(
            identifierTokenArb,
            separatorArb,
            fc.constantFrom("♀", "♂", "Nidoran♀", "Nidoran♂")
          ),
          { minLength: 0, maxLength: 20 }
        ),
        fc.boolean(),
        ({ pokemonNames, moveEntries }, textParts, injectMatches) => {
          const { pokemonColorMap, movesByName } = buildDictionaries(
            pokemonNames,
            moveEntries
          );

          const firstMatch = injectMatches
            ? (pokemonNames[0] ?? moveEntries[0]?.name ?? "")
            : "";
          const baseText = textParts.join("");
          const text = firstMatch ? `${baseText} ${firstMatch}!` : baseText;

          const tokens = tokenizeColoredText(
            text,
            pokemonColorMap,
            movesByName
          );

          if (tokens === null) {
            expect(tokens).toBeNull();
            return;
          }

          expect(tokens.length).toBeGreaterThan(0);
          expect(tokens.map((t) => t.text).join("")).toBe(text);
          assertValidTokenBoundaries(text, tokens);
        }
      ),
      { numRuns: 300 }
    );
  });

  it("returns null on fast-path when text is empty, dictionary is empty, or no entry matches", () => {
    fc.assert(
      fc.property(
        fc.string({ maxLength: 40 }),
        fc.array(separatorArb, { minLength: 0, maxLength: 8 }),
        dictEntryArb,
        (arbitraryText, onlyPunctuation, { pokemonNames, moveEntries }) => {
          const { pokemonColorMap, movesByName } = buildDictionaries(
            pokemonNames,
            moveEntries
          );

          // Empty text -> always null
          expect(
            tokenizeColoredText("", pokemonColorMap, movesByName)
          ).toBeNull();

          // Empty dictionary -> always null
          expect(tokenizeColoredText(arbitraryText, {}, new Map())).toBeNull();

          // Punctuation-only text cannot match alphanumeric/♀/♂ dictionary names
          const punctText = onlyPunctuation.join("");
          expect(
            tokenizeColoredText(punctText, pokemonColorMap, movesByName)
          ).toBeNull();

          // Length > max generated token length (8) guarantees no match with dictionary entries
          const nonMatchingText = `zzNoMatchSentinel999${onlyPunctuation.join("")}zzAnotherMiss888`;
          expect(
            tokenizeColoredText(nonMatchingText, pokemonColorMap, movesByName)
          ).toBeNull();
        }
      ),
      { numRuns: 200 }
    );
  });

  it("enforces longest-match precedence across shared prefixes (including ♀/♂ suffixes)", () => {
    fc.assert(
      fc.property(
        fc.record({
          base: identifierTokenArb,
          ext1: fc.constantFrom("♀", "♂", "zard", "bolt", "2", "X", "EX"),
          ext2: fc.constantFrom("♀", "♂", "Mega", "Pro", "Max", "99"),
          before: separatorArb,
          after: separatorArb,
          upperFlags: fc.array(fc.boolean(), { minLength: 1, maxLength: 12 }),
        }),
        ({ base, ext1, ext2, before, after, upperFlags }) => {
          const shortName = base;
          const midName = `${base}${ext1}`;
          const longName = `${base}${ext1}${ext2}`;

          const pokemonColorMap: Record<string, string> = {
            [shortName]: "grad-short",
            [midName]: "grad-mid",
            [longName]: "grad-long",
          };

          const casedLong = randomCaseVariant(longName, upperFlags);
          const text = `${before}${casedLong}${after}`;
          const tokens = tokenizeColoredText(text, pokemonColorMap);

          expect(tokens).not.toBeNull();
          if (!tokens) {
            return;
          }

          expect(tokens.map((t) => t.text).join("")).toBe(text);
          const colored = tokens.filter((t) => t.gradient !== undefined);
          expect(colored).toHaveLength(1);
          expect(colored[0]).toEqual({
            text: casedLong,
            gradient: "grad-long",
          });

          const casedMid = randomCaseVariant(midName, upperFlags);
          const midText = `${before}${casedMid}${after}`;
          const midTokens = tokenizeColoredText(midText, pokemonColorMap);
          expect(midTokens).not.toBeNull();
          if (!midTokens) {
            return;
          }
          expect(midTokens.map((t) => t.text).join("")).toBe(midText);
          const midColored = midTokens.filter((t) => t.gradient !== undefined);
          expect(midColored).toHaveLength(1);
          expect(midColored[0]).toEqual({
            text: casedMid,
            gradient: "grad-mid",
          });
        }
      ),
      { numRuns: 200 }
    );
  });

  it("prioritizes move gradients over Pokémon gradients on case-insensitive name collisions", () => {
    fc.assert(
      fc.property(
        fc.record({
          baseName: pokemonBaseNameArb,
          moveType: moveTypeArb,
          moveCaseFlags: fc.array(fc.boolean(), {
            minLength: 1,
            maxLength: 12,
          }),
          textCaseFlags: fc.array(fc.boolean(), {
            minLength: 1,
            maxLength: 12,
          }),
          before: separatorArb,
          after: separatorArb,
        }),
        ({
          baseName,
          moveType,
          moveCaseFlags,
          textCaseFlags,
          before,
          after,
        }) => {
          const pokemonKey = baseName;
          const moveName = randomCaseVariant(baseName, moveCaseFlags);
          const textName = randomCaseVariant(baseName, textCaseFlags);

          const pokemonColorMap: Record<string, string> = {
            [pokemonKey]: "pokemon-sentinel-gradient",
          };
          const movesByName: MovesByNameMap = new Map([
            [moveName.toLowerCase(), { name: moveName, type: moveType }],
          ]);

          const text = `${before}${textName}${after}`;
          const tokens = tokenizeColoredText(
            text,
            pokemonColorMap,
            movesByName
          );

          expect(tokens).not.toBeNull();
          if (!tokens) {
            return;
          }

          expect(tokens.map((t) => t.text).join("")).toBe(text);
          const colored = tokens.filter((t) => t.gradient !== undefined);
          expect(colored).toHaveLength(1);
          expect(colored[0]?.text).toBe(textName);
          expect(colored[0]?.gradient).toBe(typeBackgrounds[moveType]);
          expect(colored[0]?.gradient).not.toBe("pokemon-sentinel-gradient");
        }
      ),
      { numRuns: 200 }
    );
  });

  it("never produces partial matches inside alphanumeric or ♀/♂ identifiers", () => {
    const boundaryCharArb = fc.constantFrom(...TOKEN_CHARS);

    fc.assert(
      fc.property(
        fc.record({
          name: identifierTokenArb,
          prefixChar: boundaryCharArb,
          suffixChar: boundaryCharArb,
          mode: fc.constantFrom("prefix", "suffix", "both"),
          moveType: moveTypeArb,
        }),
        ({ name, prefixChar, suffixChar, mode, moveType }) => {
          const pokemonColorMap: Record<string, string> = {
            [name]: "pokemon-grad",
          };
          const movesByName: MovesByNameMap = new Map([
            [name.toLowerCase(), { name, type: moveType }],
          ]);

          let wrapped = `${prefixChar}${name}${suffixChar}`;
          if (mode === "prefix") {
            wrapped = `${prefixChar}${name}`;
          } else if (mode === "suffix") {
            wrapped = `${name}${suffixChar}`;
          }

          const tokens = tokenizeColoredText(
            wrapped,
            pokemonColorMap,
            movesByName
          );
          expect(tokens).toBeNull();
        }
      ),
      { numRuns: 300 }
    );
  });
});
