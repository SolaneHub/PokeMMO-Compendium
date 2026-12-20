import { standardPokemonList } from "@/constants/standardPokemonList";

const WORD_SPLIT_REGEX = /[\s_]+/u;
const CAMEL_CASE_BOUNDARY_REGEX = /(?<lower>[a-z])(?<upper>[A-Z])/gu;
const ALPHANUMERIC_REGEX = /[a-zA-Z0-9]/u;

const variantIds: Record<string, number> = {
  "Castform (Sunny)": 10_013,
  "Castform (Rainy)": 10_014,
  "Castform (Snowy)": 10_015,
  "Deoxys (Attack)": 10_001,
  "Deoxys (Defense)": 10_002,
  "Deoxys (Speed)": 10_003,
  "Wormadam (Plant)": 413,
  "Wormadam (Sandy)": 10_004,
  "Wormadam (Trash)": 10_005,
  "Heat Rotom": 10_008,
  "Wash Rotom": 10_009,
  "Frost Rotom": 10_010,
  "Fan Rotom": 10_011,
  "Mow Rotom": 10_012,
  "Giratina (Origin)": 10_007,
  "Shaymin (Sky)": 10_006,
  "Basculin (Blue-Striped)": 10_016,
  "Darmanitan (Zen)": 555,
  "Tornadus (Therian)": 10_019,
  "Thundurus (Therian)": 10_020,
  "Landorus (Therian)": 10_021,
  "Kyurem (Black)": 10_022,
  "Kyurem (White)": 10_023,
  "Keldeo (Resolute)": 10_024,
  "Meloetta (Pirouette)": 10_018,
};

const STANDARD_POKEMON_MAP = new Map<string, number>(
  standardPokemonList.map((name, index) => [name, index + 1])
);

const getSpriteBaseUrl = (): string => {
  const base = import.meta.env?.BASE_URL || "/";
  return `${base.endsWith("/") ? base : `${base}/`}sprites/pokemon`;
};

const getSpriteUrlById = (id: number): string =>
  `${getSpriteBaseUrl()}/${id}.svg`;

const getSpriteUrlByName = (name: string): string | null => {
  if (variantIds[name]) {
    return getSpriteUrlById(variantIds[name]);
  }
  let cleanName = name.split(" (")[0] || "";
  if (name === "Nidoran♀") {
    cleanName = "Nidoran♀";
  }
  if (name === "Nidoran♂") {
    cleanName = "Nidoran♂";
  }
  if (name === "Basculin (Red-Striped)") {
    cleanName = "Basculin";
  }

  if (cleanName) {
    const dexNum = STANDARD_POKEMON_MAP.get(cleanName);
    if (dexNum !== undefined) {
      return getSpriteUrlById(dexNum);
    }
  }
  return null;
};

const formatItemNameForUrl = (itemName: string): string => {
  if (!itemName) {
    return "";
  }

  // Remove anything in parentheses (like probabilities) explicitly to avoid ReDoS Security Hotspot
  let formatted = "";
  let depth = 0;
  for (const char of itemName) {
    if (char === "(") {
      depth += 1;
    } else if (char === ")") {
      if (depth > 0) {
        depth -= 1;
      }
    } else if (depth === 0) {
      formatted += char;
    }
  }
  formatted = formatted.trim();

  const overrides: Record<string, string> = {
    "Poké Ball": "Poké_Ball",
    "Poke Ball": "Poké_Ball",
    TinyMushroom: "Tiny_Mushroom",
    NeverMeltIce: "Never-Melt_Ice",
    TwistedSpoon: "Twisted_Spoon",
    BrightPowder: "Bright_Powder",
    DeepSeaScale: "Deep_Sea_Scale",
    DeepSeaTooth: "Deep_Sea_Tooth",
    Thunderstone: "Thunder_Stone",
    "Choice Scarf": "Choice_Scarf",
    "Choice Specs": "Choice_Specs",
    "Choice Band": "Choice_Band",
  };

  // Case-insensitive override check
  const lowerFormatted = formatted.toLowerCase();
  const overrideKey = Object.keys(overrides).find(
    (k) => k.toLowerCase() === lowerFormatted
  );

  if (overrideKey) {
    return overrides[overrideKey] || "";
  }

  // Standard formatting: Title Case words and join with underscores
  return formatted
    .split(WORD_SPLIT_REGEX)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join("_")
    .replaceAll(".", "")
    .replaceAll(CAMEL_CASE_BOUNDARY_REGEX, "$<lower>_$<upper>");
};

const getItemSpriteBaseUrl = (): string => {
  const base = import.meta.env?.BASE_URL || "/";
  return `${base.endsWith("/") ? base : `${base}/`}sprites/items`;
};

const getItemSpriteUrl = (itemName: string): string | null => {
  if (!itemName.trim()) {
    return null;
  }
  const formatted = formatItemNameForUrl(itemName);
  if (!(formatted && ALPHANUMERIC_REGEX.test(formatted))) {
    return null;
  }
  return `${getItemSpriteBaseUrl()}/${formatted}.png`;
};

export {
  formatItemNameForUrl,
  getItemSpriteUrl,
  getSpriteUrlById,
  getSpriteUrlByName,
  variantIds,
};
