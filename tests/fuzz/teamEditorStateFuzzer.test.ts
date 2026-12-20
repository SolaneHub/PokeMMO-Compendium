import fc from "fast-check";
import { describe, expect, it } from "vitest";

import {
  addEnemyToTeamPool,
  calculateRegionCoveragePercent,
  getEnemyStrategies,
  REGIONS,
  removeEnemyFromTeamPool,
  updateEnemyStrategies,
  updateTeamMemberAt,
} from "@/pages/my-teams/utils/teamEditorState";
import type { StrategyStep } from "@/types/strategy";
import type { Team, TeamMember } from "@/types/teams";
import { eliteFourMembers } from "@/utils/eliteFourMembers";

const FUZZ_SEED = 20_261_220;
const FUZZ_RUNS = 100;

const KNOWN_MEMBER_NAMES = Array.from(
  new Set(eliteFourMembers.map((member) => member.name))
);

const UNKNOWN_REGIONS = ["Orre", "Alola", "Galar", "Paldea", "", "Unknown"];

const SAMPLE_POKEMON = [
  "Garchomp",
  "Tyranitar",
  "Milotic",
  "Metagross",
  "Dragonite",
  "Snorlax",
  "Starmie",
  "Hydreigon",
  "Volcarona",
  "Lapras",
  "Gengar",
  "Alakazam",
];

// Avoid prototype keys when indexing plain JS records in Team
const safeKeyArb = fc
  .string({ minLength: 1, maxLength: 16 })
  .filter(
    (value) =>
      value !== "__proto__" &&
      value !== "constructor" &&
      value !== "prototype" &&
      value !== "toString" &&
      value !== "valueOf" &&
      value !== "hasOwnProperty"
  );

const memberNameArb = fc.oneof(
  fc.constantFrom(...KNOWN_MEMBER_NAMES),
  safeKeyArb
);

const pokemonNameArb = fc.oneof(fc.constantFrom(...SAMPLE_POKEMON), safeKeyArb);

const regionArb = fc.oneof(
  fc.constantFrom(...REGIONS),
  fc.constantFrom(...UNKNOWN_REGIONS)
);

const teamMemberArb: fc.Arbitrary<TeamMember> = fc.record({
  name: pokemonNameArb,
  item: fc.constantFrom("Leftovers", "Choice Scarf", "Focus Sash", "Life Orb"),
  ability: fc.constantFrom("Levitate", "Intimidate", "Multiscale", "Pressure"),
  nature: fc.constantFrom("Adamant", "Jolly", "Modest", "Timid", "Bold"),
  evs: fc.constantFrom("252 Atk / 252 Spe / 4 HP", "252 SpA / 252 Spe / 4 HP"),
  ivs: fc.constantFrom("31/31/31/31/31/31", "31/0/31/31/31/31"),
  moves: fc.array(
    fc.constantFrom("Earthquake", "Ice Beam", "Thunderbolt", "Protect"),
    { minLength: 1, maxLength: 4 }
  ),
  dexId: fc.option(fc.oneof(fc.integer({ min: 1, max: 649 }), safeKeyArb), {
    nil: null,
  }),
});

const strategyStepArb: fc.Arbitrary<StrategyStep> = fc.record({
  id: fc.nat().map((n) => `step_${n}`),
  type: fc.constantFrom("move", "switch", "item", "text", "faint"),
  player: fc.option(fc.constantFrom("Player", "Enemy"), { nil: undefined }),
  warning: fc.option(fc.string({ maxLength: 20 }), { nil: undefined }),
});

const initialTeamArb: fc.Arbitrary<Team> = fc.record({
  id: safeKeyArb,
  name: fc.string({ minLength: 1, maxLength: 24 }),
  region: fc.option(fc.constantFrom(...REGIONS), { nil: null }),
  members: fc.array(fc.option(teamMemberArb, { nil: null }), {
    minLength: 6,
    maxLength: 6,
  }),
  enemyPools: fc.option(
    fc.dictionary(
      fc.constantFrom(...REGIONS),
      fc.dictionary(
        memberNameArb,
        fc.uniqueArray(pokemonNameArb, { maxLength: 4 })
      )
    ),
    { nil: undefined }
  ),
  strategies: fc.option(
    fc.dictionary(
      fc.constantFrom(...REGIONS),
      fc.dictionary(
        memberNameArb,
        fc.dictionary(
          pokemonNameArb,
          fc.array(strategyStepArb, { maxLength: 3 })
        )
      )
    ),
    { nil: undefined }
  ),
});

function deepFreeze<T>(value: T): T {
  if (value === null || typeof value !== "object") {
    return value;
  }
  Object.freeze(value);
  for (const key of Object.keys(value as Record<string, unknown>)) {
    deepFreeze((value as Record<string, unknown>)[key]);
  }
  return value;
}

type TeamEditorAction =
  | {
      type: "GET_STRATEGIES";
      teamIsNull: boolean;
      region: string | null;
      memberName: string | null;
      enemyName: string | number | null;
    }
  | { type: "CALC_COVERAGE"; region: string };

const teamEditorActionArb: fc.Arbitrary<TeamEditorAction> = fc.oneof(
  fc.record({
    type: fc.constant("GET_STRATEGIES" as const),
    teamIsNull: fc.boolean(),
    region: fc.option(regionArb, { nil: null }),
    memberName: fc.option(memberNameArb, { nil: null }),
    enemyName: fc.oneof(
      pokemonNameArb,
      fc.integer({ min: -5, max: 500 }),
      fc.constant(null),
      fc.constant("")
    ),
  }),
  fc.record({
    type: fc.constant("CALC_COVERAGE" as const),
    region: regionArb,
  })
);

interface ReferenceModel {
  team: Team;
  pools: Map<string, Map<string, string[]>>;
  strategies: Map<string, Map<string, Map<string, StrategyStep[]>>>;
}

function buildPoolsMap(
  enemyPools?: Team["enemyPools"]
): ReferenceModel["pools"] {
  const pools: ReferenceModel["pools"] = new Map();
  for (const [region, memberPools] of Object.entries(enemyPools ?? {})) {
    const memberMap = new Map<string, string[]>();
    for (const [memberName, list] of Object.entries(memberPools)) {
      memberMap.set(memberName, [...list]);
    }
    pools.set(region, memberMap);
  }
  return pools;
}

function buildStrategiesMap(
  rawStrategies?: Team["strategies"]
): ReferenceModel["strategies"] {
  const strategies: ReferenceModel["strategies"] = new Map();
  for (const [region, regionMap] of Object.entries(rawStrategies ?? {})) {
    const memberMap = new Map<string, Map<string, StrategyStep[]>>();
    for (const [memberName, enemyObj] of Object.entries(regionMap)) {
      const enemyMap = new Map<string, StrategyStep[]>();
      for (const [enemyName, steps] of Object.entries(enemyObj)) {
        enemyMap.set(enemyName, structuredClone(steps));
      }
      memberMap.set(memberName, enemyMap);
    }
    strategies.set(region, memberMap);
  }
  return strategies;
}

function createModelFromTeam(team: Team): ReferenceModel {
  return {
    team: deepFreeze(structuredClone(team)),
    pools: buildPoolsMap(team.enemyPools),
    strategies: buildStrategiesMap(team.strategies),
  };
}

function assertPoolsMatchModel(
  enemyPools: Team["enemyPools"],
  pools: ReferenceModel["pools"]
): void {
  expect(new Set(Object.keys(enemyPools ?? {}))).toStrictEqual(
    new Set(pools.keys())
  );
  for (const [region, memberMap] of pools) {
    expect(new Set(Object.keys(enemyPools?.[region] ?? {}))).toStrictEqual(
      new Set(memberMap.keys())
    );
    for (const [memberName, expectedPool] of memberMap) {
      expect(enemyPools?.[region]?.[memberName]).toStrictEqual(expectedPool);
    }
  }
}

function assertStrategiesMatchModel(
  team: Team,
  strategies: ReferenceModel["strategies"]
): void {
  expect(new Set(Object.keys(team.strategies ?? {}))).toStrictEqual(
    new Set(strategies.keys())
  );
  for (const [region, memberMap] of strategies) {
    expect(new Set(Object.keys(team.strategies?.[region] ?? {}))).toStrictEqual(
      new Set(memberMap.keys())
    );
    for (const [memberName, enemyMap] of memberMap) {
      expect(
        new Set(Object.keys(team.strategies?.[region]?.[memberName] ?? {}))
      ).toStrictEqual(new Set(enemyMap.keys()));
      for (const [enemyName, steps] of enemyMap) {
        expect(
          getEnemyStrategies(team, region, memberName, enemyName)
        ).toStrictEqual(steps);
      }
    }
  }
}

type TeamCommand = fc.Command<ReferenceModel, ReferenceModel>;

function createAddEnemyCommand(
  region: string,
  memberName: string,
  pokemonName: string
): TeamCommand {
  return {
    check: () => true,
    run(model: ReferenceModel, real: ReferenceModel): void {
      const prevTeam = real.team;
      const prevSnapshot = structuredClone(prevTeam);
      let memberMap = model.pools.get(region);
      const modelPool = memberMap?.get(memberName) ?? [];
      const expectedAlreadyExists = modelPool.includes(pokemonName);

      const result = addEnemyToTeamPool(
        prevTeam,
        region,
        memberName,
        pokemonName
      );

      expect(prevTeam).toStrictEqual(prevSnapshot);
      expect(result.alreadyExists).toBe(expectedAlreadyExists);

      if (expectedAlreadyExists) {
        expect(result.team).toBe(prevTeam);
      } else {
        if (!memberMap) {
          memberMap = new Map<string, string[]>();
          model.pools.set(region, memberMap);
        }
        memberMap.set(memberName, [...modelPool, pokemonName]);
        expect(result.team).not.toBe(prevTeam);
        expect(result.team.enemyPools).not.toBe(prevTeam.enemyPools);
        expect(result.team.members).toBe(prevTeam.members);
        expect(result.team.strategies).toBe(prevTeam.strategies);
      }

      assertPoolsMatchModel(result.team.enemyPools, model.pools);
      real.team = deepFreeze(result.team);
    },
    toString: () => `addEnemy(${region}, ${memberName}, ${pokemonName})`,
  };
}

function createRemoveEnemyCommand(
  region: string,
  memberName: string,
  pokemonName: string
): TeamCommand {
  return {
    check: () => true,
    run(model: ReferenceModel, real: ReferenceModel): void {
      const prevTeam = real.team;
      const prevSnapshot = structuredClone(prevTeam);
      const memberMap = model.pools.get(region);
      const hasPool = Boolean(memberMap?.has(memberName));

      const result = removeEnemyFromTeamPool(
        prevTeam,
        region,
        memberName,
        pokemonName
      );

      expect(prevTeam).toStrictEqual(prevSnapshot);

      if (!hasPool) {
        expect(result).toBeNull();
        return;
      }

      expect(result).not.toBeNull();
      if (!(result && memberMap)) {
        return;
      }

      memberMap.set(
        memberName,
        (memberMap.get(memberName) ?? []).filter((name) => name !== pokemonName)
      );

      expect(result).not.toBe(prevTeam);
      expect(result.enemyPools).not.toBe(prevTeam.enemyPools);
      expect(result.members).toBe(prevTeam.members);
      expect(result.strategies).toBe(prevTeam.strategies);
      assertPoolsMatchModel(result.enemyPools, model.pools);
      real.team = deepFreeze(result);
    },
    toString: () => `removeEnemy(${region}, ${memberName}, ${pokemonName})`,
  };
}

function createUpdateStrategiesCommand(
  region: string,
  memberName: string,
  enemyName: string,
  steps: StrategyStep[]
): TeamCommand {
  return {
    check: () => true,
    run(model: ReferenceModel, real: ReferenceModel): void {
      const prevTeam = real.team;
      const prevSnapshot = structuredClone(prevTeam);
      const frozenSteps = deepFreeze(structuredClone(steps));

      const nextTeam = updateEnemyStrategies(
        prevTeam,
        { region, memberName },
        enemyName,
        frozenSteps
      );

      expect(prevTeam).toStrictEqual(prevSnapshot);
      expect(nextTeam).not.toBe(prevTeam);
      expect(nextTeam.strategies).not.toBe(prevTeam.strategies);
      expect(nextTeam.members).toBe(prevTeam.members);
      expect(nextTeam.enemyPools).toBe(prevTeam.enemyPools);

      let memberMap = model.strategies.get(region);
      if (!memberMap) {
        memberMap = new Map<string, Map<string, StrategyStep[]>>();
        model.strategies.set(region, memberMap);
      }
      let enemyMap = memberMap.get(memberName);
      if (!enemyMap) {
        enemyMap = new Map<string, StrategyStep[]>();
        memberMap.set(memberName, enemyMap);
      }
      enemyMap.set(enemyName, frozenSteps);

      assertStrategiesMatchModel(nextTeam, model.strategies);
      real.team = deepFreeze(nextTeam);
    },
    toString: () =>
      `updateStrategies(${region}, ${memberName}, ${enemyName}, ${steps.length})`,
  };
}

function createUpdateMemberCommand(
  slotIndex: number,
  member: TeamMember
): TeamCommand {
  return {
    check: () => true,
    run(_model: ReferenceModel, real: ReferenceModel): void {
      const prevTeam = real.team;
      const prevSnapshot = structuredClone(prevTeam);
      const frozenMember = deepFreeze(structuredClone(member));

      const nextTeam = updateTeamMemberAt(prevTeam, slotIndex, frozenMember);

      expect(prevTeam).toStrictEqual(prevSnapshot);
      expect(nextTeam).not.toBe(prevTeam);
      expect(nextTeam.members).not.toBe(prevTeam.members);
      expect(nextTeam.members.length).toBe(prevTeam.members.length);
      expect(nextTeam.members[slotIndex]).toStrictEqual(frozenMember);
      expect(nextTeam.enemyPools).toBe(prevTeam.enemyPools);
      expect(nextTeam.strategies).toBe(prevTeam.strategies);

      real.team = deepFreeze(nextTeam);
    },
    toString: () => `updateMember(${slotIndex}, ${member.name})`,
  };
}

const modelCommandsArb = fc.commands(
  [
    fc
      .tuple(fc.constantFrom(...REGIONS), memberNameArb, pokemonNameArb)
      .map(([region, memberName, pokemonName]) =>
        createAddEnemyCommand(region, memberName, pokemonName)
      ),
    fc
      .tuple(fc.constantFrom(...REGIONS), memberNameArb, pokemonNameArb)
      .map(([region, memberName, pokemonName]) =>
        createRemoveEnemyCommand(region, memberName, pokemonName)
      ),
    fc
      .tuple(
        fc.constantFrom(...REGIONS),
        memberNameArb,
        pokemonNameArb,
        fc.array(strategyStepArb, { maxLength: 3 })
      )
      .map(([region, memberName, enemyName, steps]) =>
        createUpdateStrategiesCommand(region, memberName, enemyName, steps)
      ),
    fc
      .tuple(fc.integer({ min: 0, max: 5 }), teamMemberArb)
      .map(([slotIndex, member]) =>
        createUpdateMemberCommand(slotIndex, member)
      ),
  ],
  { maxCommands: 40 }
);

function assertGetStrategiesAction(
  state: Team,
  snapshot: Team,
  action: Extract<
    ReturnType<typeof teamEditorActionArb.generate>["value"],
    { type: "GET_STRATEGIES" }
  >
): void {
  const targetTeam = action.teamIsNull ? null : state;
  const result = getEnemyStrategies(
    targetTeam,
    action.region,
    action.memberName,
    action.enemyName
  );
  expect(Array.isArray(result)).toBe(true);
  const expected =
    targetTeam &&
    action.region &&
    action.memberName &&
    action.enemyName &&
    typeof action.enemyName === "string"
      ? (targetTeam.strategies?.[action.region]?.[action.memberName]?.[
          action.enemyName
        ] ?? [])
      : [];
  expect(result).toStrictEqual(expected);
  expect(state).toStrictEqual(snapshot);
}

function assertCalcCoverageAction(
  state: Team,
  snapshot: Team,
  region: string
): void {
  const percent = calculateRegionCoveragePercent(
    region,
    eliteFourMembers,
    state.strategies
  );
  expect(Number.isInteger(percent)).toBe(true);
  expect(percent).toBeGreaterThanOrEqual(0);
  expect(percent).toBeLessThanOrEqual(100);
  const regionMembers = eliteFourMembers.filter((m) => m.region === region);
  if (regionMembers.length === 0) {
    expect(percent).toBe(0);
  }
  expect(state).toStrictEqual(snapshot);
}

describe("Team Editor State Fuzzer", () => {
  it("verifies getEnemyStrategies and calculateRegionCoveragePercent across random action sequences", () => {
    expect(() => {
      fc.assert(
        fc.property(
          initialTeamArb,
          fc.array(teamEditorActionArb, { minLength: 1, maxLength: 50 }),
          (initialTeam, actions) => {
            const state: Team = deepFreeze(structuredClone(initialTeam));
            const snapshot = structuredClone(state);
            for (const action of actions) {
              if (action.type === "GET_STRATEGIES") {
                assertGetStrategiesAction(state, snapshot, action);
              } else {
                assertCalcCoverageAction(state, snapshot, action.region);
              }
            }
          }
        ),
        { seed: FUZZ_SEED, numRuns: FUZZ_RUNS }
      );
    }).not.toThrow();
  });

  it("matches the stateful reference model under fc.modelRun", () => {
    expect(() => {
      fc.assert(
        fc.property(initialTeamArb, modelCommandsArb, (initialTeam, cmds) => {
          const model = createModelFromTeam(initialTeam);
          const real = createModelFromTeam(initialTeam);
          fc.modelRun(() => ({ model, real }), cmds);
        }),
        { seed: FUZZ_SEED, numRuns: FUZZ_RUNS }
      );
    }).not.toThrow();
  });

  it("returns empty arrays for null or numeric getEnemyStrategies inputs and 0% for empty regions", () => {
    fc.assert(
      fc.property(
        initialTeamArb,
        fc.option(memberNameArb, { nil: null }),
        fc.oneof(fc.constant(null), fc.constant(""), fc.integer(), fc.double()),
        fc.constantFrom(...UNKNOWN_REGIONS),
        (team, memberName, invalidEnemyName, emptyRegion) => {
          expect(
            getEnemyStrategies(null, "Kanto", memberName, "Garchomp")
          ).toEqual([]);
          expect(
            getEnemyStrategies(team, null, memberName, "Garchomp")
          ).toEqual([]);
          expect(getEnemyStrategies(team, "Kanto", null, "Garchomp")).toEqual(
            []
          );
          expect(getEnemyStrategies(team, "Kanto", "", "Garchomp")).toEqual([]);
          expect(
            getEnemyStrategies(team, "Kanto", memberName, invalidEnemyName)
          ).toEqual([]);
          expect(
            calculateRegionCoveragePercent(
              emptyRegion,
              eliteFourMembers,
              team.strategies
            )
          ).toBe(0);
          expect(
            calculateRegionCoveragePercent("Kanto", [], team.strategies)
          ).toBe(0);
        }
      ),
      { seed: FUZZ_SEED, numRuns: FUZZ_RUNS }
    );
  });
});
