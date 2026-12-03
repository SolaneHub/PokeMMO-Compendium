import { expect, type Page, test } from "@playwright/test";

interface MockPokemon {
  id: number;
  dexId: number;
  name: string;
  types: string[];
  obtainable: boolean;
  expType: string;
  catchRate: number;
  genderRatio: number;
  height: number;
  weight: number;
  eggGroups: string[];
  abilities: { main: string[]; hidden: string | null };
  baseStats: {
    hp: number;
    atk: number;
    def: number;
    spa: number;
    spd: number;
    spe: number;
  };
  yields: {
    exp: number;
    evHp: number;
    evAtk: number;
    evDef: number;
    evSpa: number;
    evSpd: number;
    evSpe: number;
  };
  tiers: string[];
  heldItems: { id: number; name: string }[];
  evolutions: {
    id: number;
    name: string;
    type: string;
    val: number;
    itemName?: string;
  }[];
  moves: {
    id: number;
    name: string;
    learnMethod: string;
    level?: number;
  }[];
  locations: unknown[];
}

const MOCK_POKEMON: MockPokemon[] = [
  {
    id: 1,
    dexId: 1,
    name: "Bulbasaur",
    types: ["Grass", "Poison"],
    obtainable: true,
    expType: "Medium Slow",
    catchRate: 45,
    genderRatio: 31,
    height: 0.7,
    weight: 6.9,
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
    id: 4,
    dexId: 4,
    name: "Charmander",
    types: ["Fire"],
    obtainable: true,
    expType: "Medium Slow",
    catchRate: 45,
    genderRatio: 31,
    height: 0.6,
    weight: 8.5,
    eggGroups: ["Monster", "Dragon"],
    abilities: { main: ["Blaze"], hidden: "Solar Power" },
    baseStats: { hp: 39, atk: 52, def: 43, spa: 60, spd: 50, spe: 65 },
    yields: {
      exp: 62,
      evHp: 0,
      evAtk: 0,
      evDef: 0,
      evSpa: 0,
      evSpd: 0,
      evSpe: 1,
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
    height: 0.4,
    weight: 6.0,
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

type FirestoreValue =
  | { nullValue: null }
  | { booleanValue: boolean }
  | { integerValue: string }
  | { doubleValue: number }
  | { stringValue: string }
  | { arrayValue: { values?: FirestoreValue[] } }
  | { mapValue: { fields?: Record<string, FirestoreValue> } };

function toFirestoreValue(value: unknown): FirestoreValue {
  if (value === null || value === undefined) {
    return { nullValue: null };
  }
  if (typeof value === "boolean") {
    return { booleanValue: value };
  }
  if (typeof value === "number") {
    return Number.isInteger(value)
      ? { integerValue: String(value) }
      : { doubleValue: value };
  }
  if (typeof value === "string") {
    return { stringValue: value };
  }
  if (Array.isArray(value)) {
    return {
      arrayValue:
        value.length > 0 ? { values: value.map(toFirestoreValue) } : {},
    };
  }
  if (typeof value === "object") {
    const fields: Record<string, FirestoreValue> = {};
    for (const [k, v] of Object.entries(value)) {
      if (v !== undefined) {
        fields[k] = toFirestoreValue(v);
      }
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(value) };
}

function toFirestoreDoc(
  fullDocName: string,
  data: Record<string, unknown>
): Record<string, unknown> {
  const fields: Record<string, FirestoreValue> = {};
  for (const [k, v] of Object.entries(data)) {
    if (v !== undefined) {
      fields[k] = toFirestoreValue(v);
    }
  }
  return {
    name: fullDocName,
    fields,
    createTime: "2026-01-01T00:00:00Z",
    updateTime: "2026-01-01T00:00:00Z",
  };
}

const pageErrorsMap = new WeakMap<Page, string[]>();

async function setupNetworkStubs(page: Page): Promise<void> {
  const errors: string[] = [];
  pageErrorsMap.set(page, errors);

  page.on("pageerror", (err) => {
    errors.push(`pageerror: ${err.message}`);
  });
  page.on("console", (msg) => {
    if (msg.type() === "error") {
      errors.push(`console.error: ${msg.text()}`);
    }
  });

  await page.route("**/firestore.googleapis.com/**", async (route) => {
    const request = route.request();
    const url = request.url();

    const resolveDocData = (
      docPath: string
    ): Record<string, unknown> | null => {
      if (docPath.endsWith("/documents/pokedex/_summary")) {
        return { pokemonList: MOCK_POKEMON };
      }
      if (docPath.endsWith("/documents/moves/_summary")) {
        return { moves: [] };
      }
      const pokemonMatch = /\/documents\/pokedex\/([^/?]+)$/.exec(docPath);
      if (pokemonMatch?.[1]) {
        const numericId = Number.parseInt(pokemonMatch[1], 10);
        const found =
          MOCK_POKEMON.find((p) => p.id === numericId) ?? MOCK_POKEMON[0];
        return found ? { ...found } : null;
      }
      return null;
    };

    if (url.includes(":batchGet")) {
      const body = request.postDataJSON() as { documents?: string[] } | null;
      const requestedDocs = body?.documents ?? [];
      const responseItems = requestedDocs.map((fullDocName) => {
        const docData = resolveDocData(fullDocName);
        if (docData) {
          return {
            found: toFirestoreDoc(fullDocName, docData),
            readTime: "2026-01-01T00:00:00Z",
          };
        }
        return {
          missing: fullDocName,
          readTime: "2026-01-01T00:00:00Z",
        };
      });

      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(responseItems),
      });
      return;
    }

    if (url.includes(":runQuery")) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([]),
      });
      return;
    }

    const docData = resolveDocData(url);
    if (docData) {
      const projectPathMatch = /\/v1\/(projects\/[^?]+)/.exec(url);
      const fullDocName =
        projectPathMatch?.[1] ??
        "projects/pokemmo-compendium/databases/(default)/documents/pokedex/_summary";
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(toFirestoreDoc(fullDocName, docData)),
      });
      return;
    }

    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ documents: [] }),
    });
  });

  await page.route("**/identitytoolkit.googleapis.com/**", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({}),
    });
  });

  await page.route("**/securetoken.googleapis.com/**", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({}),
    });
  });

  await page.route("https://raw.githubusercontent.com/**", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "image/svg+xml",
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>',
    });
  });
}

async function assertNoHorizontalOverflow(page: Page): Promise<void> {
  const hasOverflow = await page.evaluate(() => {
    return (
      document.documentElement.scrollWidth >
      document.documentElement.clientWidth
    );
  });
  expect(hasOverflow).toBe(false);
}

test.describe("Smoke Suite", () => {
  test.beforeEach(async ({ page }) => {
    await setupNetworkStubs(page);
  });

  test.afterEach(async ({ page }) => {
    const errors = pageErrorsMap.get(page) ?? [];
    expect(errors, `Unexpected runtime errors: ${errors.join("; ")}`).toEqual(
      []
    );
  });

  test("navigates from Home to main routes without crashes or horizontal overflow", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: "Tools & Guides" })
    ).toBeVisible();
    await assertNoHorizontalOverflow(page);

    const isMobile = (page.viewportSize()?.width ?? 1280) < 1024;
    const navigateViaSidebar = async (label: string, expectedUrl: RegExp) => {
      if (isMobile) {
        await page.locator("header button").first().click();
      }
      await page.locator("aside").getByRole("link", { name: label }).click();
      await expect(page).toHaveURL(expectedUrl);
      await assertNoHorizontalOverflow(page);
    };

    await navigateViaSidebar("Pokédex", /\/pokedex$/);
    await expect(page.getByRole("heading", { name: "Pokédex" })).toBeVisible();

    await navigateViaSidebar("Breeding", /\/breeding$/);
    await expect(
      page.getByRole("heading", { name: "Breeding Planner" })
    ).toBeVisible();

    await navigateViaSidebar("Catch Calculator", /\/catch-calculator$/);
    await expect(
      page.getByRole("heading", { name: "Catch Calculator" })
    ).toBeVisible();
  });

  test("/catch-calculator selects parameters and displays catch probability", async ({
    page,
  }) => {
    await page.goto("/catch-calculator");
    await expect(
      page.getByRole("heading", { name: "Catch Calculator" })
    ).toBeVisible();

    const searchInput = page.locator("#pokemon-search");
    await searchInput.click();
    await searchInput.fill("Pikachu");
    await page.getByRole("button", { name: /Pikachu/i }).click();

    await page.getByRole("button", { name: "Asleep", exact: true }).click();

    const probabilityText = page.locator("text=/\\d+\\.\\d+%/").first();
    await expect(probabilityText).toBeVisible();
    const textContent = await probabilityText.textContent();
    expect(textContent).toMatch(/^\d+\.\d+%$/);
  });

  test("/breeding selects IV count and renders the breeding tree", async ({
    page,
  }) => {
    await page.goto("/breeding");
    await expect(
      page.getByRole("heading", { name: "Breeding Planner" })
    ).toBeVisible();

    await page.getByRole("button", { name: "4 IV" }).click();
    await page.getByRole("button", { name: /Nature Breeding/i }).click();

    await expect(page.getByText("Breeding Tree")).toBeVisible();
    await expect(
      page.getByText("Select nodes to highlight path")
    ).toBeVisible();
  });

  test("/pokedex loads mocked _summary, filters by search, and opens summary modal", async ({
    page,
  }) => {
    await page.goto("/pokedex");
    await expect(
      page.getByRole("button", { name: /Bulbasaur/i })
    ).toBeVisible();
    await expect(page.getByRole("button", { name: /Pikachu/i })).toBeVisible();

    const searchInput = page.getByLabel("Search Pokémon");
    await searchInput.fill("Pikachu");

    await expect(page.getByRole("button", { name: /Pikachu/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /Bulbasaur/i })).toHaveCount(
      0
    );

    await page.getByRole("button", { name: /Pikachu/i }).click();

    const dialog = page.locator("dialog[open]");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText("Pikachu")).toBeVisible();
  });
});
