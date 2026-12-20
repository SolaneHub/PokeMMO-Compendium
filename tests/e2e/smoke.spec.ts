import { expect, test } from "@playwright/test";

import {
  assertNoHorizontalOverflow,
  assertNoRuntimeErrors,
  attachErrorListeners,
} from "./fixtures/testHelpers";

test.describe("Smoke Suite", () => {
  test.beforeEach(({ page }) => {
    attachErrorListeners(page);
  });

  test.afterEach(({ page }) => {
    assertNoRuntimeErrors(page);
  });

  test("navigates from Home to main routes without crashes or horizontal overflow", async ({
    page,
  }) => {
    await page.goto("./");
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

    await navigateViaSidebar("Pokédex", /\/pokedex$/u);
    await expect(page.getByRole("heading", { name: "Pokédex" })).toBeVisible();

    await navigateViaSidebar("Breeding", /\/breeding$/u);
    await expect(
      page.getByRole("heading", { name: "Breeding Planner" })
    ).toBeVisible();

    await navigateViaSidebar("Catch Calculator", /\/catch-calculator$/u);
    await expect(
      page.getByRole("heading", { name: "Catch Calculator" })
    ).toBeVisible();
  });

  test("/catch-calculator selects parameters and displays catch probability", async ({
    page,
  }) => {
    await page.goto("./catch-calculator");
    await expect(
      page.getByRole("heading", { name: "Catch Calculator" })
    ).toBeVisible();

    const searchInput = page.getByLabel("Search Pokémon");
    await searchInput.click();
    await searchInput.fill("Pikachu");
    await page.getByRole("button", { name: /Pikachu/iu }).click();

    await page.getByRole("button", { name: "Asleep", exact: true }).click();

    const probabilityText = page.locator("text=/\\d+\\.\\d+%/").first();
    await expect(probabilityText).toBeVisible();
    const textContent = await probabilityText.textContent();
    expect(textContent).toMatch(/^\d+\.\d+%$/u);
  });

  test("/breeding selects 6 IV + Nature Breeding and clicks a tree node without console errors or overflow", async ({
    page,
  }) => {
    await page.goto("./breeding");
    await expect(
      page.getByRole("heading", { name: "Breeding Planner" })
    ).toBeVisible();

    await page.getByRole("button", { name: "6 IV" }).click();
    await page.getByRole("button", { name: /Nature Breeding/iu }).click();

    await expect(page.getByText("Breeding Tree")).toBeVisible();
    await expect(
      page.getByText("Select nodes to highlight path")
    ).toBeVisible();

    const firstTreeNode = page
      .getByRole("button", { name: /Breeding node row 1 column 1/iu })
      .first();
    await expect(firstTreeNode).toBeVisible();
    await firstTreeNode.click();
    await expect(firstTreeNode).toHaveAttribute("aria-pressed", "true");

    await assertNoHorizontalOverflow(page);
  });

  test("/pokedex loads real summary, filters by search, and opens summary modal", async ({
    page,
  }) => {
    await page.goto("./pokedex");
    await expect(
      page.getByRole("button", { name: /Bulbasaur/iu })
    ).toBeVisible();
    await expect(page.getByRole("button", { name: /Pikachu/iu })).toBeVisible();

    const searchInput = page.getByLabel("Search Pokémon");
    await searchInput.fill("Pikachu");

    await expect(page.getByRole("button", { name: /Pikachu/iu })).toBeVisible();
    await expect(page.getByRole("button", { name: /Bulbasaur/iu })).toHaveCount(
      0
    );

    await page.getByRole("button", { name: /Pikachu/iu }).click();

    const dialog = page.locator("dialog[open]");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText("Pikachu")).toBeVisible();
  });
});
