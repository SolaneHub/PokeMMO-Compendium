import { fireEvent, screen, waitFor } from "@testing-library/react";
import {
  failNextFetch,
  getFetchCallCount,
  renderWithAppProviders,
  resetMockDatabase,
  setupMockDatabase,
} from "@tests/harness/offlineMockHarness";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import PokedexPage from "@/pages/pokedex/PokedexPage";

describe("PokedexPage Integration Flow", () => {
  beforeEach(() => {
    resetMockDatabase();
    setupMockDatabase();
  });

  afterEach(() => {
    resetMockDatabase();
  });

  it("loads pokemon list, filters via live search, opens PokemonSummary with on-demand details, and closes modal", async () => {
    renderWithAppProviders(<PokedexPage />, { route: "/pokedex" });

    // 1. Wait for Pokedex data to load
    await waitFor(() => {
      expect(
        screen.queryByText(/loading pokémon data/iu)
      ).not.toBeInTheDocument();
    });

    expect(
      screen.getByRole("heading", { name: /pokédex/iu })
    ).toBeInTheDocument();

    // All 5 mock pokemon should be visible initially
    expect(screen.getByText("Dewgong")).toBeInTheDocument();
    expect(screen.getByText("Lapras")).toBeInTheDocument();
    expect(screen.getByText("Charizard")).toBeInTheDocument();

    // 2. Live text search
    const searchInput = screen.getByRole("textbox", {
      name: /search pokémon/iu,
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
      name: /#131\s*lapras/iu,
      level: 2,
    });
    expect(summaryHeading).toBeInTheDocument();

    // Switch to LOCATIONS tab to verify on-demand fetched location ("Icefall Cave")
    const locationsTab = screen.getByRole("button", { name: /locations/iu });
    fireEvent.click(locationsTab);
    expect(await screen.findByText(/icefall cave/iu)).toBeInTheDocument();

    // Switch to MOVES tab to verify on-demand fetched moves ("Hydro Pump")
    const movesTab = screen.getByRole("button", { name: /moves/iu });
    fireEvent.click(movesTab);
    expect(await screen.findByText(/hydro pump/iu)).toBeInTheDocument();

    // 4. Close modal
    const closeButton = screen.getByRole("button", { name: /close summary/iu });
    fireEvent.click(closeButton);

    await waitFor(() => {
      expect(
        screen.queryByRole("heading", { name: /#131\s*lapras/iu, level: 2 })
      ).not.toBeInTheDocument();
    });
  });

  it("displays an accessible error alert on fetch failure and recovers via Retry", async () => {
    failNextFetch("data/pokedex-summary.json", 500);

    renderWithAppProviders(<PokedexPage />, { route: "/pokedex" });

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(/failed to load pokémon data/iu);
    expect(screen.queryByText(/no pokémon found/iu)).not.toBeInTheDocument();

    const retryButton = screen.getByRole("button", { name: /retry/iu });
    fireEvent.click(retryButton);

    await waitFor(() => {
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
      expect(screen.getByText("Dewgong")).toBeInTheDocument();
      expect(screen.getByText("Lapras")).toBeInTheDocument();
    });
    expect(getFetchCallCount("data/pokedex-summary.json")).toBe(2);
  });
});
