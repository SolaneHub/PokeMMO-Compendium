import { describe, expect, it } from "vitest";

import { MemberStrategyFileSchema } from "@/types/teams";

import {
  convertPokekingExport,
  type PokekingExportPayload,
} from "./importPokekingTeam";

const exeggutorSample: PokekingExportPayload = {
  monsterList: [
    { name: "椰蛋树" },
    { name: "哥达鸭" },
    { name: "拉普拉斯" },
    { name: "自爆磁怪" },
  ],
  kingInfo: {
    label: "椰蛋树",
    operate: "钉",
    attention: "赖场返拳",
    children: [
      {
        label: "鸭子",
        operate: "鬼2看情况",
        children: [
          {
            label: "不走",
            operate: "点杀出乘龙 天蝎22",
            attention: "追速 鬼4推完",
          },
          {
            label: "出乘龙",
            operate: "天蝎22",
          },
        ],
      },
      {
        label: "乘龙 ",
        operate: "切呆切蛋对位磁怪 生蛋出鸭子看鸭子分支",
        children: [],
        attention: "",
      },
      {
        label: "追速无风险",
        operate: "钉 瞬移呆呆哈欠瞬移狒狒61",
      },
    ],
  },
};

describe("importPokekingTeam", () => {
  it("converts Pokeking kingInfo trees into structured atomic actions and categorized branches", () => {
    const { enemyName, enemyPool, steps } =
      convertPokekingExport(exeggutorSample);

    expect(enemyName).toBe("Exeggutor");
    expect(enemyPool).toEqual(["Exeggutor", "Golduck", "Lapras", "Magnezone"]);
    expect(steps).toHaveLength(1);

    const validated = MemberStrategyFileSchema.safeParse({
      enemyPool,
      strategies: { [enemyName]: steps },
    });
    expect(validated.success).toBe(true);

    const [root] = steps;
    expect(root).toEqual({
      actions: ["Stealth Rock"],
      tip: "If opponent stays in, use Counter.",
      variations: [
        {
          kind: "ai",
          name: "[SWITCH] Golduck",
          steps: [
            {
              actions: ["[SWITCH] Gengar", "[ITEM] X Sp. Atk"],
              variations: [
                {
                  kind: "ai",
                  name: "[STAY]",
                  steps: [
                    {
                      actions: [
                        "[ATTACK] KO",
                        "On [SWITCH] Lapras: [SWITCH] Gliscor",
                        "Swords Dance",
                        "Agility",
                      ],
                      tip: "Speedrun line: Gengar sweeps after 2x X Sp. Atk total.",
                    },
                  ],
                },
                {
                  kind: "ai",
                  name: "[SWITCH] Lapras",
                  steps: [
                    {
                      actions: ["[SWITCH] Gliscor", "Swords Dance", "Agility"],
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          kind: "ai",
          name: "[SWITCH] Lapras",
          steps: [
            {
              actions: [
                "[SWITCH] Slowbro",
                "[SWITCH] Chansey (vs Magnezone)",
                "Softboiled",
              ],
            },
          ],
        },
        {
          kind: "option",
          name: "Speedrun line (no risk)",
          steps: [
            {
              actions: [
                "Stealth Rock",
                "Teleport",
                "[SWITCH] Slowbro",
                "Yawn",
                "Teleport",
                "[SWITCH] Darmanitan",
                "Belly Drum",
              ],
            },
          ],
        },
      ],
    });
  });

  it("classifies unexpected AI branches and supports custom CJK dictionary overrides without corrupting English words", () => {
    const { steps } = convertPokekingExport(
      {
        kingInfo: {
          label: "椰蛋树",
          operate: "钉",
          children: [
            {
              label: "【意外】乘龙抓鬼",
              operate: "测试技能 Electivire ct",
              attention: "有风险 ct 50％",
            },
            {
              // Empty placeholder node from Pokeking should be dropped.
            },
          ],
        },
      },
      { 测试技能: "use Test Move", ct: "SHOULD_NOT_BREAK", "71": "SASH" }
    );
    expect(steps).toEqual([
      {
        actions: ["Stealth Rock"],
        variations: [
          {
            kind: "unexpected",
            name: "Lapras catches Gengar",
            steps: [
              {
                actions: ["use Test Move Electivire crit"],
                warning: "(risky) crit 50%",
              },
            ],
          },
        ],
      },
    ]);
  });

  it("distinguishes 追速 (speedrun line) from 吃速度 (X Speed item) and decodes Volcarona 311 and Focus Sash 71", () => {
    const { steps } = convertPokekingExport({
      kingInfo: {
        label: "自爆磁怪",
        operate: "钉",
        children: [
          {
            label: "追速",
            operate: "蛾子311",
            attention: "51血 71",
          },
          {
            label: "出鸭子",
            operate: "鬼不拍22 先吃速度",
          },
          {
            label: "求稳",
            operate: "吃防御",
          },
        ],
      },
    });
    expect(steps[0]?.variations).toEqual([
      {
        kind: "option",
        name: "Speedrun line",
        steps: [
          {
            actions: ["[SWITCH] Volcarona", "[ITEM] X Sp. Atk", "Quiver Dance"],
            tip: "51 HP Focus Sash",
          },
        ],
      },
      {
        kind: "ai",
        name: "[SWITCH] Golduck",
        steps: [
          {
            actions: ["[SWITCH] Gengar", "[ITEM] X Speed", "[ITEM] X Sp. Atk"],
          },
        ],
      },
      {
        kind: "option",
        name: "Safe line",
        steps: [
          {
            actions: ["[ITEM] X Defense"],
          },
        ],
      },
    ]);
  });

  it("returns empty steps for blank Pokeking root trees like Banette", () => {
    const { enemyName, steps } = convertPokekingExport({
      kingInfo: { label: "诅咒娃娃" },
    });
    expect(enemyName).toBe("Banette");
    expect(steps).toEqual([]);
  });
});
