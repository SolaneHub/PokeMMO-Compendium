import { expect, test } from "@playwright/test";

import {
  assertNoHorizontalOverflow,
  assertNoRuntimeErrors,
  setupNetworkStubs,
} from "./fixtures/firestoreStub";

const TEST_USER = {
  uid: "stub-user-1",
  email: "trainer@example.com",
  displayName: "Test Trainer",
};

test.describe("Authenticated My Teams Flows", () => {
  test.afterEach(async ({ page }) => {
    assertNoRuntimeErrors(page);
  });

  test("anonymous access to /my-teams redirects to /login", async ({
    page,
  }) => {
    await setupNetworkStubs(page);

    await page.goto("/my-teams");
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole("button", { name: /Google/i })).toBeVisible();
    await assertNoHorizontalOverflow(page);
  });

  test("authenticated access to /my-teams displays stubbed team list and opens /my-teams/:id", async ({
    page,
  }) => {
    await setupNetworkStubs(page, { authenticatedUser: TEST_USER });

    await page.goto("/my-teams");
    await expect(page.getByRole("heading", { name: "My Teams" })).toBeVisible();
    await expect(page.getByText("Kanto Budget Team")).toBeVisible();
    await assertNoHorizontalOverflow(page);

    await page
      .getByRole("button", { name: "Edit strategies for Kanto Budget Team" })
      .click();

    await expect(page).toHaveURL(/\/my-teams\/team-kanto-1$/);
    await expect(page.locator("#team-name-input")).toHaveValue(
      "Kanto Budget Team"
    );
    await assertNoHorizontalOverflow(page);
  });

  test("editing team name in /my-teams/:id and clicking Save shows save confirmation", async ({
    page,
  }) => {
    await setupNetworkStubs(page, { authenticatedUser: TEST_USER });

    await page.goto("/my-teams/team-kanto-1");

    const nameInput = page.locator("#team-name-input");
    await expect(nameInput).toHaveValue("Kanto Budget Team");
    await assertNoHorizontalOverflow(page);

    await nameInput.fill("Kanto Updated Team");
    await expect(nameInput).toHaveValue("Kanto Updated Team");

    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByText("Team saved successfully!")).toBeVisible();
    await assertNoHorizontalOverflow(page);
  });
});
