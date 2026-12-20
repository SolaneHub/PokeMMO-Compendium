import type { Evolution, Move, Pokemon, PokemonYields } from "@/types/pokemon";

function formatHeight(decimeters: number | null | undefined): string {
  if (decimeters === null || decimeters === undefined || decimeters <= 0) {
    return "-";
  }
  return `${(decimeters / 10).toFixed(1)} m`;
}

function formatWeight(hectograms: number | null | undefined): string {
  if (hectograms === null || hectograms === undefined || hectograms <= 0) {
    return "-";
  }
  return `${(hectograms / 10).toFixed(1)} kg`;
}

interface GenderRatioDisplay {
  isGenderless: boolean;
  male: number;
  female: number;
}

/**
 * Converts PokéMMO's raw gender_ratio (0..255) into male/female percentages.
 * 255 = Genderless, 0 = 100% Male, 254 = 100% Female,
 * 31 = 87.5% M / 12.5% F, 63 = 75% M / 25% F,
 * 127 = 50% M / 50% F, 191 = 25% M / 75% F.
 */
function formatGenderRatio(
  rawRatio: number | null | undefined
): GenderRatioDisplay {
  if (rawRatio === null || rawRatio === undefined || rawRatio === 255) {
    return { isGenderless: true, male: 0, female: 0 };
  }
  if (rawRatio <= 0) {
    return { isGenderless: false, male: 100, female: 0 };
  }
  if (rawRatio >= 254) {
    return { isGenderless: false, male: 0, female: 100 };
  }

  const exactMap: Record<number, { male: number; female: number }> = {
    31: { male: 87.5, female: 12.5 },
    63: { male: 75, female: 25 },
    127: { male: 50, female: 50 },
    191: { male: 25, female: 75 },
  };

  if (exactMap[rawRatio]) {
    return { isGenderless: false, ...exactMap[rawRatio] };
  }

  const female = Math.round((rawRatio / 254) * 1000) / 10;
  const male = Math.round((100 - female) * 10) / 10;
  return { isGenderless: false, male, female };
}

function formatEvYield(yields: PokemonYields | null | undefined): string {
  if (!yields) {
    return "None";
  }
  const parts: string[] = [];
  if (yields.evHp > 0) {
    parts.push(`${yields.evHp} HP`);
  }
  if (yields.evAtk > 0) {
    parts.push(`${yields.evAtk} Atk`);
  }
  if (yields.evDef > 0) {
    parts.push(`${yields.evDef} Def`);
  }
  if (yields.evSpa > 0) {
    parts.push(`${yields.evSpa} SpA`);
  }
  if (yields.evSpd > 0) {
    parts.push(`${yields.evSpd} SpD`);
  }
  if (yields.evSpe > 0) {
    parts.push(`${yields.evSpe} Spe`);
  }
  return parts.length > 0 ? parts.join(", ") : "None";
}

function formatEvolutionMethod(
  evo: Evolution,
  movesById?: Map<number, Move>,
  pokemonById?: Map<number, Pokemon>
): string {
  switch (evo.type) {
    case "LEVEL":
      return `Lv. ${evo.val}`;
    case "LEVEL_MALE":
      return `Lv. ${evo.val} (♂)`;
    case "LEVEL_FEMALE":
      return `Lv. ${evo.val} (♀)`;
    case "ITEM":
      return evo.itemName || `Item #${evo.val}`;
    case "ITEM_MALE":
      return `${evo.itemName || "Item"} (♂)`;
    case "ITEM_FEMALE":
      return `${evo.itemName || "Item"} (♀)`;
    case "TRADE":
      return "Trade";
    case "TRADE_WITH_ITEM":
      return `Trade + ${evo.itemName || "Item"}`;
    case "TRADE_FOR_OPPOSITE":
      return "Trade (Karrablast / Shelmet)";
    case "HAPPINESS":
      return "Happiness";
    case "HAPPINESS_DAY":
      return "Happiness (Day)";
    case "HAPPINESS_NIGHT":
      return "Happiness (Night)";
    case "LEVEL_ITEM_DAY":
      return `${evo.itemName || "Item"} (Day)`;
    case "LEVEL_ITEM_NIGHT":
      return `${evo.itemName || "Item"} (Night)`;
    case "LEVEL_LOCATION_1":
      return "Level (Magnetic Field)";
    case "LEVEL_LOCATION_2":
      return "Level (Moss Rock)";
    case "LEVEL_LOCATION_3":
      return "Level (Ice Rock)";
    case "LEVEL_WITH_SKILL": {
      const moveName = movesById?.get(evo.val)?.name;
      return moveName ? `Knows ${moveName}` : `Knows Move #${evo.val}`;
    }
    case "LEVEL_WITH_MONSTER": {
      const partnerName = pokemonById?.get(evo.val)?.name;
      return partnerName ? `With ${partnerName}` : `With #${evo.val}`;
    }
    case "ATK_GREATER_THAN_DEF":
      return `Lv. ${evo.val} (Atk > Def)`;
    case "ATK_LESS_THAN_DEF":
      return `Lv. ${evo.val} (Atk < Def)`;
    case "ATK_EQUAL_TO_DEF":
      return `Lv. ${evo.val} (Atk = Def)`;
    case "PERSONALITY_HIGH":
    case "PERSONALITY_LOW":
      return `Lv. ${evo.val} (Random)`;
    case "ALLOW_MONSTER_CREATION":
      return `Lv. ${evo.val}`;
    case "CREATE_EXTRA_MONSTER":
      return `Lv. ${evo.val} (Empty Slot)`;
    case "MAX_BEAUTY":
      return "Max Beauty / Prism Scale";
    default:
      return evo.val > 0 ? `${evo.type} (${evo.val})` : evo.type || "Special";
  }
}

interface EvolutionStageNode {
  pokemon: Pokemon;
  method?: string;
}

function buildPokemonIndex(allPokemon: Pokemon[]) {
  const byId = new Map<number, Pokemon>();
  const parentOf = new Map<number, Pokemon>();

  for (const p of allPokemon) {
    byId.set(p.id, p);
  }
  for (const p of allPokemon) {
    for (const evo of p.evolutions || []) {
      if (!parentOf.has(evo.id)) {
        parentOf.set(evo.id, p);
      }
    }
  }
  return { byId, parentOf };
}

function findEvolutionRoot(
  startNode: Pokemon,
  parentOf: Map<number, Pokemon>
): Pokemon {
  let root = startNode;
  const visitedAncestors = new Set<number>([root.id]);
  while (parentOf.has(root.id)) {
    const parent = parentOf.get(root.id);
    if (!parent || visitedAncestors.has(parent.id)) {
      break;
    }
    visitedAncestors.add(parent.id);
    root = parent;
  }
  return root;
}

function expandEvolutionLevel(
  currentLevel: Pokemon[],
  visited: Set<number>,
  byId: Map<number, Pokemon>,
  movesById?: Map<number, Move>
): { nextStage: EvolutionStageNode[]; nextPokemon: Pokemon[] } {
  const nextStage: EvolutionStageNode[] = [];
  const nextPokemon: Pokemon[] = [];

  for (const node of currentLevel) {
    for (const evo of node.evolutions || []) {
      const target = visited.has(evo.id) ? undefined : byId.get(evo.id);
      if (target) {
        visited.add(evo.id);
        nextStage.push({
          pokemon: target,
          method: formatEvolutionMethod(evo, movesById, byId),
        });
        nextPokemon.push(target);
      }
    }
  }
  return { nextStage, nextPokemon };
}

/**
 * Builds the full evolution family stages (e.g., [[Pichu], [Pikachu], [Raichu]]
 * or [[Eevee], [Vaporeon, Jolteon, Flareon, ...]]) starting from the root ancestor
 * of the given Pokemon.
 */
function buildEvolutionStages(
  pokemon: Pokemon,
  allPokemon: Pokemon[],
  movesById?: Map<number, Move>
): EvolutionStageNode[][] {
  if (!allPokemon || allPokemon.length === 0) {
    return [];
  }

  const { byId, parentOf } = buildPokemonIndex(allPokemon);
  const startNode = byId.get(pokemon.dexId) ?? byId.get(pokemon.id) ?? pokemon;
  const root = findEvolutionRoot(startNode, parentOf);

  if (!root.evolutions || root.evolutions.length === 0) {
    return [];
  }

  const stages: EvolutionStageNode[][] = [[{ pokemon: root, method: "Base" }]];
  const visited = new Set<number>([root.id]);

  let currentLevel: Pokemon[] = [root];
  while (currentLevel.length > 0) {
    const { nextStage, nextPokemon } = expandEvolutionLevel(
      currentLevel,
      visited,
      byId,
      movesById
    );
    if (nextStage.length > 0) {
      stages.push(nextStage);
    }
    currentLevel = nextPokemon;
  }

  return stages;
}

export type { EvolutionStageNode, GenderRatioDisplay };
export {
  buildEvolutionStages,
  formatEvolutionMethod,
  formatEvYield,
  formatGenderRatio,
  formatHeight,
  formatWeight,
};
