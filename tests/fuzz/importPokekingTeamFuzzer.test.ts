import fc from "fast-check";
import { beforeAll, describe, expect, it } from "vitest";

import { type StrategyStep, StrategyStepSchema } from "@/types/strategy";
import { MemberStrategyFileSchema } from "@/types/teams";

interface PokekingNode {
  label?: string | undefined;
  operate?: string | undefined;
  attention?: string | undefined;
  children?: PokekingNode[] | undefined;
}

interface PokekingExportPayload {
  enemyPool?: string[] | undefined;
  monsterList?: { name: string }[] | undefined;
  kingInfo: PokekingNode;
}

interface ImportPokekingTeamModuleLike {
  convertPokekingExport: (
    payload: PokekingExportPayload,
    extraDict?: Record<string, string>
  ) => { enemyName: string; enemyPool: string[]; steps: StrategyStep[] };
  convertPokekingNodeToStep: (
    node: PokekingNode,
    extraDict?: Record<string, string>
  ) => StrategyStep;
  translatePokekingText: (
    raw: string,
    extraDict?: Record<string, string>
  ) => string;
  translateToActions: (
    raw: string,
    extraDict?: Record<string, string>
  ) => string[];
  translateToProse: (raw: string, extraDict?: Record<string, string>) => string;
}

const FUZZ_SEED = 20_261_220;
const FUZZ_RUNS = 120;

let convertPokekingExport: ImportPokekingTeamModuleLike["convertPokekingExport"];
let convertPokekingNodeToStep: ImportPokekingTeamModuleLike["convertPokekingNodeToStep"];
let translatePokekingText: ImportPokekingTeamModuleLike["translatePokekingText"];
let translateToActions: ImportPokekingTeamModuleLike["translateToActions"];
let translateToProse: ImportPokekingTeamModuleLike["translateToProse"];

beforeAll(async () => {
  const importerId = "../../scripts/importPokekingTeam.ts";
  const mod = (await import(
    /* @vite-ignore */ importerId
  )) as ImportPokekingTeamModuleLike;

  ({
    convertPokekingExport,
    convertPokekingNodeToStep,
    translatePokekingText,
    translateToActions,
    translateToProse,
  } = mod);
});

const SHORTHAND_TOKENS = [
  "切呆切蛋对位磁怪",
  "瞬移呆呆哈欠瞬移蛾子311",
  "鬼2点杀出乘龙天蝎22",
  "追速无风险",
  "统一追速",
  "鬼不拍22 先吃速度",
  "鬼42",
  "赖场返拳",
  "天蝎42",
  "蛾子311",
  "蛾子51血",
  "狒狒61",
  "呆哈",
  "哈守哈",
  "吃全满",
  "吃特攻",
  "鬼2",
  "鬼4",
  "6鬼",
  "71",
  "51血",
  "73血",
  "抓鬼",
  "待测",
  "有风险",
  "无风险",
  "看情况",
  "【意外】",
  "不建议",
  "小心",
  "ct",
  "CT",
  "椰蛋树",
  "自爆磁怪",
  "哥达鸭",
  "乘龙",
  "耿鬼",
  "火神蛾",
  "天蝎王",
  "呆壳兽",
  "吉利蛋",
];

const WEIRD_WHITESPACE_AND_UNICODE = [
  " ",
  "  ",
  "\t",
  "\n",
  "\r\n",
  "\u00a0",
  "\u200b",
  "\ufeff",
  "\u202e",
  "\u0000",
  "（",
  "）",
  "：",
  "，",
  "。",
  "【",
  "】",
  "［",
  "］",
  "|",
  "|||",
  "((",
  "))",
  "()",
  "[SWITCH]",
  "[ITEM]",
  "On Lapras: ",
  "If crit ",
  "🔥",
  "é",
  "e\u0301",
];

const PROTOTYPE_KEYS = [
  "__proto__",
  "constructor",
  "prototype",
  "toString",
  "valueOf",
  "hasOwnProperty",
];

const CORRUPTED_HEADERS = [
  "",
  "   ",
  "|||",
  "(((",
  ")))",
  "【意外】",
  "[SWITCH][SWITCH]  ",
  "__proto__",
  "constructor",
  "prototype",
  "A".repeat(200),
  "ct ct ct",
  "\u200b\ufeff\t\n",
];

const VALID_BRANCH_KINDS = new Set(["ai", "option", "unexpected"]);

const BASELINE_OBJECT_PROTO_KEYS = Object.getOwnPropertyNames(
  Object.prototype
).sort((a, b) => a.localeCompare(b));

function assertNoPrototypePollution(): void {
  const currentKeys = Object.getOwnPropertyNames(Object.prototype).sort(
    (a, b) => a.localeCompare(b)
  );
  expect(currentKeys).toStrictEqual(BASELINE_OBJECT_PROTO_KEYS);
  const probe = {} as Record<string, unknown>;
  expect(Object.getPrototypeOf(probe)).toBe(Object.prototype);
  expect(Object.hasOwn(probe, "polluted")).toBe(false);
  expect(Object.hasOwn(probe, "__proto__")).toBe(false);
}

const pokekingFragmentArb = fc.oneof(
  fc.constantFrom(...SHORTHAND_TOKENS),
  fc.constantFrom(...WEIRD_WHITESPACE_AND_UNICODE),
  fc.constantFrom(...PROTOTYPE_KEYS),
  fc.string({ maxLength: 24 })
);

const mutatedTextArb = fc
  .tuple(
    fc.array(pokekingFragmentArb, { maxLength: 8, minLength: 0 }),
    fc.option(fc.integer({ max: 120, min: 0 }), { nil: null })
  )
  .map(([parts, truncateAt]) => {
    const joined = parts.join(" ");
    return truncateAt === null ? joined : joined.slice(0, truncateAt);
  });

const headerLabelArb = fc.oneof(
  fc.constantFrom(...CORRUPTED_HEADERS),
  fc.constantFrom(...SHORTHAND_TOKENS),
  mutatedTextArb
);

const extraDictArb: fc.Arbitrary<Record<string, string> | undefined> =
  fc.option(
    fc
      .array(
        fc.tuple(
          fc.oneof(
            fc.constantFrom(
              "自定义",
              "测试",
              "磁怪",
              "71",
              "ct",
              "",
              ...PROTOTYPE_KEYS
            ),
            fc.string({ maxLength: 8 })
          ),
          fc.oneof(fc.constant(""), mutatedTextArb)
        ),
        { maxLength: 8 }
      )
      .map((entries) => {
        const dict: Record<string, string> = {};
        for (const [key, value] of entries) {
          Object.defineProperty(dict, key, {
            configurable: true,
            enumerable: true,
            value,
            writable: true,
          });
        }
        return dict;
      }),
    { nil: undefined }
  );

function buildNodeArb(depth: number): fc.Arbitrary<PokekingNode> {
  const baseFields = {
    attention: fc.option(mutatedTextArb, { nil: undefined }),
    label: fc.option(headerLabelArb, { nil: undefined }),
    operate: fc.option(mutatedTextArb, { nil: undefined }),
  };

  if (depth <= 0) {
    return fc.oneof(fc.constant({}), fc.record(baseFields));
  }

  return fc.oneof(
    fc.constant({}),
    fc.record({
      ...baseFields,
      children: fc.option(
        fc.array(buildNodeArb(depth - 1), { maxLength: 3, minLength: 0 }),
        { nil: undefined }
      ),
    })
  );
}

const pokekingExportArb: fc.Arbitrary<PokekingExportPayload> = fc.record({
  enemyPool: fc.option(fc.array(headerLabelArb, { maxLength: 6 }), {
    nil: undefined,
  }),
  kingInfo: buildNodeArb(2),
  monsterList: fc.option(
    fc.array(fc.record({ name: headerLabelArb }), { maxLength: 6 }),
    { nil: undefined }
  ),
});

function assertStepVariationsValid(steps: StrategyStep[]): void {
  for (const step of steps) {
    expect(StrategyStepSchema.safeParse(step).success).toBe(true);
    for (const variation of step.variations ?? []) {
      if (variation.kind !== undefined) {
        expect(VALID_BRANCH_KINDS.has(variation.kind)).toBe(true);
      }
      if (variation.steps) {
        assertStepVariationsValid(variation.steps);
      }
    }
  }
}

describe("Pokeking Team Importer Fuzzer", () => {
  it("translates mutated, truncated, and Unicode-heavy Pokeking strings without throwing or polluting prototypes", () => {
    fc.assert(
      fc.property(mutatedTextArb, extraDictArb, (raw, extraDict) => {
        const translated = translatePokekingText(raw, extraDict);
        expect(typeof translated).toBe("string");
        expect(translated).toBe(translated.trim());

        const actions = translateToActions(raw, extraDict);
        expect(Array.isArray(actions)).toBe(true);
        for (const action of actions) {
          expect(typeof action).toBe("string");
          expect(action.length).toBeGreaterThan(0);
          expect(action).toBe(action.trim());
        }

        const prose = translateToProse(raw, extraDict);
        expect(typeof prose).toBe("string");
        expect(prose).toBe(prose.trim());

        assertNoPrototypePollution();
      }),
      { numRuns: FUZZ_RUNS, seed: FUZZ_SEED }
    );
  });

  it("converts mutated Pokeking export payloads into schema-valid outputs without prototype pollution", () => {
    fc.assert(
      fc.property(pokekingExportArb, extraDictArb, (payload, extraDict) => {
        const result = convertPokekingExport(payload, extraDict);

        expect(typeof result.enemyName).toBe("string");
        expect(result.enemyName).toBe(result.enemyName.trim());
        expect(Array.isArray(result.enemyPool)).toBe(true);

        // enemyPool must be unique, non-empty, and sorted
        const uniquePool = new Set(result.enemyPool);
        expect(uniquePool.size).toBe(result.enemyPool.length);
        for (const entry of result.enemyPool) {
          expect(entry.length).toBeGreaterThan(0);
        }
        const sortedPool = [...result.enemyPool].sort((a, b) =>
          a.localeCompare(b)
        );
        expect(result.enemyPool).toStrictEqual(sortedPool);

        assertStepVariationsValid(result.steps);

        const strategies: Record<string, StrategyStep[]> = {};
        if (result.enemyName && !PROTOTYPE_KEYS.includes(result.enemyName)) {
          strategies[result.enemyName] = result.steps;
        }
        const fileValidation = MemberStrategyFileSchema.safeParse({
          enemyPool: result.enemyPool,
          strategies,
        });
        expect(fileValidation.success).toBe(true);

        assertNoPrototypePollution();
      }),
      { numRuns: FUZZ_RUNS, seed: FUZZ_SEED }
    );
  });

  it("converts individual corrupted nodes safely and filters empty placeholder variations", () => {
    fc.assert(
      fc.property(buildNodeArb(2), extraDictArb, (node, extraDict) => {
        const step = convertPokekingNodeToStep(node, extraDict);
        expect(StrategyStepSchema.safeParse(step).success).toBe(true);

        for (const variation of step.variations ?? []) {
          expect(variation.name?.length ?? 0).toBeGreaterThan(0);
          expect(variation.steps?.length ?? 0).toBeGreaterThan(0);
          if (variation.kind !== undefined) {
            expect(VALID_BRANCH_KINDS.has(variation.kind)).toBe(true);
          }
        }

        assertNoPrototypePollution();
      }),
      { numRuns: FUZZ_RUNS, seed: FUZZ_SEED }
    );
  });

  it("handles truncated valid Pokeking JSON exports gracefully across all cut points", () => {
    const validExport: PokekingExportPayload = {
      enemyPool: ["自爆磁怪", "乘龙", "哥达鸭"],
      kingInfo: {
        attention: "注意有风险，ct小心",
        children: [
          {
            attention: "追速无风险",
            label: "乘龙",
            operate: "鬼2点杀出乘龙天蝎22",
          },
          {
            label: "【意外】抓鬼",
            operate: "切呆切蛋对位磁怪 | 生蛋",
          },
          {},
        ],
        label: "自爆磁怪（领队）",
        operate: "瞬移呆呆哈欠瞬移蛾子311 | 鬼不拍22",
      },
    };
    const serialized = JSON.stringify(validExport);

    expect(() => {
      fc.assert(
        fc.property(
          fc.integer({ max: serialized.length, min: 0 }),
          (cutPoint) => {
            const slice = serialized.slice(0, cutPoint);
            let parsed: unknown;
            try {
              parsed = JSON.parse(slice);
            } catch {
              // Truncated JSON syntax error is expected and handled.
              return;
            }

            if (
              parsed &&
              typeof parsed === "object" &&
              "kingInfo" in parsed &&
              parsed.kingInfo &&
              typeof parsed.kingInfo === "object"
            ) {
              const result = convertPokekingExport(
                parsed as PokekingExportPayload
              );
              assertStepVariationsValid(result.steps);
              assertNoPrototypePollution();
            }
          }
        ),
        { numRuns: 80, seed: FUZZ_SEED }
      );
    }).not.toThrow();
  });
});
