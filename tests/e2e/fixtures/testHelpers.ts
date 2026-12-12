import { expect, type Page } from "@playwright/test";

const pageErrorsMap = new WeakMap<Page, string[]>();
const consoleErrorsMap = new WeakMap<Page, string[]>();

const MOCK_POKEMON_SUMMARY = [
  {
    id: 1,
    dexId: 1,
    name: "Bulbasaur",
    types: ["Grass", "Poison"],
    obtainable: true,
    expType: "Medium Slow",
    catchRate: 45,
    genderRatio: 31,
    height: 7,
    weight: 69,
    eggGroups: ["Monster", "Grass"],
    abilities: { main: ["Overgrow"], hidden: "Chlorophyll" },
    baseStats: { hp: 45, atk: 49, def: 49, spa: 65, spd: 65, spe: 45 },
    yields: {
      exp: 64,
      evHp: 0,
      evAtk: 0,
      evDef: 0,
      evSpa: 1,
      evSpd: 0,
      evSpe: 0,
    },
    tiers: ["LC"],
    heldItems: [],
    evolutions: [],
    moves: [],
    locations: [],
  },
  {
    id: 25,
    dexId: 25,
    name: "Pikachu",
    types: ["Electric"],
    obtainable: true,
    expType: "Medium Fast",
    catchRate: 190,
    genderRatio: 127,
    height: 4,
    weight: 60,
    eggGroups: ["Field", "Fairy"],
    abilities: { main: ["Static"], hidden: "Lightning Rod" },
    baseStats: { hp: 35, atk: 55, def: 40, spa: 50, spd: 50, spe: 90 },
    yields: {
      exp: 112,
      evHp: 0,
      evAtk: 0,
      evDef: 0,
      evSpa: 0,
      evSpd: 0,
      evSpe: 2,
    },
    tiers: ["NU"],
    heldItems: [],
    evolutions: [],
    moves: [],
    locations: [],
  },
];

const MOCK_MOVES = [
  {
    id: 85,
    name: "Thunderbolt",
    type: "Electric",
    category: "Special",
    power: 90,
    accuracy: 100,
    pp: 15,
    priority: 0,
    trueDamage: false,
  },
];

const MOCK_TEAMS = [
  {
    id: "kanto-budget",
    name: "Kanto Budget Team",
    region: "Kanto",
    status: "approved",
    isPublic: true,
    members: [
      {
        name: "Pikachu",
        item: "Light Ball",
        ability: "Static",
        nature: "Timid",
        evs: "252 SpA / 4 SpD / 252 Spe",
        ivs: "31/0/31/31/31/31",
        moves: ["Thunderbolt"],
      },
      null,
      null,
      null,
      null,
      null,
    ],
    enemyPools: {
      Lorelei: ["Pikachu"],
    },
    strategies: {
      Lorelei: {
        Pikachu: [
          {
            id: "step-1",
            type: "main",
            player: "Lead with Pikachu and use Thunderbolt.",
            variations: [],
          },
        ],
      },
    },
  },
];

export async function setupNetworkStubs(
  page: Page,
  options?: { failPokedex?: boolean }
) {
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  pageErrorsMap.set(page, pageErrors);
  consoleErrorsMap.set(page, consoleErrors);

  page.on("pageerror", (err) => {
    pageErrors.push(err.message);
  });

  page.on("console", (msg) => {
    if (msg.type() === "error") {
      consoleErrors.push(msg.text());
    }
  });

  await page.route("**/data/pokedex-summary.json", async (route) => {
    if (options?.failPokedex) {
      await route.fulfill({ status: 500, body: "Internal Server Error" });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(MOCK_POKEMON_SUMMARY),
    });
  });

  await page.route("**/data/pokemon/*.json", async (route) => {
    const url = route.request().url();
    const match = url.match(/\/pokemon\/(\d+)\.json/);
    const id = match ? Number(match[1]) : 25;
    const found =
      MOCK_POKEMON_SUMMARY.find((p) => p.id === id) ?? MOCK_POKEMON_SUMMARY[1];
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(found),
    });
  });

  await page.route("**/data/moves.json", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(MOCK_MOVES),
    });
  });

  await page.route("**/data/eliteFourTeams.json", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(MOCK_TEAMS),
    });
  });
}

export function getPageErrors(page: Page): string[] {
  return pageErrorsMap.get(page) ?? [];
}

export function assertNoRuntimeErrors(page: Page) {
  expect(getPageErrors(page)).toEqual([]);
}

export async function assertNoHorizontalOverflow(page: Page) {
  const hasOverflow = await page.evaluate(() => {
    return (
      document.documentElement.scrollWidth >
      document.documentElement.clientWidth
    );
  });
  expect(hasOverflow).toBe(false);
}
