import { expect, test } from "@playwright/test";

import {
  assertNoHorizontalOverflow,
  assertNoRuntimeErrors,
  attachErrorListeners,
  stubNetworkError,
} from "./fixtures/testHelpers";

test.describe("Core User Flows", () => {
  test.beforeEach(({ page }) => {
    attachErrorListeners(page);
  });

  test.afterEach(({ page }) => {
    assertNoRuntimeErrors(page);
  });

  test("/elite-four selects team, region, member and opens public team strategy without overflow", async ({
    page,
  }) => {
    await page.goto("./elite-four");
    await expect(
      page.getByRole("heading", { name: "Elite Four Strategy" })
    ).toBeVisible();
    await assertNoHorizontalOverflow(page);

    await page.getByRole("button", { name: "Burning Fist" }).click();
    await expect(
      page.getByRole("button", { name: "Kanto", exact: true })
    ).toBeVisible();

    await page.getByRole("button", { name: "Kanto", exact: true }).click();
    await expect(page.getByRole("button", { name: /Lorelei/iu })).toBeVisible();

    await page.getByRole("button", { name: /Lorelei/iu }).click();
    await expect(
      page.getByRole("button", { name: /Nidoking/iu })
    ).toBeVisible();

    await page.getByRole("button", { name: /Nidoking/iu }).click();

    const dialog = page.locator("dialog[open]");
    await expect(dialog).toBeVisible();
    await expect(
      dialog.getByRole("heading", { name: "Nidoking" })
    ).toBeVisible();
    await expect(dialog.getByText(/Stealth Rock/iu).first()).toBeVisible();
    await assertNoHorizontalOverflow(page);
  });

  test("navigates and exercises /boss-fights, /raids, /pickup, /trainer-rerun, and /super-trainers", async ({
    page,
  }) => {
    await page.goto("./boss-fights");
    await expect(
      page.getByRole("heading", { name: "Boss Fights Strategies" })
    ).toBeVisible();
    await assertNoHorizontalOverflow(page);

    const bossCard = page.getByRole("button", { name: /Ho-Oh/iu }).first();
    await expect(bossCard).toBeVisible();
    await bossCard.click();

    const bossDialog = page.locator("dialog[open]");
    await expect(bossDialog).toBeVisible();
    await expect(
      bossDialog.getByRole("heading", { name: "Ho-Oh" })
    ).toBeVisible();
    await expect(bossDialog.getByText(/Ancient Power/iu).first()).toBeVisible();
    await bossDialog.getByRole("button", { name: "Close modal" }).click();
    await expect(page.locator("dialog[open]")).toHaveCount(0);
    await assertNoHorizontalOverflow(page);

    await page.goto("./raids");
    await expect(
      page.getByRole("heading", { name: "Raid Strategies" })
    ).toBeVisible();
    await assertNoHorizontalOverflow(page);

    await page.getByRole("button", { name: "4★" }).click();
    const raidCard = page.getByRole("button", { name: /Absol/iu }).first();
    await expect(raidCard).toBeVisible();
    await raidCard.click();

    const raidDialog = page.locator("dialog[open]");
    await expect(raidDialog).toBeVisible();
    await expect(
      raidDialog.getByRole("heading", { name: "Absol" })
    ).toBeVisible();
    await raidDialog.getByRole("button", { name: "Close modal" }).click();
    await expect(page.locator("dialog[open]")).toHaveCount(0);
    await assertNoHorizontalOverflow(page);

    await page.goto("./pickup");
    await expect(
      page.getByRole("heading", { name: "Pickup Guide" })
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: /Region:\s*Kanto/iu })
    ).toBeVisible();
    await expect(page.getByText("Leftovers").first()).toBeVisible();
    await assertNoHorizontalOverflow(page);

    await page.getByRole("button", { name: "Show Pickup Pokémon" }).click();

    const pickupDialog = page.getByRole("dialog");
    await expect(pickupDialog).toBeVisible();
    await expect(
      pickupDialog.getByRole("heading", { name: "Pickup Pokémon Build" })
    ).toBeVisible();
    await expect(pickupDialog.getByText("Teddiursa")).toBeVisible();
    await expect(
      pickupDialog.getByText("Choice Specs or Choice Band")
    ).toBeVisible();
    await expect(pickupDialog.getByText("Meowth")).toBeVisible();
    await expect(pickupDialog.getByText("Pay Day").first()).toBeVisible();
    await assertNoHorizontalOverflow(page);

    await pickupDialog.getByRole("button", { name: "Close modal" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await assertNoHorizontalOverflow(page);

    await page.goto("./trainer-rerun");
    await expect(
      page.getByRole("heading", { name: "Trainer Rerun Guide" })
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Requirements" })
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Trainer Routes" })
    ).toBeVisible();
    await expect(page.getByRole("heading", { name: /Unova/iu })).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Route 9 Shopping Mall" })
    ).toBeVisible();
    await expect(page.getByText(/Socialite Marian/iu)).toBeVisible();

    const lastRouteHeading = page
      .getByRole("heading", { name: "Route 210" })
      .last();
    await lastRouteHeading.scrollIntoViewIfNeeded();
    await expect(lastRouteHeading).toBeVisible();
    await expect(page.getByText(/Double Team Zac & Jen/iu)).toBeVisible();
    await assertNoHorizontalOverflow(page);

    await page.goto("./super-trainers");
    await expect(
      page.getByRole("heading", { name: "Super Trainers Strategies" })
    ).toBeVisible();
    await expect(page.getByRole("heading", { name: "Red" })).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Pokémon for Skunkrow" })
    ).toHaveCount(0);
    await assertNoHorizontalOverflow(page);

    await page.getByRole("button", { name: "Skunkrow", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "Pokémon for Skunkrow" })
    ).toBeVisible();

    const superTrainerCard = page
      .getByRole("button", { name: /Blastoise/iu })
      .first();
    await expect(superTrainerCard).toBeVisible();
    await superTrainerCard.click();

    const superTrainerDialog = page.getByRole("dialog");
    await expect(superTrainerDialog).toBeVisible();
    await expect(
      superTrainerDialog.getByRole("heading", { name: "Blastoise" })
    ).toBeVisible();
    await expect(
      superTrainerDialog.getByText(/Use Sucker Punch/iu).first()
    ).toBeVisible();
    await assertNoHorizontalOverflow(page);

    await superTrainerDialog
      .getByRole("button", { name: /2nd Pokémon/iu })
      .click();
    await superTrainerDialog
      .getByRole("button", { name: /Charizard/iu })
      .click();
    await expect(
      superTrainerDialog.getByText(/Use Protect, use Sucker Punch/iu)
    ).toBeVisible();
    await superTrainerDialog
      .getByRole("button", { name: "Back", exact: true })
      .click();
    await expect(
      superTrainerDialog.getByRole("button", { name: /Charizard/iu })
    ).toBeVisible();

    await superTrainerDialog
      .getByRole("button", { name: "Close modal" })
      .click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await assertNoHorizontalOverflow(page);
  });

  test("redirects /my-teams to / in production build", async ({ page }) => {
    await page.goto("./my-teams");
    await expect(page).toHaveURL(/\/$/u);
    await expect(
      page.getByRole("heading", { name: "Tools & Guides" })
    ).toBeVisible();
    await assertNoHorizontalOverflow(page);
  });

  test("loads deep-linked ./pokedex directly without 404 or asset errors", async ({
    page,
    baseURL,
  }) => {
    const { origin } = new URL(baseURL ?? "http://127.0.0.1:4173/");
    const failedLocalRequests: string[] = [];
    const errorLocalResponses: string[] = [];

    page.on("requestfailed", (req) => {
      if (req.url().startsWith(origin)) {
        failedLocalRequests.push(`${req.method()} ${req.url()}`);
      }
    });

    page.on("response", (res) => {
      if (res.url().startsWith(origin) && res.status() >= 400) {
        errorLocalResponses.push(`${res.status()} ${res.url()}`);
      }
    });

    const response = await page.goto("./pokedex");
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { name: "Pokédex" })).toBeVisible();
    await expect(
      page.getByRole("button", { name: /Bulbasaur/iu })
    ).toBeVisible();
    await assertNoHorizontalOverflow(page);

    const fallbackStatus = baseURL?.includes("/PokeMMO-Compendium/")
      ? (await page.request.get("./404.html")).status()
      : 200;
    expect(fallbackStatus).toBe(200);

    expect(failedLocalRequests).toEqual([]);
    expect(errorLocalResponses).toEqual([]);
  });
});

test.describe("Network Error Resilience", () => {
  test("handles HTTP 500 on pokedex fetch without unhandled crash and recovers via Retry", async ({
    page,
  }) => {
    attachErrorListeners(page);
    await stubNetworkError(page, "**/data/pokedex-summary.json", 500);

    await page.goto("./pokedex");
    await expect(page.getByRole("heading", { name: "Pokédex" })).toBeVisible();
    await expect(page.getByRole("alert")).toBeVisible();
    await expect(page.getByText("No Pokémon found.")).toHaveCount(0);

    const searchInput = page.getByLabel("Search Pokémon");
    await expect(searchInput).toBeEnabled();
    await searchInput.fill("Pikachu");
    await expect(searchInput).toHaveValue("Pikachu");

    await page.unroute("**/data/pokedex-summary.json");
    await page.getByRole("button", { name: "Retry" }).click();

    await expect(page.getByRole("alert")).toHaveCount(0);
    await expect(page.getByRole("button", { name: /Pikachu/iu })).toBeVisible();

    await expect(page.getByText(/Something went wrong/iu)).toHaveCount(0);
    await assertNoHorizontalOverflow(page);
    assertNoRuntimeErrors(page, {
      allowConsoleErrors: [
        /500|Internal Server Error|Failed to load resource.*500/iu,
      ],
    });
  });

  test("handles HTTP 500 on /elite-four teams index and member strategy fetches with Retry recovery", async ({
    page,
  }) => {
    attachErrorListeners(page);
    await stubNetworkError(page, "**/data/teams/index.json", 500);

    await page.goto("./elite-four");
    await expect(
      page.getByRole("heading", { name: "Elite Four Strategy" })
    ).toBeVisible();
    await expect(page.getByRole("alert")).toBeVisible();
    await expect(page.getByRole("alert")).toContainText(
      /Failed to load community strategies/iu
    );
    await expect(page.getByText(/Something went wrong/iu)).toHaveCount(0);
    await assertNoHorizontalOverflow(page);

    await page.unroute("**/data/teams/index.json");
    await page.getByRole("button", { name: "Retry" }).click();

    await expect(page.getByRole("alert")).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Burning Fist" })
    ).toBeVisible();

    await stubNetworkError(page, "**/data/teams/*/*/*.json", 500);

    await page.getByRole("button", { name: "Burning Fist" }).click();
    await expect(
      page.getByRole("button", { name: "Kanto", exact: true })
    ).toBeVisible();

    await page.getByRole("button", { name: "Kanto", exact: true }).click();
    await expect(page.getByRole("button", { name: /Lorelei/iu })).toBeVisible();

    await page.getByRole("button", { name: /Lorelei/iu }).click();
    await expect(page.getByRole("alert")).toBeVisible();
    await expect(page.getByRole("alert")).toContainText(
      /Failed to load strategies for Lorelei/iu
    );
    await expect(page.getByText(/Something went wrong/iu)).toHaveCount(0);
    await assertNoHorizontalOverflow(page);

    await page.unroute("**/data/teams/*/*/*.json");
    await page.getByRole("button", { name: "Retry" }).click();

    await expect(page.getByRole("alert")).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: /Nidoking/iu })
    ).toBeVisible();
    await page.getByRole("button", { name: /Nidoking/iu }).click();

    const dialog = page.locator("dialog[open]");
    await expect(dialog).toBeVisible();
    await expect(
      dialog.getByRole("heading", { name: "Nidoking" })
    ).toBeVisible();
    await expect(dialog.getByText(/Stealth Rock/iu).first()).toBeVisible();

    await expect(page.getByText(/Something went wrong/iu)).toHaveCount(0);
    await assertNoHorizontalOverflow(page);
    assertNoRuntimeErrors(page, {
      allowConsoleErrors: [
        /500|Internal Server Error|Failed to load resource.*500/iu,
      ],
    });
  });
});
