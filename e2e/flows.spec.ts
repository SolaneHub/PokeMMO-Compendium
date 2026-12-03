import { expect, test } from "@playwright/test";

import {
  assertNoHorizontalOverflow,
  assertNoRuntimeErrors,
  getPageErrors,
  setupNetworkStubs,
} from "./fixtures/firestoreStub";

test.describe("Core User Flows", () => {
  test.beforeEach(async ({ page }) => {
    await setupNetworkStubs(page);
  });

  test.afterEach(async ({ page }) => {
    assertNoRuntimeErrors(page);
  });

  test("/elite-four selects team, region, member and opens public team strategy without overflow", async ({
    page,
  }) => {
    await page.goto("/elite-four");
    await expect(
      page.getByRole("heading", { name: "Elite Four Strategy" })
    ).toBeVisible();
    await assertNoHorizontalOverflow(page);

    await page.getByRole("button", { name: "Kanto Budget Team" }).click();
    await expect(
      page.getByRole("button", { name: "Kanto", exact: true })
    ).toBeVisible();

    await page.getByRole("button", { name: "Kanto", exact: true }).click();
    await expect(page.getByRole("button", { name: /Lorelei/i })).toBeVisible();

    await page.getByRole("button", { name: /Lorelei/i }).click();
    await expect(page.getByRole("button", { name: /Pikachu/i })).toBeVisible();

    await page.getByRole("button", { name: /Pikachu/i }).click();

    const dialog = page.locator("dialog[open]");
    await expect(dialog).toBeVisible();
    await expect(
      dialog.getByRole("heading", { name: "Pikachu" })
    ).toBeVisible();
    await expect(
      dialog.getByText("Lead with Pikachu and use Thunderbolt.")
    ).toBeVisible();
    await assertNoHorizontalOverflow(page);
  });

  test("navigates and renders /boss-fights, /raids, /pickup, and /trainer-rerun", async ({
    page,
  }) => {
    await page.goto("/boss-fights");
    await expect(
      page.getByRole("heading", { name: "Boss Fights Strategies" })
    ).toBeVisible();
    await expect(page.getByText("Cynthia")).toBeVisible();
    await expect(page.getByText("Sinnoh")).toBeVisible();
    await assertNoHorizontalOverflow(page);

    await page.goto("/raids");
    await expect(
      page.getByRole("heading", { name: "Raid Strategies" })
    ).toBeVisible();
    await page.getByRole("button", { name: "5★" }).click();
    await expect(page.getByRole("button", { name: /Pikachu/i })).toBeVisible();
    await assertNoHorizontalOverflow(page);

    await page.goto("/pickup");
    await expect(
      page.getByRole("heading", { name: "Pickup Guide" })
    ).toBeVisible();
    await expect(page.getByText("Route 1")).toBeVisible();
    await expect(page.getByText("Rare Candy")).toBeVisible();
    await assertNoHorizontalOverflow(page);

    await page.goto("/trainer-rerun");
    await expect(
      page.getByRole("heading", { name: "Trainer Rerun Guide" })
    ).toBeVisible();
    await expect(page.getByText("Amulet Coin")).toBeVisible();
    await expect(page.getByText("Route 10")).toBeVisible();
    await assertNoHorizontalOverflow(page);
  });
});

test.describe("Network Error Resilience", () => {
  test("handles HTTP 500 on pokedex fetch without unhandled crash and keeps UI interactive", async ({
    page,
  }) => {
    await setupNetworkStubs(page, { failCollections: ["pokedex"] });

    await page.goto("/pokedex");
    await expect(page.getByRole("heading", { name: "Pokédex" })).toBeVisible();
    await expect(page.getByText("No Pokémon found.")).toBeVisible();

    const searchInput = page.getByLabel("Search Pokémon");
    await expect(searchInput).toBeEnabled();
    await searchInput.fill("Pikachu");
    await expect(searchInput).toHaveValue("Pikachu");

    await expect(page.getByText(/Something went wrong/i)).toHaveCount(0);
    await assertNoHorizontalOverflow(page);
    expect(getPageErrors(page)).toEqual([]);
  });

  test("handles HTTP 500 on boss_fights fetch with controlled error fallback", async ({
    page,
  }) => {
    await setupNetworkStubs(page, { failCollections: ["boss_fights"] });

    await page.goto("/boss-fights");
    await expect(
      page.getByText("Failed to load Boss Fights data.")
    ).toBeVisible();

    await expect(page.getByText(/Something went wrong/i)).toHaveCount(0);
    await assertNoHorizontalOverflow(page);
    expect(getPageErrors(page)).toEqual([]);
  });
});
