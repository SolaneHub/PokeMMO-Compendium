import { fireEvent, screen, waitFor } from "@testing-library/react";
import {
  getMockDatabaseState,
  renderWithAppProviders,
  resetMockDatabase,
  setupMockDatabase,
} from "@tests/harness/offlineMockHarness";
import type { RouteObject } from "react-router-dom";
import { beforeEach, describe, expect, it } from "vitest";
import { clearQueryCache } from "@/hooks/useDataQuery";
import MoveEditorPage from "@/pages/admin/move-editor/MoveEditorPage";
import PokedexEditorPage from "@/pages/admin/pokedex-editor/PokedexEditorPage";

const adminUser = { uid: "admin-1", email: "admin@example.com" };

const buildAdminRoutes = (): RouteObject[] => [
  {
    path: "/admin/dashboard",
    element: <h1>Admin Dashboard</h1>,
  },
  {
    path: "/admin/pokedex",
    element: <PokedexEditorPage />,
  },
  {
    path: "/admin/moves",
    element: <MoveEditorPage />,
  },
];

describe("Admin Editors Integration Flows", () => {
  beforeEach(() => {
    clearQueryCache();
    resetMockDatabase();
    setupMockDatabase();
  });

  describe("PokedexEditorPage", () => {
    it("searches, selects, edits, and persists a Pokemon in the mock DB", async () => {
      renderWithAppProviders(null, {
        route: "/admin/pokedex",
        user: adminUser,
        isAdmin: true,
        routes: buildAdminRoutes(),
      });

      expect(await screen.findByText("Pokedex Editor")).toBeInTheDocument();

      const searchInput = screen.getByPlaceholderText("Search...");
      fireEvent.change(searchInput, { target: { value: "Dewgong" } });

      const dewgongItem = await screen.findByText("Dewgong");
      expect(screen.queryByText("Charizard")).not.toBeInTheDocument();

      fireEvent.click(dewgongItem);

      const nameInput = await screen.findByLabelText(/^name$/i);
      await waitFor(() => {
        expect(nameInput).toHaveValue("Dewgong");
      });

      const catchRateInput = screen.getByLabelText(/catch rate/i);
      fireEvent.change(catchRateInput, { target: { value: "90" } });

      const saveBtn = screen.getByRole("button", { name: /^save$/i });
      fireEvent.click(saveBtn);

      expect(
        await screen.findByText(/dewgong saved successfully!/i)
      ).toBeInTheDocument();

      const stored = getMockDatabaseState()
        .rawCollections.get("pokedex")
        ?.get("087") as { catchRate?: number } | undefined;
      expect(stored?.catchRate).toBe(90);
    });

    it("invalidates cached pokemon details after saving so re-selecting shows fresh data", async () => {
      renderWithAppProviders(null, {
        route: "/admin/pokedex",
        user: adminUser,
        isAdmin: true,
        routes: buildAdminRoutes(),
      });

      expect(await screen.findByText("Pokedex Editor")).toBeInTheDocument();

      fireEvent.click(await screen.findByText("Dewgong"));

      const nameInput = await screen.findByLabelText(/^name$/i);
      await waitFor(() => {
        expect(nameInput).toHaveValue("Dewgong");
      });

      const catchRateInput = screen.getByLabelText(/catch rate/i);
      fireEvent.change(catchRateInput, { target: { value: "111" } });

      fireEvent.click(screen.getByRole("button", { name: /^save$/i }));

      expect(
        await screen.findByText(/dewgong saved successfully!/i)
      ).toBeInTheDocument();

      // Switch to another Pokemon and back to Dewgong to force reading details again
      fireEvent.click(await screen.findByText("Charizard"));
      await waitFor(() => {
        expect(screen.getByLabelText(/^name$/i)).toHaveValue("Charizard");
      });

      fireEvent.click(await screen.findByText("Dewgong"));
      await waitFor(() => {
        expect(screen.getByLabelText(/^name$/i)).toHaveValue("Dewgong");
      });
      expect(screen.getByLabelText(/catch rate/i)).toHaveValue(111);
    });

    it("deletes a selected Pokemon from the mock DB after confirmation", async () => {
      renderWithAppProviders(null, {
        route: "/admin/pokedex",
        user: adminUser,
        isAdmin: true,
        routes: buildAdminRoutes(),
      });

      expect(await screen.findByText("Pokedex Editor")).toBeInTheDocument();

      fireEvent.click(await screen.findByText("Dewgong"));

      const nameInput = await screen.findByLabelText(/^name$/i);
      await waitFor(() => {
        expect(nameInput).toHaveValue("Dewgong");
      });

      const deleteBtn = screen.getByRole("button", { name: /^delete$/i });
      fireEvent.click(deleteBtn);

      const confirmDeleteBtns = await screen.findAllByRole("button", {
        name: /^delete$/i,
      });
      const confirmDeleteBtn = confirmDeleteBtns.at(-1);
      expect(confirmDeleteBtn).toBeDefined();
      if (confirmDeleteBtn) fireEvent.click(confirmDeleteBtn);

      await waitFor(() => {
        expect(
          getMockDatabaseState().rawCollections.get("pokedex")?.get("087")
        ).toBeUndefined();
      });
    });
  });

  describe("MoveEditorPage", () => {
    it("selects an existing move, edits power, saves to mock DB, and navigates to dashboard", async () => {
      renderWithAppProviders(null, {
        route: "/admin/moves",
        user: adminUser,
        isAdmin: true,
        routes: buildAdminRoutes(),
      });

      const select = await screen.findByDisplayValue("-- Create New Move --");
      await waitFor(() => {
        expect(screen.getByText(/#85 Thunderbolt/i)).toBeInTheDocument();
      });

      fireEvent.change(select, { target: { value: "85" } });
      expect(screen.getByDisplayValue("Thunderbolt")).toBeInTheDocument();

      const powerInput = screen.getByLabelText(/power/i);
      fireEvent.change(powerInput, { target: { value: "95" } });

      const saveBtn = screen.getByRole("button", { name: /save move/i });
      fireEvent.click(saveBtn);

      expect(
        await screen.findByText(/move saved successfully!/i)
      ).toBeInTheDocument();
      expect(
        await screen.findByRole("heading", { name: /admin dashboard/i })
      ).toBeInTheDocument();

      const stored = getMockDatabaseState()
        .rawCollections.get("moves")
        ?.get("85") as { power?: number } | undefined;
      expect(stored?.power).toBe(95);
    });

    it("creates a new move and persists it in the mock DB", async () => {
      renderWithAppProviders(null, {
        route: "/admin/moves",
        user: adminUser,
        isAdmin: true,
        routes: buildAdminRoutes(),
      });

      await screen.findByDisplayValue("-- Create New Move --");
      await waitFor(() => {
        expect(screen.getByText(/#85 Thunderbolt/i)).toBeInTheDocument();
      });

      const nameInput = screen.getByLabelText(/^name$/i);
      fireEvent.change(nameInput, { target: { value: "Volt Switch" } });

      const saveBtn = screen.getByRole("button", { name: /save move/i });
      fireEvent.click(saveBtn);

      expect(
        await screen.findByText(/move saved successfully!/i)
      ).toBeInTheDocument();

      const movesColl = getMockDatabaseState().rawCollections.get("moves");
      const created = Array.from(movesColl?.values() ?? []).find(
        (m) => (m as { name?: string }).name === "Volt Switch"
      );
      expect(created).toBeDefined();
    });

    it("deletes a selected move from the mock DB after confirmation", async () => {
      renderWithAppProviders(null, {
        route: "/admin/moves",
        user: adminUser,
        isAdmin: true,
        routes: buildAdminRoutes(),
      });

      const select = await screen.findByDisplayValue("-- Create New Move --");
      await waitFor(() => {
        expect(screen.getByText(/#85 Thunderbolt/i)).toBeInTheDocument();
      });

      fireEvent.change(select, { target: { value: "85" } });

      const deleteBtn = screen.getByTitle("Delete Move");
      fireEvent.click(deleteBtn);

      const confirmDeleteBtns = await screen.findAllByRole("button", {
        name: /^delete$/i,
      });
      const confirmDeleteBtn = confirmDeleteBtns.at(-1);
      expect(confirmDeleteBtn).toBeDefined();
      if (confirmDeleteBtn) fireEvent.click(confirmDeleteBtn);

      expect(
        await screen.findByText(/move deleted successfully!/i)
      ).toBeInTheDocument();

      expect(
        getMockDatabaseState().rawCollections.get("moves")?.get("85")
      ).toBeUndefined();
    });
  });
});
