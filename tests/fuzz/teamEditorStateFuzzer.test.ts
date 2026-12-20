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

const FUZZ_SEED = 20261220;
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
  description: fc.option(fc.string({ maxLength: 40 }), { nil: undefined }),
  notes: fc.option(fc.string({ maxLength: 30 }), { nil: undefined }),
  player: fc.option(fc.constantFrom("Player", "Enemy"), { nil: undefined }),
  warning: fc.option(fc.string({ maxLength: 20 }), { nil: undefined }),
});

const initialTeamArb: fc.Arbitrary<Team> = fc.record({
  id: fc.option(safeKeyArb, { nil: undefined }),
  name: fc.string({ minLength: 1, maxLength: 24 }),
  region: fc.option(fc.constantFrom(...REGIONS), { nil: null }),
  members: fc.array(fc.option(teamMemberArb, { nil: null }), {
    minLength: 6,
    maxLength: 6,
  }),
  enemyPools: fc.option(
    fc.dictionary(
      memberNameArb,
      fc.uniqueArray(pokemonNameArb, { maxLength: 4 })
    ),
    { nil: undefined }
  ),
  strategies: fc.option(
    fc.dictionary(
      memberNameArb,
      fc.dictionary(pokemonNameArb, fc.array(strategyStepArb, { maxLength: 3 }))
    ),
    { nil: undefined }
  ),
});

function deepFreeze<T>(value: T): T {
  if (value === null || typeof value !== "object") return value;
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
      memberName: string | null;
      enemyName: string | number | null;
    }
  | { type: "CALC_COVERAGE"; region: string };

const teamEditorActionArb: fc.Arbitrary<TeamEditorAction> = fc.oneof(
  fc.record({
    type: fc.constant("GET_STRATEGIES" as const),
    teamIsNull: fc.boolean(),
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
  pools: Map<string, string[]>;
  strategies: Map<string, Map<string, StrategyStep[]>>;
}

function createModelFromTeam(team: Team): ReferenceModel {
  const pools = new Map<string, string[]>();
  if (team.enemyPools) {
    for (const [memberName, list] of Object.entries(team.enemyPools)) {
      pools.set(memberName, [...list]);
    }
  }

  const strategies = new Map<string, Map<string, StrategyStep[]>>();
  if (team.strategies) {
    for (const [memberName, memberMap] of Object.entries(team.strategies)) {
      const enemyMap = new Map<string, StrategyStep[]>();
      for (const [enemyName, steps] of Object.entries(memberMap)) {
        enemyMap.set(enemyName, structuredClone(steps));
      }
      strategies.set(memberName, enemyMap);
    }
  }

  return { team: deepFreeze(structuredClone(team)), pools, strategies };
}

function assertPoolsMatchModel(
  enemyPools: Team["enemyPools"],
  pools: ReferenceModel["pools"]
): void {
  const actualMembers = Object.keys(enemyPools ?? {});
  expect(new Set(actualMembers)).toStrictEqual(new Set(pools.keys()));
  for (const [memberName, expectedPool] of pools) {
    expect(enemyPools?.[memberName]).toStrictEqual(expectedPool);
  }
}

function assertStrategiesMatchModel(
  team: Team,
  strategies: ReferenceModel["strategies"]
): void {
  const actualMembers = Object.keys(team.strategies ?? {});
  expect(new Set(actualMembers)).toStrictEqual(new Set(strategies.keys()));
  for (const [memberName, enemyMap] of strategies) {
    const actualEnemies = Object.keys(team.strategies?.[memberName] ?? {});
    expect(new Set(actualEnemies)).toStrictEqual(new Set(enemyMap.keys()));
    for (const [enemyName, steps] of enemyMap) {
      expect(getEnemyStrategies(team, memberName, enemyName)).toStrictEqual(
        steps
      );
    }
  }
}

type TeamCommand = fc.Command<ReferenceModel, ReferenceModel>;

class AddEnemyCommand implements TeamCommand {
  constructor(
    readonly memberName: string,
    readonly pokemonName: string
  ) {}

  check = () => true;

  run(model: ReferenceModel, real: ReferenceModel): void {
    const prevTeam = real.team;
    const prevSnapshot = structuredClone(prevTeam);
    const modelPool = model.pools.get(this.memberName) ?? [];
    const expectedAlreadyExists = modelPool.includes(this.pokemonName);

    const result = addEnemyToTeamPool(
      prevTeam,
      this.memberName,
      this.pokemonName
    );

    expect(prevTeam).toStrictEqual(prevSnapshot);
    expect(result.alreadyExists).toBe(expectedAlreadyExists);

    if (expectedAlreadyExists) {
      expect(result.team).toBe(prevTeam);
    } else {
      modelPool.push(this.pokemonName);
      model.pools.set(this.memberName, modelPool);
      expect(result.team).not.toBe(prevTeam);
      expect(result.team.enemyPools).not.toBe(prevTeam.enemyPools);
      expect(result.team.members).toBe(prevTeam.members);
      expect(result.team.strategies).toBe(prevTeam.strategies);
    }

    assertPoolsMatchModel(result.team.enemyPools, model.pools);
    const updatedPool = result.team.enemyPools?.[this.memberName] ?? [];
    expect(new Set(updatedPool).size).toBe(updatedPool.length);

    // Idempotence check: adding the same enemy again must report alreadyExists
    const secondResult = addEnemyToTeamPool(
      result.team,
      this.memberName,
      this.pokemonName
    );
    expect(secondResult.alreadyExists).toBe(true);
    expect(secondResult.team).toBe(result.team);

    real.team = deepFreeze(result.team);
  }

  toString = () => `addEnemy(${this.memberName}, ${this.pokemonName})`;
}

class RemoveEnemyCommand implements TeamCommand {
  constructor(
    readonly memberName: string,
    readonly pokemonName: string
  ) {}

  check = () => true;

  run(model: ReferenceModel, real: ReferenceModel): void {
    const prevTeam = real.team;
    const prevSnapshot = structuredClone(prevTeam);
    const hasPool = model.pools.has(this.memberName);

    const result = removeEnemyFromTeamPool(
      prevTeam,
      this.memberName,
      this.pokemonName
    );

    expect(prevTeam).toStrictEqual(prevSnapshot);

    if (!hasPool) {
      expect(result).toBeNull();
      return;
    }

    expect(result).not.toBeNull();
    if (!result) return;

    const modelPool = (model.pools.get(this.memberName) ?? []).filter(
      (name) => name !== this.pokemonName
    );
    model.pools.set(this.memberName, modelPool);

    expect(result).not.toBe(prevTeam);
    expect(result.enemyPools).not.toBe(prevTeam.enemyPools);
    expect(result.members).toBe(prevTeam.members);
    expect(result.strategies).toBe(prevTeam.strategies);
    assertPoolsMatchModel(result.enemyPools, model.pools);
    expect(result.enemyPools?.[this.memberName]).not.toContain(
      this.pokemonName
    );

    real.team = deepFreeze(result);
  }

  toString = () => `removeEnemy(${this.memberName}, ${this.pokemonName})`;
}

class UpdateStrategiesCommand implements TeamCommand {
  constructor(
    readonly memberName: string,
    readonly enemyName: string,
    readonly steps: StrategyStep[]
  ) {}

  check = () => true;

  run(model: ReferenceModel, real: ReferenceModel): void {
    const prevTeam = real.team;
    const prevSnapshot = structuredClone(prevTeam);
    const frozenSteps = deepFreeze(structuredClone(this.steps));

    const nextTeam = updateEnemyStrategies(
      prevTeam,
      this.memberName,
      this.enemyName,
      frozenSteps
    );

    expect(prevTeam).toStrictEqual(prevSnapshot);
    expect(nextTeam).not.toBe(prevTeam);
    expect(nextTeam.strategies).not.toBe(prevTeam.strategies);
    expect(nextTeam.members).toBe(prevTeam.members);
    expect(nextTeam.enemyPools).toBe(prevTeam.enemyPools);

    let enemyMap = model.strategies.get(this.memberName);
    if (!enemyMap) {
      enemyMap = new Map<string, StrategyStep[]>();
      model.strategies.set(this.memberName, enemyMap);
    }
    enemyMap.set(this.enemyName, frozenSteps);

    assertStrategiesMatchModel(nextTeam, model.strategies);

    real.team = deepFreeze(nextTeam);
  }

  toString = () =>
    `updateStrategies(${this.memberName}, ${this.enemyName}, ${this.steps.length})`;
}

class UpdateMemberCommand implements TeamCommand {
  constructor(
    readonly slotIndex: number,
    readonly member: TeamMember
  ) {}

  check = () => true;

  run(_model: ReferenceModel, real: ReferenceModel): void {
    const prevTeam = real.team;
    const prevSnapshot = structuredClone(prevTeam);
    const frozenMember = deepFreeze(structuredClone(this.member));

    const nextTeam = updateTeamMemberAt(prevTeam, this.slotIndex, frozenMember);

    expect(prevTeam).toStrictEqual(prevSnapshot);
    expect(nextTeam).not.toBe(prevTeam);
    expect(nextTeam.members).not.toBe(prevTeam.members);
    expect(nextTeam.members.length).toBe(prevTeam.members.length);
    expect(nextTeam.members[this.slotIndex]).toStrictEqual(frozenMember);
    expect(nextTeam.enemyPools).toBe(prevTeam.enemyPools);
    expect(nextTeam.strategies).toBe(prevTeam.strategies);

    real.team = deepFreeze(nextTeam);
  }

  toString = () => `updateMember(${this.slotIndex}, ${this.member.name})`;
}

const modelCommandsArb = fc.commands(
  [
    fc
      .tuple(memberNameArb, pokemonNameArb)
      .map(
        ([memberName, pokemonName]) =>
          new AddEnemyCommand(memberName, pokemonName)
      ),
    fc
      .tuple(memberNameArb, pokemonNameArb)
      .map(
        ([memberName, pokemonName]) =>
          new RemoveEnemyCommand(memberName, pokemonName)
      ),
    fc
      .tuple(
        memberNameArb,
        pokemonNameArb,
        fc.array(strategyStepArb, { maxLength: 3 })
      )
      .map(
        ([memberName, enemyName, steps]) =>
          new UpdateStrategiesCommand(memberName, enemyName, steps)
      ),
    fc
      .tuple(fc.integer({ min: 0, max: 5 }), teamMemberArb)
      .map(([slotIndex, member]) => new UpdateMemberCommand(slotIndex, member)),
  ],
  { maxCommands: 40 }
);

describe("Team Editor State Fuzzer", () => {
  it("verifies getEnemyStrategies and calculateRegionCoveragePercent across random action sequences", () => {
    fc.assert(
      fc.property(
        initialTeamArb,
        fc.array(teamEditorActionArb, { minLength: 1, maxLength: 50 }),
        (initialTeam, actions) => {
          const state: Team = deepFreeze(structuredClone(initialTeam));
          const snapshot = structuredClone(state);

          for (const action of actions) {
            switch (action.type) {
              case "GET_STRATEGIES": {
                const targetTeam = action.teamIsNull ? null : state;
                const result = getEnemyStrategies(
                  targetTeam,
                  action.memberName,
                  action.enemyName
                );

                expect(Array.isArray(result)).toBe(true);
                if (
                  !targetTeam ||
                  !action.memberName ||
                  !action.enemyName ||
                  typeof action.enemyName !== "string"
                ) {
                  expect(result).toStrictEqual([]);
                } else {
                  expect(result).toStrictEqual(
                    targetTeam.strategies?.[action.memberName]?.[
                      action.enemyName
                    ] ?? []
                  );
                }
                expect(state).toStrictEqual(snapshot);
                break;
              }
              case "CALC_COVERAGE": {
                const percent = calculateRegionCoveragePercent(
                  action.region,
                  eliteFourMembers,
                  state.strategies
                );

                expect(Number.isInteger(percent)).toBe(true);
                expect(percent).toBeGreaterThanOrEqual(0);
                expect(percent).toBeLessThanOrEqual(100);

                const regionMembers = eliteFourMembers.filter(
                  (m) => m.region === action.region
                );
                if (regionMembers.length === 0) {
                  expect(percent).toBe(0);
                }

                expect(state).toStrictEqual(snapshot);
                break;
              }
            }
          }
        }
      ),
      { seed: FUZZ_SEED, numRuns: FUZZ_RUNS }
    );
  });

  it("matches the stateful reference model under fc.modelRun", () => {
    fc.assert(
      fc.property(initialTeamArb, modelCommandsArb, (initialTeam, cmds) => {
        const model = createModelFromTeam(initialTeam);
        const real = createModelFromTeam(initialTeam);
        fc.modelRun(() => ({ model, real }), cmds);
      }),
      { seed: FUZZ_SEED, numRuns: FUZZ_RUNS }
    );
  });

  it("returns empty arrays for null or numeric getEnemyStrategies inputs and 0% for empty regions", () => {
    fc.assert(
      fc.property(
        initialTeamArb,
        fc.option(memberNameArb, { nil: null }),
        fc.oneof(fc.constant(null), fc.constant(""), fc.integer(), fc.double()),
        fc.constantFrom(...UNKNOWN_REGIONS),
        (team, memberName, invalidEnemyName, emptyRegion) => {
          expect(getEnemyStrategies(null, memberName, "Garchomp")).toEqual([]);
          expect(getEnemyStrategies(team, null, "Garchomp")).toEqual([]);
          expect(getEnemyStrategies(team, "", "Garchomp")).toEqual([]);
          expect(
            getEnemyStrategies(team, memberName, invalidEnemyName)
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
