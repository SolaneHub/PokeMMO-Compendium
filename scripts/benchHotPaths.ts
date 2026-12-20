import fs from "node:fs";
import path from "node:path";
import { performance } from "node:perf_hooks";
import {
  generateBreedingTree,
  toggleTreeNode,
} from "@/pages/breeding/utils/breedingTree";
import { calculateCatchRate } from "@/pages/catch-calculator/utils/catchRateCalculation";
import type { Pokemon } from "@/types/pokemon";
import type { StrategyStep } from "@/types/strategy";
import type { Team, TeamSummary } from "@/types/teams";
import { extractPokedexData } from "@/utils/pokedexDataExtraction";
import {
  filterPokedexByQuery,
  getPokedexMainList,
} from "@/utils/pokemonHelpers";
import {
  initializePokemonColorMap,
  type MovesByNameMap,
  tokenizeColoredText,
} from "@/utils/pokemonMoveTokenizer";
import {
  computeTeamCoverage,
  getMemberStrategyRelativePath,
} from "@/utils/teamDataPaths";

interface MoveEntry {
  name: string;
  type: string;
}

interface ShardedMemberData {
  enemyPool?: string[];
  strategies?: Record<string, StrategyStep[]>;
}

interface HydratedTeamData {
  id: string;
  enemyPools: NonNullable<Team["enemyPools"]>;
  strategies: NonNullable<Team["strategies"]>;
}

interface BenchResult {
  name: string;
  measuredMs: number;
  budgetMs: number;
  unit: string;
  details: string;
  passed: boolean;
}

const DATA_DIR = path.resolve(process.cwd(), "public/data");

// Conservative thresholds designed to avoid CI flakiness while catching real
// algorithmic regressions (e.g. O(n^2) loops or broken WeakMap caching).
const BUDGETS_MS = {
  tokenizerMapBuild: 50,
  tokenizerColdPass: 250,
  tokenizerWarmPass: 150,
  pokedexMainListAvg: 10,
  pokedexExtractAvg: 15,
  pokedexSearchFilterAvg: 5,
  teamCoverageAvg: 10,
  breedingTreeAndToggles: 250,
  catchRateBatch: 150,
} as const;

const TOKENIZE_SAMPLE_SIZE = 500;
const TOKENIZER_MEASURED_RUNS = 5;
const MAIN_LIST_ITERATIONS = 200;
const EXTRACT_POKEDEX_ITERATIONS = 100;
const SEARCH_ITERATIONS = 50;
const TEAM_COVERAGE_ITERATIONS = 200;
const BREEDING_ITERATIONS = 50;

const SEARCH_QUERIES = [
  "char",
  "rotom",
  "pikachu",
  "dragon",
  "salamence",
  "25",
];

const BREEDING_STATS = ["HP", "Atk", "Def", "SpA", "SpD", "Spe"];

const CATCH_RATE_SCENARIOS = [
  {
    targetHpPercentage: 100,
    statusCondition: "None",
    ballType: "Poké Ball",
    dreamBallTurns: 0,
    targetLevel: 50,
    turnsPassed: 1,
    repeatBallCaptures: 0,
    isNightOrCave: false,
  },
  {
    targetHpPercentage: 1,
    statusCondition: "Sleep",
    ballType: "Ultra Ball",
    dreamBallTurns: 0,
    targetLevel: 50,
    turnsPassed: 5,
    repeatBallCaptures: 0,
    isNightOrCave: false,
  },
  {
    targetHpPercentage: 25,
    statusCondition: "Paralysis",
    ballType: "Dusk Ball",
    dreamBallTurns: 0,
    targetLevel: 40,
    turnsPassed: 3,
    repeatBallCaptures: 0,
    isNightOrCave: true,
  },
  {
    targetHpPercentage: 50,
    statusCondition: "Sleep",
    ballType: "Dream Ball",
    dreamBallTurns: 3,
    targetLevel: 30,
    turnsPassed: 3,
    repeatBallCaptures: 0,
    isNightOrCave: false,
  },
  {
    targetHpPercentage: 100,
    statusCondition: "None",
    ballType: "Quick Ball",
    dreamBallTurns: 0,
    targetLevel: 50,
    turnsPassed: 1,
    repeatBallCaptures: 0,
    isNightOrCave: false,
  },
  {
    targetHpPercentage: 10,
    statusCondition: "Freeze",
    ballType: "Timer Ball",
    dreamBallTurns: 0,
    targetLevel: 70,
    turnsPassed: 12,
    repeatBallCaptures: 0,
    isNightOrCave: false,
  },
  {
    targetHpPercentage: 30,
    statusCondition: "Burn",
    ballType: "Repeat Ball",
    dreamBallTurns: 0,
    targetLevel: 35,
    turnsPassed: 4,
    repeatBallCaptures: 10,
    isNightOrCave: false,
  },
  {
    targetHpPercentage: 40,
    statusCondition: "Poison",
    ballType: "Nest Ball",
    dreamBallTurns: 0,
    targetLevel: 15,
    turnsPassed: 2,
    repeatBallCaptures: 0,
    isNightOrCave: false,
  },
  {
    targetHpPercentage: 20,
    statusCondition: "None",
    ballType: "Fast Ball",
    dreamBallTurns: 0,
    targetLevel: 50,
    turnsPassed: 1,
    repeatBallCaptures: 0,
    isNightOrCave: false,
  },
  {
    targetHpPercentage: 100,
    statusCondition: "None",
    ballType: "Master Ball",
    dreamBallTurns: 0,
    targetLevel: 70,
    turnsPassed: 1,
    repeatBallCaptures: 0,
    isNightOrCave: false,
  },
] as const;

function readJsonFile<T>(filename: string): T {
  const fullPath = path.join(DATA_DIR, filename);
  if (!fs.existsSync(fullPath)) {
    throw new Error(`Required dataset not found: ${fullPath}`);
  }
  return JSON.parse(fs.readFileSync(fullPath, "utf8")) as T;
}

function computeMedian(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) {
    return sorted[mid] ?? 0;
  }
  const low = sorted[mid - 1] ?? 0;
  const high = sorted[mid] ?? 0;
  return (low + high) / 2;
}

function extractStrategyTexts(
  teams: HydratedTeamData[],
  limit: number
): string[] {
  const collected: string[] = [];
  const ignoredKeys = new Set(["id", "type"]);

  const collectString = (value: string, parentKey: string): void => {
    const trimmed = value.trim();
    if (trimmed.length > 0 && !ignoredKeys.has(parentKey)) {
      collected.push(trimmed);
    }
  };

  const walkEntries = (node: object): void => {
    for (const [key, value] of Object.entries(node)) {
      walk(value, key);
    }
  };

  const walk = (node: unknown, parentKey: string): void => {
    if (typeof node === "string") {
      collectString(node, parentKey);
    } else if (Array.isArray(node)) {
      for (const item of node) {
        walk(item, parentKey);
      }
    } else if (node && typeof node === "object") {
      walkEntries(node);
    }
  };

  for (const team of teams) {
    walk(team.strategies, "strategies");
  }

  if (collected.length === 0) {
    throw new Error("No strategy texts found in public/data/teams/");
  }

  const samples: string[] = [];
  for (let i = 0; i < limit; i += 1) {
    const entry = collected[i % collected.length];
    if (entry !== undefined) {
      samples.push(entry);
    }
  }
  return samples;
}

interface BenchTokenizerParams {
  pokedex: Pokemon[];
  moves: MoveEntry[];
  strategyTexts: string[];
  results: BenchResult[];
  failures: string[];
}

function buildMovesByNameMap(moves: MoveEntry[]): MovesByNameMap {
  const movesByName: MovesByNameMap = new Map();
  for (const move of moves) {
    if (move.name) {
      movesByName.set(move.name.toLowerCase(), {
        name: move.name,
        type: move.type,
      });
    }
  }
  return movesByName;
}

function runTokenizerPass(
  strategyTexts: string[],
  pokemonColorMap: Record<string, string>,
  movesByName: MovesByNameMap
): { durationMs: number; matched: number } {
  let matched = 0;
  const tStart = performance.now();
  for (const text of strategyTexts) {
    const tokens = tokenizeColoredText(text, pokemonColorMap, movesByName);
    if (tokens !== null) {
      matched += 1;
    }
  }
  return {
    durationMs: performance.now() - tStart,
    matched,
  };
}

function benchTokenizer({
  pokedex,
  moves,
  strategyTexts,
  results,
  failures,
}: BenchTokenizerParams): void {
  const tMapStart = performance.now();
  const pokemonColorMap = initializePokemonColorMap(pokedex);
  const movesByName = buildMovesByNameMap(moves);
  const mapBuildMs = performance.now() - tMapStart;

  if (Object.keys(pokemonColorMap).length === 0) {
    failures.push("pokemonColorMap is empty");
  }
  if (movesByName.size === 0) {
    failures.push("movesByName map is empty");
  }

  results.push({
    name: "Tokenizer: build colorMap + movesMap",
    measuredMs: mapBuildMs,
    budgetMs: BUDGETS_MS.tokenizerMapBuild,
    unit: "total",
    details: `${Object.keys(pokemonColorMap).length} pokemon, ${movesByName.size} moves`,
    passed: mapBuildMs <= BUDGETS_MS.tokenizerMapBuild,
  });
  if (mapBuildMs > BUDGETS_MS.tokenizerMapBuild) {
    failures.push(
      `Tokenizer map build (${mapBuildMs.toFixed(2)} ms) exceeded budget (${BUDGETS_MS.tokenizerMapBuild} ms)`
    );
  }

  // Controlled warmup: one cold pass on a distinct map + one warm pass on the shared map
  runTokenizerPass(strategyTexts, { ...pokemonColorMap }, movesByName);
  runTokenizerPass(strategyTexts, pokemonColorMap, movesByName);

  // Multi-run measurement: distinct maps for cold passes vs shared map for warm passes
  const coldDurationsMs: number[] = [];
  const warmDurationsMs: number[] = [];
  let coldMatched = 0;
  let warmMatched = 0;

  for (let i = 0; i < TOKENIZER_MEASURED_RUNS; i += 1) {
    const freshColorMap = { ...pokemonColorMap };
    const coldRun = runTokenizerPass(strategyTexts, freshColorMap, movesByName);
    coldDurationsMs.push(coldRun.durationMs);
    coldMatched = coldRun.matched;

    const warmRun = runTokenizerPass(
      strategyTexts,
      pokemonColorMap,
      movesByName
    );
    warmDurationsMs.push(warmRun.durationMs);
    warmMatched = warmRun.matched;
  }

  const coldPassMs = computeMedian(coldDurationsMs);
  const warmPassMs = computeMedian(warmDurationsMs);

  if (coldMatched === 0) {
    failures.push(
      "Tokenizer cold pass produced 0 matched strategy texts (expected real matches)"
    );
  }
  if (warmMatched !== coldMatched) {
    failures.push(
      `Tokenizer match count mismatch between cold (${coldMatched}) and warm (${warmMatched}) passes`
    );
  }

  const cacheSpeedupOk = warmPassMs < coldPassMs;
  if (!cacheSpeedupOk) {
    failures.push(
      `Tokenizer WeakMap cache regression: warm median (${warmPassMs.toFixed(2)} ms) was not faster than cold median (${coldPassMs.toFixed(2)} ms)`
    );
  }

  results.push({
    name: `Tokenizer: cold pass (Trie + ${strategyTexts.length} texts)`,
    measuredMs: coldPassMs,
    budgetMs: BUDGETS_MS.tokenizerColdPass,
    unit: `median/${TOKENIZER_MEASURED_RUNS}`,
    details: `${coldMatched}/${strategyTexts.length} matched`,
    passed: coldPassMs <= BUDGETS_MS.tokenizerColdPass,
  });
  if (coldPassMs > BUDGETS_MS.tokenizerColdPass) {
    failures.push(
      `Tokenizer cold pass median (${coldPassMs.toFixed(2)} ms) exceeded budget (${BUDGETS_MS.tokenizerColdPass} ms)`
    );
  }

  results.push({
    name: `Tokenizer: warm pass (WeakMap + ${strategyTexts.length} texts)`,
    measuredMs: warmPassMs,
    budgetMs: BUDGETS_MS.tokenizerWarmPass,
    unit: `median/${TOKENIZER_MEASURED_RUNS}`,
    details: `speedup ${(coldPassMs / Math.max(warmPassMs, 0.001)).toFixed(2)}x`,
    passed: warmPassMs <= BUDGETS_MS.tokenizerWarmPass && cacheSpeedupOk,
  });
  if (warmPassMs > BUDGETS_MS.tokenizerWarmPass) {
    failures.push(
      `Tokenizer warm pass median (${warmPassMs.toFixed(2)} ms) exceeded budget (${BUDGETS_MS.tokenizerWarmPass} ms)`
    );
  }
}

function benchPokedex(
  pokedex: Pokemon[],
  results: BenchResult[],
  failures: string[]
): void {
  let mainList: Pokemon[] = [];
  const tMainStart = performance.now();
  for (let i = 0; i < MAIN_LIST_ITERATIONS; i += 1) {
    mainList = getPokedexMainList(pokedex);
  }
  const mainListTotalMs = performance.now() - tMainStart;
  const mainListAvgMs = mainListTotalMs / MAIN_LIST_ITERATIONS;

  if (mainList.length === 0 || mainList.length > pokedex.length) {
    failures.push(
      `getPokedexMainList returned invalid length: ${mainList.length} (source: ${pokedex.length})`
    );
  }

  results.push({
    name: "Pokedex: getPokedexMainList",
    measuredMs: mainListAvgMs,
    budgetMs: BUDGETS_MS.pokedexMainListAvg,
    unit: "avg/call",
    details: `${mainList.length} families (${MAIN_LIST_ITERATIONS} runs)`,
    passed: mainListAvgMs <= BUDGETS_MS.pokedexMainListAvg,
  });
  if (mainListAvgMs > BUDGETS_MS.pokedexMainListAvg) {
    failures.push(
      `getPokedexMainList avg (${mainListAvgMs.toFixed(3)} ms) exceeded budget (${BUDGETS_MS.pokedexMainListAvg} ms)`
    );
  }

  let extractedSummary = extractPokedexData(pokedex);
  const tExtractStart = performance.now();
  for (let i = 0; i < EXTRACT_POKEDEX_ITERATIONS; i += 1) {
    extractedSummary = extractPokedexData(pokedex);
  }
  const extractTotalMs = performance.now() - tExtractStart;
  const extractAvgMs = extractTotalMs / EXTRACT_POKEDEX_ITERATIONS;

  if (
    extractedSummary.pokemonNames.length === 0 ||
    extractedSummary.abilityNames.length === 0 ||
    extractedSummary.itemNames.length === 0
  ) {
    failures.push(
      `extractPokedexData returned empty fields (${extractedSummary.pokemonNames.length} pokemon, ${extractedSummary.abilityNames.length} abilities, ${extractedSummary.itemNames.length} items)`
    );
  }

  results.push({
    name: "Pokedex: extractPokedexData",
    measuredMs: extractAvgMs,
    budgetMs: BUDGETS_MS.pokedexExtractAvg,
    unit: "avg/call",
    details: `${extractedSummary.pokemonNames.length} names, ${extractedSummary.abilityNames.length} abilities, ${extractedSummary.itemNames.length} items (${EXTRACT_POKEDEX_ITERATIONS} runs)`,
    passed: extractAvgMs <= BUDGETS_MS.pokedexExtractAvg,
  });
  if (extractAvgMs > BUDGETS_MS.pokedexExtractAvg) {
    failures.push(
      `extractPokedexData avg (${extractAvgMs.toFixed(3)} ms) exceeded budget (${BUDGETS_MS.pokedexExtractAvg} ms)`
    );
  }

  let totalMatches = 0;
  const totalFilterCalls = SEARCH_ITERATIONS * SEARCH_QUERIES.length;
  const tSearchStart = performance.now();
  for (let i = 0; i < SEARCH_ITERATIONS; i += 1) {
    for (const query of SEARCH_QUERIES) {
      totalMatches += filterPokedexByQuery(mainList, query).length;
    }
  }
  const searchTotalMs = performance.now() - tSearchStart;
  const searchAvgMs = searchTotalMs / totalFilterCalls;

  if (totalMatches === 0) {
    failures.push("Pokedex search filters returned 0 total matches");
  }

  results.push({
    name: "Pokedex: search filter",
    measuredMs: searchAvgMs,
    budgetMs: BUDGETS_MS.pokedexSearchFilterAvg,
    unit: "avg/filter",
    details: `${totalFilterCalls} filters, ${totalMatches} total hits`,
    passed: searchAvgMs <= BUDGETS_MS.pokedexSearchFilterAvg,
  });
  if (searchAvgMs > BUDGETS_MS.pokedexSearchFilterAvg) {
    failures.push(
      `Pokedex search filter avg (${searchAvgMs.toFixed(3)} ms) exceeded budget (${BUDGETS_MS.pokedexSearchFilterAvg} ms)`
    );
  }
}

function benchBreedingAndCatchRate(
  pokedex: Pokemon[],
  results: BenchResult[],
  failures: string[]
): void {
  let finalRowCount = 0;
  let lastActiveCount = 0;
  const tBreedStart = performance.now();
  for (let i = 0; i < BREEDING_ITERATIONS; i += 1) {
    const tree = generateBreedingTree(6, BREEDING_STATS, true);
    finalRowCount = tree.length;
    let activeIds = new Set<string>();
    const totalRows = tree.length;

    // Activate root (top-level 6IV + Nature node) and cascade to ancestors
    activeIds = toggleTreeNode(activeIds, totalRows - 1, 0, totalRows);
    lastActiveCount = activeIds.size;

    // Toggle an intermediate node off and back on to exercise both recursive branches
    const midRow = Math.floor(totalRows / 2);
    activeIds = toggleTreeNode(activeIds, midRow, 0, totalRows);
    activeIds = toggleTreeNode(activeIds, midRow, 0, totalRows);
    activeIds = toggleTreeNode(activeIds, totalRows - 1, 0, totalRows);
  }
  const breedingMs = performance.now() - tBreedStart;

  if (finalRowCount !== 7) {
    failures.push(
      `generateBreedingTree(6, ..., true) expected 7 rows, got ${finalRowCount}`
    );
  }
  if (lastActiveCount === 0) {
    failures.push(
      "toggleTreeNode failed to activate nodes in 6IV+Nature breeding tree"
    );
  }

  results.push({
    name: "Breeding: 6IV+Nature tree + toggles",
    measuredMs: breedingMs,
    budgetMs: BUDGETS_MS.breedingTreeAndToggles,
    unit: "total",
    details: `${BREEDING_ITERATIONS}x (${finalRowCount} rows, ${lastActiveCount} nodes active)`,
    passed: breedingMs <= BUDGETS_MS.breedingTreeAndToggles,
  });
  if (breedingMs > BUDGETS_MS.breedingTreeAndToggles) {
    failures.push(
      `Breeding tree benchmark (${breedingMs.toFixed(2)} ms) exceeded budget (${BUDGETS_MS.breedingTreeAndToggles} ms)`
    );
  }

  let invalidResults = 0;
  let totalCalculations = 0;
  const tCatchStart = performance.now();
  for (const pokemon of pokedex) {
    for (const scenario of CATCH_RATE_SCENARIOS) {
      const rate = calculateCatchRate({
        selectedPokemon: pokemon,
        ...scenario,
      });
      totalCalculations += 1;
      if (
        !Number.isFinite(rate) ||
        Number.isNaN(rate) ||
        rate < 0 ||
        rate > 100
      ) {
        invalidResults += 1;
      }
    }
  }
  const catchRateMs = performance.now() - tCatchStart;

  if (totalCalculations === 0) {
    failures.push("calculateCatchRate batch performed 0 calculations");
  }
  if (invalidResults > 0) {
    failures.push(
      `calculateCatchRate returned ${invalidResults} invalid/NaN/out-of-range values`
    );
  }

  results.push({
    name: "CatchRate: full pokedex batch",
    measuredMs: catchRateMs,
    budgetMs: BUDGETS_MS.catchRateBatch,
    unit: "total",
    details: `${totalCalculations} calcs (${pokedex.length} pokemon x ${CATCH_RATE_SCENARIOS.length} scenarios)`,
    passed: catchRateMs <= BUDGETS_MS.catchRateBatch && invalidResults === 0,
  });
  if (catchRateMs > BUDGETS_MS.catchRateBatch) {
    failures.push(
      `calculateCatchRate batch (${catchRateMs.toFixed(2)} ms) exceeded budget (${BUDGETS_MS.catchRateBatch} ms)`
    );
  }
}

function benchTeamCoverage(
  teams: HydratedTeamData[],
  results: BenchResult[],
  failures: string[]
): void {
  if (teams.length === 0) {
    failures.push("No teams found in public/data/teams/index.json");
    return;
  }

  let coveredRegions = 0;
  let coveredMembers = 0;
  const tStart = performance.now();
  for (let i = 0; i < TEAM_COVERAGE_ITERATIONS; i += 1) {
    coveredRegions = 0;
    coveredMembers = 0;
    for (const team of teams) {
      const coverage = computeTeamCoverage(team.enemyPools, team.strategies);
      const regions = Object.keys(coverage);
      coveredRegions += regions.length;
      for (const region of regions) {
        coveredMembers += coverage[region]?.length ?? 0;
      }
    }
  }
  const totalMs = performance.now() - tStart;
  const avgPerPassMs = totalMs / TEAM_COVERAGE_ITERATIONS;

  if (coveredRegions === 0 || coveredMembers === 0) {
    failures.push(
      `computeTeamCoverage produced empty coverage (${coveredRegions} regions, ${coveredMembers} members)`
    );
  }

  results.push({
    name: "Teams: computeTeamCoverage",
    measuredMs: avgPerPassMs,
    budgetMs: BUDGETS_MS.teamCoverageAvg,
    unit: "avg/pass",
    details: `${teams.length} teams, ${coveredRegions} regions, ${coveredMembers} members (${TEAM_COVERAGE_ITERATIONS} runs)`,
    passed:
      avgPerPassMs <= BUDGETS_MS.teamCoverageAvg &&
      coveredRegions > 0 &&
      coveredMembers > 0,
  });
  if (avgPerPassMs > BUDGETS_MS.teamCoverageAvg) {
    failures.push(
      `computeTeamCoverage avg (${avgPerPassMs.toFixed(3)} ms) exceeded budget (${BUDGETS_MS.teamCoverageAvg} ms)`
    );
  }
}

function loadRegionTeamData(
  teamId: string,
  region: string,
  members: string[]
): {
  regionPools: Record<string, string[]>;
  regionStrategies: Record<string, Record<string, StrategyStep[]>>;
} {
  const regionPools: Record<string, string[]> = {};
  const regionStrategies: Record<string, Record<string, StrategyStep[]>> = {};

  for (const member of members) {
    const relativePath = getMemberStrategyRelativePath(teamId, region, member);
    const fullPath = path.join(DATA_DIR, relativePath);
    if (fs.existsSync(fullPath)) {
      const sharded = JSON.parse(
        fs.readFileSync(fullPath, "utf8")
      ) as ShardedMemberData;
      if (sharded.enemyPool) {
        regionPools[member] = sharded.enemyPool;
      }
      if (sharded.strategies) {
        regionStrategies[member] = sharded.strategies;
      }
    }
  }

  return { regionPools, regionStrategies };
}

function hydrateTeamSummary(summary: TeamSummary): HydratedTeamData {
  const enemyPools: NonNullable<Team["enemyPools"]> = {};
  const strategies: NonNullable<Team["strategies"]> = {};

  for (const [region, members] of Object.entries(summary.coverage ?? {})) {
    const { regionPools, regionStrategies } = loadRegionTeamData(
      summary.id,
      region,
      members
    );
    if (Object.keys(regionPools).length > 0) {
      enemyPools[region] = regionPools;
    }
    if (Object.keys(regionStrategies).length > 0) {
      strategies[region] = regionStrategies;
    }
  }

  return {
    id: summary.id,
    enemyPools,
    strategies,
  };
}

function loadHydratedTeams(): HydratedTeamData[] {
  const summaries = readJsonFile<TeamSummary[]>("teams/index.json");
  return summaries.map(hydrateTeamSummary);
}

function main(): void {
  const pokedex = readJsonFile<Pokemon[]>("pokedex-summary.json");
  const moves = readJsonFile<MoveEntry[]>("moves.json");
  const hydratedTeams = loadHydratedTeams();
  const strategyTexts = extractStrategyTexts(
    hydratedTeams,
    TOKENIZE_SAMPLE_SIZE
  );

  const results: BenchResult[] = [];
  const failures: string[] = [];

  benchTokenizer({ pokedex, moves, strategyTexts, results, failures });
  benchPokedex(pokedex, results, failures);
  benchTeamCoverage(hydratedTeams, results, failures);
  benchBreedingAndCatchRate(pokedex, results, failures);

  console.log("Hot path benchmark results:");
  console.table(
    results.map((r) => ({
      benchmark: r.name,
      measured: `${r.measuredMs.toFixed(3)} ms (${r.unit})`,
      budget: `${r.budgetMs.toFixed(2)} ms`,
      status: r.passed ? "PASS" : "FAIL",
      details: r.details,
    }))
  );

  if (failures.length > 0) {
    for (const failure of failures) {
      console.error(`ERROR: ${failure}`);
    }
    process.exit(1);
  }

  console.log("Hot path benchmarks passed.");
}

main();
