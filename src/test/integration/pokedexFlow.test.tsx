import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import PokedexPage from "@/pages/pokedex/PokedexPage";
import {
  renderWithAppProviders,
  resetMockDatabase,
  setupMockDatabase,
} from "@/test/harness/offlineMockHarness";

describe("PokedexPage Integration Flow", () => {
  beforeEach(() => {
    resetMockDatabase();
    setupMockDatabase();
  });

  it("loads pokemon list, filters via live search, opens PokemonSummary with on-demand details, and closes modal", async () => {
    renderWithAppProviders(<PokedexPage />, { route: "/pokedex" });

    // 1. Wait for Pokedex data to load
    await waitFor(() => {
      expect(
        screen.queryByText(/loading pokémon data/i)
      ).not.toBeInTheDocument();
    });

    expect(
      screen.getByRole("heading", { name: /pokédex/i })
    ).toBeInTheDocument();

    // All 5 mock pokemon should be visible initially
    expect(screen.getByText("Dewgong")).toBeInTheDocument();
    expect(screen.getByText("Lapras")).toBeInTheDocument();
    expect(screen.getByText("Charizard")).toBeInTheDocument();

    // 2. Live text search
    const searchInput = screen.getByRole("textbox", {
      name: /search pokémon/i,
    });
    fireEvent.change(searchInput, { target: { value: "Lapras" } });

    await waitFor(() => {
      expect(screen.getByText("Lapras")).toBeInTheDocument();
      expect(screen.queryByText("Dewgong")).not.toBeInTheDocument();
      expect(screen.queryByText("Charizard")).not.toBeInTheDocument();
    });

    // Clear search and verify list restores
    fireEvent.change(searchInput, { target: { value: "" } });
    await waitFor(() => {
      expect(screen.getByText("Dewgong")).toBeInTheDocument();
    });

    // 3. Open PokemonSummary for Lapras and verify on-demand full details fetch
    const laprasButton = screen.getByText("Lapras").closest("button");
    expect(laprasButton).not.toBeNull();
    if (laprasButton) {
      fireEvent.click(laprasButton);
    }

    const summaryHeading = await screen.findByRole("heading", {
      name: /#131\s*lapras/i,
      level: 2,
    });
    expect(summaryHeading).toBeInTheDocument();

    // Switch to LOCATIONS tab to verify on-demand fetched location ("Icefall Cave")
    const locationsTab = screen.getByRole("button", { name: /locations/i });
    fireEvent.click(locationsTab);
    expect(await screen.findByText(/icefall cave/i)).toBeInTheDocument();

    // Switch to MOVES tab to verify on-demand fetched moves ("Hydro Pump")
    const movesTab = screen.getByRole("button", { name: /moves/i });
    fireEvent.click(movesTab);
    expect(await screen.findByText(/hydro pump/i)).toBeInTheDocument();

    // 4. Close modal
    const closeButton = screen.getByRole("button", { name: /close summary/i });
    fireEvent.click(closeButton);

    await waitFor(() => {
      expect(
        screen.queryByRole("heading", { name: /#131\s*lapras/i, level: 2 })
      ).not.toBeInTheDocument();
    });
  });
});
