/**
 * Pokeking -> PokéMMO Compendium clean JSON importer (Magnezone structured format).
 *
 * Usage:
 *   pnpm exec tsx --tsconfig ./tsconfig.app.json scripts/importPokekingTeam.ts \
 *     <export.json> --team <teamId> --region <Region> --member <Trainer> [--dict <dict.json>]
 *
 * Export snippet (run in DevTools console on any opened Pokeking strategy page):
 *   (() => {
 *     const d = document.querySelector('#vue-container').__vue__.$data;
 *     copy(JSON.stringify({ npc: d.npc, enemyPool: d.monsterList.map(m => m.name), kingInfo: d.kingInfo }, null, 2));
 *   })();
 *
 * Note: To match only Pokémon shown on a trainer's home page, use Pokeking's
 * `/api/monsterRouter/listByNpc?npcId=<id>&version=1.0` (`result.children`).
 *
 * Produces lean MemberStrategyFile JSON ({ enemyPool, strategies }) using the Magnezone
 * structured model: atomic actions[], prose tip/warning, and categorized variations
 * (kind: "ai" | "unexpected" | "option").
 *
 * Key Pokeking conventions:
 * - Every X-Item grants +2 stages (鬼2 = X Sp. Atk, 鬼4 = 2nd X Sp. Atk total, 6鬼 = 3x X Sp. Atk).
 * - 追速 means "speedrun / fast line" (NOT the X Speed item); 吃速度 / 速度药 means [ITEM] X Speed.
 * - 蛾子311 / 311 = Volcarona X Sp. Atk (+2 SpA) + Quiver Dance (+1/+1/+1) = +3/+1/+1.
 * - 71 = Focus Sash; 51血 / 73血 = HP thresholds (51 HP / 73 HP).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import type {
  StrategyBranchKind,
  StrategyStep,
  StrategyVariation,
} from "../src/types/strategy";
import {
  type MemberStrategyFile,
  MemberStrategyFileSchema,
  type TeamSummary,
} from "../src/types/teams";
import {
  cleanStrategySteps,
  getMemberStrategyRelativePath,
  isSafeTeamId,
} from "../src/utils/teamDataPaths";

interface PokekingNode {
  label?: string;
  operate?: string;
  attention?: string;
  children?: PokekingNode[];
}

interface PokekingExportPayload {
  enemyPool?: string[];
  monsterList?: { name: string }[];
  kingInfo: PokekingNode;
}

const ACTION_SEP = " | ";

/** Longest-first dictionary mapping Pokeking Chinese shorthand to clean Compendium actions. */
const DEFAULT_SHORTHAND_REPLACEMENTS: readonly [string, string][] = [
  // Multi-character phrases (must match before single-char tokens)
  ["切呆切蛋对位磁怪", "[SWITCH] Slowbro | [SWITCH] Chansey (vs Magnezone)"],
  ["生蛋出鸭子看鸭子分支", "Softboiled"],
  [
    "瞬移呆呆哈欠瞬移狒狒61",
    "Teleport | [SWITCH] Slowbro | Yawn | Teleport | [SWITCH] Darmanitan | Belly Drum",
  ],
  [
    "呆呆哈欠瞬移狒狒61",
    "[SWITCH] Slowbro | Yawn | Teleport | [SWITCH] Darmanitan | Belly Drum",
  ],
  [
    "瞬移呆呆哈欠瞬移蛾子311",
    "Teleport | [SWITCH] Slowbro | Yawn | Teleport | [SWITCH] Volcarona | [ITEM] X Sp. Atk | Quiver Dance",
  ],
  [
    "呆呆哈欠瞬移蛾子311",
    "[SWITCH] Slowbro | Yawn | Teleport | [SWITCH] Volcarona | [ITEM] X Sp. Atk | Quiver Dance",
  ],
  [
    "鬼2点杀出乘龙天蝎22",
    "[SWITCH] Gengar | [ITEM] X Sp. Atk | [ATTACK] KO | On [SWITCH] Lapras: [SWITCH] Gliscor | Swords Dance | Agility",
  ],
  ["点杀出乘龙", "[ATTACK] KO | On [SWITCH] Lapras:"],
  ["追速无风险", "Speedrun line (no risk)"],
  ["追速 无风险", "Speedrun line (no risk)"],
  ["统一追速", "Unified speedrun line"],
  ["最追速", "Fastest line"],
  ["追速 鬼4推完", "Speedrun line: Gengar sweeps after 2x X Sp. Atk total."],
  ["鬼4推完", "Gengar sweeps after 2x X Sp. Atk total."],
  ["鬼2看情况", "[SWITCH] Gengar | [ITEM] X Sp. Atk"],
  ["鬼不拍22 先吃速度", "[SWITCH] Gengar | [ITEM] X Speed | [ITEM] X Sp. Atk"],
  ["鬼不拍22", "[SWITCH] Gengar | [ITEM] X Sp. Atk | [ITEM] X Speed"],
  ["先吃速度", "[ITEM] X Speed"],
  ["吃速度药", "[ITEM] X Speed"],
  ["吃速度", "[ITEM] X Speed"],
  ["速度药", "X Speed"],
  ["鬼22", "[SWITCH] Gengar | [ITEM] X Sp. Atk | [ITEM] X Speed"],
  ["鬼42", "[ITEM] 2x X Sp. Atk | [ITEM] X Speed"],
  ["赖场返拳", "If opponent stays in, use Counter."],
  ["剧毒赖场", "Toxic (stays in)"],
  ["水流尾赖场", "Aqua Tail (stays in)"],
  ["不走", "[STAY]"],
  ["赖场", "[STAY]"],
  ["出乘龙", "[SWITCH] Lapras"],
  ["出鸭子", "[SWITCH] Golduck"],
  ["出格斗", "Fighting-type enters"],
  ["天蝎42", "[SWITCH] Gliscor | 2x Swords Dance | Agility"],
  ["蝎42", "[SWITCH] Gliscor | 2x Swords Dance | Agility"],
  ["天蝎22", "[SWITCH] Gliscor | Swords Dance | Agility"],
  ["蝎22", "[SWITCH] Gliscor | Swords Dance | Agility"],
  ["天蝎6", "[SWITCH] Gliscor | 3x Swords Dance"],
  ["蝎6", "[SWITCH] Gliscor | 3x Swords Dance"],
  ["蛾子311", "[SWITCH] Volcarona | [ITEM] X Sp. Atk | Quiver Dance"],
  ["蛾311", "[SWITCH] Volcarona | [ITEM] X Sp. Atk | Quiver Dance"],
  ["蛾子51血", "Volcarona 51 HP"],
  ["蛾子4", "[SWITCH] Volcarona | [ITEM] X Sp. Atk | 2x Quiver Dance"],
  ["蛾子3", "[SWITCH] Volcarona | 3x Quiver Dance"],
  ["蛾子2", "[SWITCH] Volcarona | 2x Quiver Dance"],
  ["蛾子1", "[SWITCH] Volcarona | Quiver Dance"],
  ["狒狒61", "[SWITCH] Darmanitan | Belly Drum"],
  ["狒61", "[SWITCH] Darmanitan | Belly Drum"],
  ["切天蝎22", "[SWITCH] Gliscor | Swords Dance | Agility"],
  ["切天蝎42", "[SWITCH] Gliscor | 2x Swords Dance | Agility"],
  ["切呆呆看情况", "[SWITCH] Slowbro"],
  ["切蛋对位磁怪", "[SWITCH] Chansey (vs Magnezone)"],
  ["呆哈", "[SWITCH] Slowbro | Yawn"],
  ["哈守哈", "Yawn | Protect | Yawn"],
  ["追速", "Speedrun line"],
  ["求稳", "Safe line"],
  ["最省药", "Lowest item cost"],
  ["省药", "Save items"],
  ["吃全满", "[ITEM] Full Restore"],
  ["吃全复", "[ITEM] Full Heal"],
  ["吃防御", "[ITEM] X Defense"],
  ["吃特防", "[ITEM] X Sp. Def"],
  ["吃特攻", "[ITEM] X Sp. Atk"],
  ["吃活力块", "[ITEM] Revive"],
  ["吃元气根", "[ITEM] Energy Root"],
  ["鬼4", "Gengar | [ITEM] X Sp. Atk"],
  ["鬼2", "Gengar | [ITEM] X Sp. Atk"],
  ["6鬼", "Gengar | [ITEM] 3x X Sp. Atk"],
  ["鬼6", "Gengar | [ITEM] 3x X Sp. Atk"],
  ["311", "[ITEM] X Sp. Atk | Quiver Dance"],
  ["51血", "51 HP"],
  ["52血", "52 HP"],
  ["73血", "73 HP"],
  ["71", "Focus Sash"],
  ["抓鬼", "catches Gengar"],
  ["混混3", "Scrafty (3x setup)"],
  ["待测", "(untested)"],
  ["有风险", "(risky)"],
  ["无风险", "(no risk)"],
  ["看情况", ""],
  ["推完", "sweeps"],
  ["分支", "branch"],
  ["点杀", "[ATTACK] KO"],
  ["生蛋", "Softboiled"],
  ["瞬移", "Teleport"],
  ["哈欠", "Yawn"],
  ["返拳", "Counter"],
  ["反拳", "Counter"],
  ["免拍", "| skip Encore"],
  ["拍", "Encore"],
  ["对位", "vs"],
  ["钉", "Stealth Rock"],
  ["【意外】", "Unexpected: "],
  ["意外", "Unexpected"],

  // Common E4 & Burning Fist Pokémon names (CN -> EN)
  ["椰蛋树", "Exeggutor"],
  ["自爆磁怪", "Magnezone"],
  ["磁怪", "Magnezone"],
  ["哥达鸭", "Golduck"],
  ["鸭子", "Golduck"],
  ["巨翅飞鱼", "Mantine"],
  ["尼多王", "Nidoking"],
  ["尼多后", "Nidoqueen"],
  ["拉普拉斯", "Lapras"],
  ["乘龙", "Lapras"],
  ["波克基斯", "Togekiss"],
  ["飞机", "Togekiss"],
  ["迷唇姐", "Jynx"],
  ["铁掌力士", "Hariyama"],
  ["青铜钟", "Bronzong"],
  ["玛狃拉", "Weavile"],
  ["诅咒娃娃", "Banette"],
  ["快龙", "Dragonite"],
  ["路卡利欧", "Lucario"],
  ["急冻鸟", "Articuno"],
  ["念力土偶", "Claydol"],
  ["呆壳兽", "Slowbro"],
  ["呆呆", "Slowbro"],
  ["雷丘", "Raichu"],
  ["白海狮", "Dewgong"],
  ["霸王花", "Vileplume"],
  ["刺甲贝", "Cloyster"],
  ["吉利蛋", "Chansey"],
  ["耿鬼", "Gengar"],
  ["达摩狒狒", "Darmanitan"],
  ["狒狒", "Darmanitan"],
  ["火神蛾", "Volcarona"],
  ["天蝎王", "Gliscor"],
  ["天蝎", "Gliscor"],
  ["切割洛托姆", "Mow Rotom"],
  ["加热洛托姆", "Heat Rotom"],
  ["清洗洛托姆", "Wash Rotom"],
  ["结冰洛托姆", "Frost Rotom"],
  ["旋转洛托姆", "Fan Rotom"],
  ["电灯怪", "Lanturn"],
  ["地", "Ground"],
  ["超", "Psychic"],
];

const CJK_REGEX = /[\u4e00-\u9fff]/u;
const STANDALONE_CT_REGEX = /(?<![a-zA-Z])ct(?![a-zA-Z])/giu;
const HAS_STANDALONE_CT_REGEX = /(?<![a-zA-Z])ct(?![a-zA-Z])/iu;
const WHITESPACE_REGEX = /\s+/gu;
const SPACE_BEFORE_PUNCT_REGEX = /\s+(?<punct>[,.;:!?)\]])/gu;
const SPACE_AFTER_OPEN_REGEX = /(?<open>[([])\s+/gu;
const EMPTY_PARENS_REGEX = /\(\s*\)/gu;
const LEADING_PIPE_REGEX = /^\s*\|\s*/u;
const TRAILING_PIPE_REGEX = /\s*\|\s*$/u;
const DUPLICATE_SWITCH_REGEX = /(?:\[SWITCH\]\s*)+/gu;
const SWITCH_PREFIX_CHECK_REGEX = /^\[(?:SWITCH|STAY|ATTACK|ITEM|BAIT|LOCK)\]/u;
const POKEMON_ONLY_LABEL_REGEX = /^[A-Z][a-zA-Z0-9 .'-]*$/u;
const PIPE_SPLIT_REGEX = /\s*\|\s*/gu;
const UNEXPECTED_PREFIX_REGEX = /^(?:\[Unexpected\]|Unexpected:)\s*/iu;
const UNEXPECTED_KEYWORD_REGEX = /unexpected|crit|catches gengar/iu;
const OPTION_KEYWORD_REGEX =
  /no risk|risky|speedrun|safe line|lowest item cost|unified/iu;
const INLINE_SWITCH_TAG_REGEX = /\[SWITCH\]\s*/gu;
const INLINE_ITEM_TAG_REGEX = /\[ITEM\]\s*/gu;
const INLINE_ATTACK_TAG_REGEX = /\[ATTACK\]\s*/gu;
const INLINE_STAY_TAG_REGEX = /\[STAY\]\s*/gu;
const DOUBLE_COMMA_REGEX = /,\s*,/gu;
const STANDALONE_ACTION_SPLIT_REGEX =
  /^(?<sep>\s+)(?=(?:\[SWITCH\]|\[ITEM\]|\[ATTACK\]|Teleport\b|Softboiled\b|Slack Off\b|Stealth Rock\b|Belly Drum\b|(?:\d+x\s+)?Swords Dance\b|Agility\b|(?:\d+x\s+)?Quiver Dance\b|Yawn\b|Protect\b))/u;

const FULL_WIDTH_MAP: readonly [string, string][] = [
  ["（", " ("],
  ["）", ") "],
  ["：", ": "],
  ["，", ", "],
  ["。", ". "],
  ["！", "! "],
  ["？", "? "],
  ["；", "; "],
  ["【", "["],
  ["】", "] "],
  ["［", "["],
  ["］", "]"],
  ["＞", ">"],
  ["＜", "<"],
  ["％", "%"],
  ["、", ", "],
  ["((", "("],
  ["))", ")"],
];

function normalizeFullWidthPunctuation(raw: string): string {
  let result = raw;
  for (const [fw, ascii] of FULL_WIDTH_MAP) {
    if (result.includes(fw)) {
      result = result.replaceAll(fw, ascii);
    }
  }
  return result;
}

function applyExtraDict(
  input: string,
  extraDict?: Record<string, string>
): string {
  if (!extraDict) {
    return input;
  }
  // Only apply CJK keys so ASCII entries (e.g. "71" or "ct") never corrupt numbers or English words.
  const entries = Object.entries(extraDict)
    .filter(([cn]) => cn.length >= 2 && CJK_REGEX.test(cn))
    .sort(([a], [b]) => b.length - a.length);
  let result = input;
  for (const [cn, en] of entries) {
    if (result.includes(cn)) {
      result = result.replaceAll(cn, en ? ` ${en} ` : " ");
    }
  }
  return result;
}

function translatePokekingText(
  raw: string,
  extraDict?: Record<string, string>
): string {
  let result = normalizeFullWidthPunctuation(raw.trim());
  if (!result) {
    return "";
  }

  for (const [cn, en] of DEFAULT_SHORTHAND_REPLACEMENTS) {
    if (result.includes(cn)) {
      result = result.replaceAll(cn, en ? ` ${en} ` : " ");
    }
  }

  result = applyExtraDict(result, extraDict);

  return result
    .replaceAll(STANDALONE_CT_REGEX, "crit")
    .replaceAll(DUPLICATE_SWITCH_REGEX, "[SWITCH] ")
    .replaceAll(WHITESPACE_REGEX, " ")
    .replaceAll(SPACE_BEFORE_PUNCT_REGEX, "$<punct>")
    .replaceAll(SPACE_AFTER_OPEN_REGEX, "$<open>")
    .replaceAll(EMPTY_PARENS_REGEX, "")
    .replaceAll(PIPE_SPLIT_REGEX, ACTION_SEP)
    .replace(LEADING_PIPE_REGEX, "")
    .replace(TRAILING_PIPE_REGEX, "")
    .trim();
}

function updateParenDepth(currentDepth: number, ch: string): number {
  if (ch === "(") {
    return currentDepth + 1;
  }
  if (ch === ")" && currentDepth > 0) {
    return currentDepth - 1;
  }
  return currentDepth;
}

function splitAdjacentActions(segment: string): string[] {
  // Keep conditional phrases intact as a single readable row.
  if (segment.startsWith("On ") || segment.startsWith("If ")) {
    return [segment];
  }
  const out: string[] = [];
  let buffer = "";
  let parenDepth = 0;
  let i = 0;

  while (i < segment.length) {
    const ch = segment[i] ?? "";
    parenDepth = updateParenDepth(parenDepth, ch);

    const sep =
      parenDepth === 0
        ? STANDALONE_ACTION_SPLIT_REGEX.exec(segment.slice(i))?.groups?.["sep"]
        : undefined;
    if (sep && buffer.trim().length > 0) {
      out.push(buffer.trim());
      buffer = "";
      i += sep.length;
    } else {
      buffer += ch;
      i += 1;
    }
  }

  if (buffer.trim().length > 0) {
    out.push(buffer.trim());
  }
  return out;
}

function translateToActions(
  raw: string,
  extraDict?: Record<string, string>
): string[] {
  const translated = translatePokekingText(raw, extraDict);
  if (!translated) {
    return [];
  }
  const actions: string[] = [];
  for (const part of translated.split(PIPE_SPLIT_REGEX)) {
    const cleaned = part.replaceAll(WHITESPACE_REGEX, " ").trim();
    if (cleaned.length > 0) {
      actions.push(...splitAdjacentActions(cleaned));
    }
  }
  return actions;
}

function translateToProse(
  raw: string,
  extraDict?: Record<string, string>
): string {
  return translatePokekingText(raw, extraDict)
    .replaceAll(PIPE_SPLIT_REGEX, ", ")
    .replaceAll(INLINE_SWITCH_TAG_REGEX, "switch to ")
    .replaceAll(INLINE_ITEM_TAG_REGEX, "use ")
    .replaceAll(INLINE_ATTACK_TAG_REGEX, "")
    .replaceAll(INLINE_STAY_TAG_REGEX, "stays in ")
    .replaceAll(DOUBLE_COMMA_REGEX, ",")
    .replaceAll(WHITESPACE_REGEX, " ")
    .trim();
}

function classifyBranchKind(
  rawLabel: string,
  translatedLabel: string
): StrategyBranchKind {
  if (
    rawLabel.includes("意外") ||
    rawLabel.includes("抓鬼") ||
    UNEXPECTED_KEYWORD_REGEX.test(translatedLabel)
  ) {
    return "unexpected";
  }
  if (
    rawLabel.includes("风险") ||
    rawLabel.includes("统一") ||
    rawLabel.includes("求稳") ||
    rawLabel.includes("省药") ||
    OPTION_KEYWORD_REGEX.test(translatedLabel)
  ) {
    return "option";
  }
  return "ai";
}

function formatBranchLabel(
  rawLabel: string,
  extraDict?: Record<string, string>
): { name: string; kind: StrategyBranchKind } {
  const cleaned = translatePokekingText(rawLabel, extraDict)
    .replaceAll(ACTION_SEP.trim(), " ")
    .replaceAll(WHITESPACE_REGEX, " ")
    .replace(UNEXPECTED_PREFIX_REGEX, "")
    .trim();
  const kind = classifyBranchKind(rawLabel, cleaned);
  if (!cleaned) {
    return { name: "", kind };
  }
  if (
    kind === "option" ||
    kind === "unexpected" ||
    SWITCH_PREFIX_CHECK_REGEX.test(cleaned)
  ) {
    return { name: cleaned, kind };
  }
  if (POKEMON_ONLY_LABEL_REGEX.test(cleaned)) {
    return { name: `[SWITCH] ${cleaned}`, kind };
  }
  return { name: cleaned, kind };
}

function isEmptyStep(step: StrategyStep): boolean {
  const hasActions = Boolean(step.actions && step.actions.length > 0);
  const hasVariations = Boolean(step.variations && step.variations.length > 0);
  return !(
    hasActions ||
    step.tip ||
    step.warning ||
    step.player ||
    hasVariations
  );
}

const RISK_ATTENTION_KEYWORDS = [
  "风险",
  "意外",
  "不建议",
  "待测",
  "小心",
] as const;

function isRiskAttention(rawAttention: string): boolean {
  return (
    RISK_ATTENTION_KEYWORDS.some((kw) => rawAttention.includes(kw)) ||
    HAS_STANDALONE_CT_REGEX.test(rawAttention)
  );
}

function convertPokekingChildren(
  children: PokekingNode[] | undefined,
  extraDict?: Record<string, string>
): StrategyVariation[] {
  if (!Array.isArray(children) || children.length === 0) {
    return [];
  }
  const variations: StrategyVariation[] = [];
  for (const child of children) {
    const { name, kind } = formatBranchLabel(child.label ?? "", extraDict);
    const nestedStep = convertPokekingNodeToStep(child, extraDict);
    // Skip empty placeholder nodes (e.g. `{}` from Pokeking) so no ghost "Next >" buttons appear.
    if (name && !isEmptyStep(nestedStep)) {
      variations.push({ kind, name, steps: [nestedStep] });
    }
  }
  return variations;
}

function convertPokekingNodeToStep(
  node: PokekingNode,
  extraDict?: Record<string, string>
): StrategyStep {
  const step: StrategyStep = {};
  const actions = node.operate
    ? translateToActions(node.operate, extraDict)
    : [];
  const attention = node.attention
    ? translateToProse(node.attention, extraDict)
    : "";

  if (actions.length > 0) {
    step.actions = actions;
  }
  if (attention) {
    if (isRiskAttention(node.attention ?? "")) {
      step.warning = attention;
    } else {
      step.tip = attention;
    }
  }

  const variations = convertPokekingChildren(node.children, extraDict);
  if (variations.length > 0) {
    step.variations = variations;
  }

  return step;
}

function convertPokekingExport(
  payload: PokekingExportPayload,
  extraDict?: Record<string, string>
): { enemyName: string; enemyPool: string[]; steps: StrategyStep[] } {
  const rawEnemyName = payload.kingInfo.label ?? "";
  const enemyName = translatePokekingText(rawEnemyName, extraDict);
  const rawPool =
    payload.enemyPool ?? (payload.monsterList ?? []).map((entry) => entry.name);
  const enemyPool = [
    ...new Set(
      rawPool.map((n) => translatePokekingText(n, extraDict)).filter(Boolean)
    ),
  ].sort((a, b) => a.localeCompare(b));
  const rawStep = convertPokekingNodeToStep(payload.kingInfo, extraDict);
  const steps = isEmptyStep(rawStep) ? [] : cleanStrategySteps([rawStep]);
  return { enemyName, enemyPool, steps };
}

function writeJsonAtomically(filePath: string, data: unknown): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const tempPath = `${filePath}.tmp.${process.pid}.${Date.now()}`;
  fs.writeFileSync(tempPath, `${JSON.stringify(data, null, 2)}\n`, "utf8");
  fs.renameSync(tempPath, filePath);
}

interface CliArgs {
  inputPath: string;
  teamId: string;
  region: string;
  member: string;
  dictPath?: string;
}

function getFlagValue(args: string[], flag: string): string | undefined {
  const idx = args.indexOf(flag);
  return idx >= 0 ? args[idx + 1] : undefined;
}

function parseCliArgs(argv: string[]): CliArgs {
  const [inputPath] = argv;
  const teamId = getFlagValue(argv, "--team");
  const region = getFlagValue(argv, "--region");
  const member = getFlagValue(argv, "--member");
  const dictPath = getFlagValue(argv, "--dict");

  if (!(inputPath && teamId && region && member)) {
    throw new Error(
      "Usage: importPokekingTeam.ts <export.json> --team <teamId> --region <Region> --member <Trainer> [--dict <dict.json>]"
    );
  }
  if (!isSafeTeamId(teamId)) {
    throw new Error(`Invalid team id: '${teamId}'`);
  }
  return {
    inputPath,
    teamId,
    region,
    member,
    ...(dictPath ? { dictPath } : {}),
  };
}

function mergeImportedMemberFile(
  targetPath: string,
  enemyName: string,
  enemyPool: string[],
  steps: StrategyStep[]
): MemberStrategyFile {
  const existing: MemberStrategyFile = fs.existsSync(targetPath)
    ? MemberStrategyFileSchema.parse(
        JSON.parse(fs.readFileSync(targetPath, "utf8"))
      )
    : { enemyPool: [], strategies: {} };

  const mergedPool = [...new Set([...existing.enemyPool, ...enemyPool])].sort(
    (a, b) => a.localeCompare(b)
  );
  const mergedStrategies = {
    ...existing.strategies,
    [enemyName]: cleanStrategySteps(steps),
  };

  return MemberStrategyFileSchema.parse({
    enemyPool: mergedPool,
    strategies: mergedStrategies,
  });
}

function updateIndexCoverage(
  indexPath: string,
  target: { teamId: string; region: string; member: string }
): void {
  const index = JSON.parse(fs.readFileSync(indexPath, "utf8")) as TeamSummary[];
  const idx = index.findIndex((t) => t.id === target.teamId);
  const existing = idx >= 0 ? index[idx] : undefined;
  if (!existing) {
    throw new Error(
      `Team '${target.teamId}' not found in public/data/teams/index.json`
    );
  }

  const nextCoverage = structuredClone(existing.coverage ?? {});
  const regionMembers = new Set(nextCoverage[target.region] ?? []);
  regionMembers.add(target.member);
  nextCoverage[target.region] = [...regionMembers].sort((a, b) =>
    a.localeCompare(b)
  );
  index[idx] = { ...existing, coverage: nextCoverage };
  writeJsonAtomically(indexPath, index);
}

function runCli(): void {
  const cli = parseCliArgs(process.argv.slice(2));
  const rootDir = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    ".."
  );
  const payload = JSON.parse(
    fs.readFileSync(path.resolve(cli.inputPath), "utf8")
  ) as PokekingExportPayload;
  const extraDict = cli.dictPath
    ? (JSON.parse(
        fs.readFileSync(path.resolve(cli.dictPath), "utf8")
      ) as Record<string, string>)
    : undefined;

  const { enemyName, enemyPool, steps } = convertPokekingExport(
    payload,
    extraDict
  );
  if (!enemyName || steps.length === 0) {
    throw new Error(
      "Could not extract a valid enemy strategy from input JSON."
    );
  }

  const relPath = getMemberStrategyRelativePath(
    cli.teamId,
    cli.region,
    cli.member
  );
  const targetPath = path.join(rootDir, "public", "data", relPath);
  const indexPath = path.join(rootDir, "public", "data", "teams", "index.json");

  const merged = mergeImportedMemberFile(
    targetPath,
    enemyName,
    enemyPool,
    steps
  );
  writeJsonAtomically(targetPath, merged);
  updateIndexCoverage(indexPath, cli);

  console.log(
    `Imported ${enemyName} into public/data/${relPath} (${merged.enemyPool.length} enemies, ${Object.keys(merged.strategies).length} strategies).`
  );
}

const isMainModule =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMainModule) {
  runCli();
}

export type { PokekingExportPayload, PokekingNode };
export {
  convertPokekingExport,
  convertPokekingNodeToStep,
  translatePokekingText,
  translateToActions,
  translateToProse,
};
