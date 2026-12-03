import { expect, test } from "@playwright/test";

import {
  assertNoHorizontalOverflow,
  assertNoRuntimeErrors,
  setupNetworkStubs,
} from "./fixtures/firestoreStub";

const NON_ADMIN_USER = {
  uid: "stub-user-1",
  email: "trainer@example.com",
  displayName: "Regular Trainer",
  isAdmin: false,
};

const ADMIN_USER = {
  uid: "stub-admin-1",
  email: "admin@example.com",
  displayName: "Admin Trainer",
  isAdmin: true,
};

test.describe("Admin Area Flows", () => {
  test.afterEach(async ({ page }) => {
    assertNoRuntimeErrors(page);
  });

  test("anonymous users are redirected out of /admin/dashboard", async ({
    page,
  }) => {
    await setupNetworkStubs(page);

    await page.goto("/admin/dashboard");
    await expect(page).toHaveURL(/\/login$/);
    await expect(
      page.getByRole("heading", { name: "Admin Dashboard" })
    ).toHaveCount(0);
    await assertNoHorizontalOverflow(page);
  });

  test("non-admin users are redirected out of /admin/dashboard", async ({
    page,
  }) => {
    await setupNetworkStubs(page, { authenticatedUser: NON_ADMIN_USER });

    await page.goto("/admin/dashboard");
    await expect(page).toHaveURL(/\/$/);
    await expect(
      page.getByRole("heading", { name: "Admin Dashboard" })
    ).toHaveCount(0);
    await assertNoHorizontalOverflow(page);
  });

  test("admin accesses /admin/dashboard, sees a pending team, and approves it", async ({
    page,
  }) => {
    await setupNetworkStubs(page, { authenticatedUser: ADMIN_USER });

    await page.goto("/admin/dashboard");
    await expect(
      page.getByRole("heading", { name: "Admin Dashboard" })
    ).toBeVisible();
    await expect(page.getByText("Sinnoh Pending Team")).toBeVisible();
    await assertNoHorizontalOverflow(page);

    await page.getByRole("button", { name: "Pending", exact: true }).click();
    await expect(page.getByText("Kanto Budget Team")).toBeHidden();
    await expect(page.getByText("Sinnoh Pending Team")).toBeVisible();

    await page.getByRole("button", { name: "Approve", exact: true }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Approve", exact: true }).click();

    await expect(
      page.getByText(/Team "Sinnoh Pending Team" approv.* successfully\./i)
    ).toBeVisible();

    await page.getByRole("button", { name: "Approved", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "Sinnoh Pending Team" })
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Revoke Approval" }).first()
    ).toBeVisible();
    await assertNoHorizontalOverflow(page);
  });

  test("admin opens /admin/pokedex-editor, selects a stubbed Pokemon, and renders editor without horizontal overflow", async ({
    page,
  }) => {
    await setupNetworkStubs(page, { authenticatedUser: ADMIN_USER });

    await page.goto("/admin/pokedex-editor");
    await expect(
      page.getByRole("heading", { name: "Pokedex Editor" })
    ).toBeVisible();

    await page.getByRole("button", { name: /Pikachu/i }).click();
    await expect(page.getByRole("heading", { name: "Pikachu" })).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Save", exact: true })
    ).toBeVisible();
    await assertNoHorizontalOverflow(page);
  });

  test("admin opens /admin/move-editor, selects a stubbed move, and saves it without console errors", async ({
    page,
  }) => {
    await setupNetworkStubs(page, { authenticatedUser: ADMIN_USER });

    await page.goto("/admin/move-editor");
    await expect(
      page.getByRole("heading", { name: "Select Move to Edit" })
    ).toBeVisible();

    const moveSelector = page
      .getByRole("combobox")
      .filter({ hasText: "-- Create New Move --" });
    await moveSelector.selectOption("85");

    await expect(page.getByLabel("Name")).toHaveValue("Thunderbolt");
    await expect(page.getByLabel("Power")).toHaveValue("90");
    await assertNoHorizontalOverflow(page);

    await page.getByLabel("Power").fill("95");
    await page.getByRole("button", { name: "Save Move" }).click();

    await expect(page.getByText("Move saved successfully!")).toBeVisible();
    await expect(page).toHaveURL(/\/admin\/dashboard$/);
    await assertNoHorizontalOverflow(page);
  });
});
