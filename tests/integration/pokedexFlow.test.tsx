import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { createMockMove, createMockPokemon } from "@tests/harness/factories";
import {
  failNextFetch,
  getFetchCallCount,
  renderWithAppProviders,
  resetMockDatabase,
  setupMockDatabase,
} from "@tests/harness/offlineMockHarness";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import PokedexPage from "@/pages/pokedex/PokedexPage";

describe("PokedexPage Integration Flow", () => {
  beforeEach(() => {
    resetMockDatabase();
    setupMockDatabase();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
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

    // All 3 mock pokemon should be visible initially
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

  it("handles malformed summary payload and 404 or malformed detail payloads gracefully", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {
      // Suppress expected service warnings for malformed payloads
    });
    failNextFetch("data/pokedex-summary.json", 200, { invalid: true });

    const { unmount } = renderWithAppProviders(<PokedexPage />, {
      route: "/pokedex",
    });

    await waitFor(() => {
      expect(
        screen.queryByText(/loading pokémon data/iu)
      ).not.toBeInTheDocument();
    });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByText(/no pokémon found/iu)).toBeInTheDocument();
    unmount();

    resetMockDatabase();
    setupMockDatabase();
    failNextFetch("data/pokemon/131.json", 404);
    renderWithAppProviders(<PokedexPage />, { route: "/pokedex" });

    await waitFor(() => {
      expect(screen.getByText("Lapras")).toBeInTheDocument();
    });
    const laprasButton = screen.getByText("Lapras").closest("button");
    expect(laprasButton).not.toBeNull();
    if (laprasButton) {
      fireEvent.click(laprasButton);
    }

    expect(
      await screen.findByRole("heading", { name: /#131\s*lapras/iu, level: 2 })
    ).toBeInTheDocument();

    failNextFetch("data/pokemon/87.json", 200, ["not-an-object"]);
    fireEvent.click(screen.getByRole("button", { name: /close summary/iu }));
    await waitFor(() => {
      expect(
        screen.queryByRole("heading", { name: /#131\s*lapras/iu, level: 2 })
      ).not.toBeInTheDocument();
    });

    const dewgongButton = screen.getByText("Dewgong").closest("button");
    expect(dewgongButton).not.toBeNull();
    if (dewgongButton) {
      fireEvent.click(dewgongButton);
    }
    expect(
      await screen.findByRole("heading", { name: /#087\s*dewgong/iu, level: 2 })
    ).toBeInTheDocument();
  });

  const openSummary = async (name: string, headingPattern: RegExp) => {
    const button = screen.getByText(name).closest("button");
    if (!button) {
      throw new Error(`Missing Pokédex button for ${name}`);
    }
    fireEvent.click(button);
    const heading = await screen.findByRole("heading", {
      name: headingPattern,
      level: 2,
    });
    const modal = heading.closest("dialog");
    if (!modal) {
      throw new Error(`Missing summary dialog for ${name}`);
    }
    return modal;
  };

  it("renders full evolution tree from final stage, move-based evolution method, gender ratios, and dual-type defenses", async () => {
    resetMockDatabase();
    setupMockDatabase({
      moves: [createMockMove({ id: 205, name: "Rollout", type: "Rock" })],
      pokemon: [
        createMockPokemon({
          id: 1,
          dexId: 1,
          name: "Bulbasaur",
          types: ["Grass", "Poison"],
          genderRatio: 31,
          evolutions: [{ id: 2, name: "Ivysaur", type: "LEVEL", val: 16 }],
        }),
        createMockPokemon({
          id: 2,
          dexId: 2,
          name: "Ivysaur",
          types: ["Grass", "Poison"],
          genderRatio: 31,
          evolutions: [{ id: 3, name: "Venusaur", type: "LEVEL", val: 32 }],
        }),
        createMockPokemon({
          id: 3,
          dexId: 3,
          name: "Venusaur",
          types: ["Grass", "Poison"],
          genderRatio: 31,
          evolutions: [],
        }),
        createMockPokemon({
          id: 108,
          dexId: 108,
          name: "Lickitung",
          types: ["Normal"],
          genderRatio: 0,
          evolutions: [
            { id: 463, name: "Lickilicky", type: "LEVEL_WITH_SKILL", val: 205 },
          ],
        }),
        createMockPokemon({
          id: 463,
          dexId: 463,
          name: "Lickilicky",
          types: ["Normal"],
          genderRatio: 254,
          evolutions: [],
        }),
        createMockPokemon({
          id: 94,
          dexId: 94,
          name: "Gengar",
          types: ["Ghost", "Poison"],
          genderRatio: 255,
        }),
        createMockPokemon({
          id: 6,
          dexId: 6,
          name: "Charizard",
          types: ["Fire", "Flying"],
          genderRatio: 31,
        }),
      ],
    });

    renderWithAppProviders(<PokedexPage />, { route: "/pokedex" });
    await waitFor(() => {
      expect(screen.getByText("Venusaur")).toBeInTheDocument();
    });

    // Open Venusaur (final stage) and verify gender ratio (31 -> 87.5% / 12.5%) & full 3-stage evolution tree
    const modal = await openSummary("Venusaur", /#003\s*venusaur/iu);
    expect(within(modal).getByText(/87\.5%\s*♂/u)).toBeInTheDocument();
    expect(within(modal).getByText(/12\.5%\s*♀/u)).toBeInTheDocument();

    fireEvent.click(
      within(modal).getByRole("button", { name: /evolutions/iu })
    );
    expect(
      await within(modal).findByRole("button", { name: /bulbasaur/iu })
    ).toBeInTheDocument();
    expect(
      within(modal).getByRole("button", { name: /ivysaur/iu })
    ).toBeInTheDocument();
    expect(
      within(modal).getByRole("button", { name: /venusaur/iu })
    ).toBeInTheDocument();
    fireEvent.click(
      within(modal).getByRole("button", { name: /close summary/iu })
    );

    // Open Lickilicky and verify move-based evolution method resolved via movesById
    const lickiModal = await openSummary("Lickilicky", /#463\s*lickilicky/iu);
    expect(within(lickiModal).getByText(/0%\s*♂/u)).toBeInTheDocument();
    expect(within(lickiModal).getByText(/100%\s*♀/u)).toBeInTheDocument();
    fireEvent.click(
      within(lickiModal).getByRole("button", { name: /evolutions/iu })
    );
    expect(
      await within(lickiModal).findByText(/knows rollout/iu)
    ).toBeInTheDocument();
    fireEvent.click(
      within(lickiModal).getByRole("button", { name: /close summary/iu })
    );

    // Open Charizard (Fire/Flying) and verify 4x Rock weakness & 1/4x resistances
    const charModal = await openSummary("Charizard", /#006\s*charizard/iu);
    fireEvent.click(within(charModal).getByRole("button", { name: /stats/iu }));
    expect(await within(charModal).findByText("4x")).toBeInTheDocument();
    expect(within(charModal).getByText("¼x")).toBeInTheDocument();
    fireEvent.click(
      within(charModal).getByRole("button", { name: /close summary/iu })
    );

    // Open Gengar (Ghost/Poison) and verify Genderless (255) & 0x immunities
    const gengarModal = await openSummary("Gengar", /#094\s*gengar/iu);
    expect(within(gengarModal).getByText("Genderless")).toBeInTheDocument();
    fireEvent.click(
      within(gengarModal).getByRole("button", { name: /stats/iu })
    );
    expect(await within(gengarModal).findByText("0x")).toBeInTheDocument();
  });

  it("deduplicates variant families, falls back to first variant when base is missing, and respects subpath BASE_URL", async () => {
    vi.stubEnv("BASE_URL", "/PokeMMO-Compendium");
    resetMockDatabase();
    setupMockDatabase({
      pokemon: [
        createMockPokemon({
          id: 10_008,
          dexId: 479,
          name: "Heat Rotom",
          types: ["Electric", "Fire"],
        }),
        createMockPokemon({
          id: 479,
          dexId: 479,
          name: "Rotom",
          types: ["Electric", "Ghost"],
          heldItems: [{ id: 1, name: "Leftovers (5%)" }],
        }),
        createMockPokemon({
          id: 10_009,
          dexId: 479,
          name: "Wash Rotom",
          types: ["Electric", "Water"],
        }),
        createMockPokemon({
          id: 10_001,
          dexId: 386,
          name: "Deoxys (Attack)",
          types: ["Psychic"],
        }),
        createMockPokemon({
          id: 10_002,
          dexId: 386,
          name: "Deoxys (Defense)",
          types: ["Psychic"],
        }),
      ],
    });

    renderWithAppProviders(<PokedexPage />, { route: "/pokedex" });
    await waitFor(() => {
      expect(screen.getByText("Rotom")).toBeInTheDocument();
    });

    // Main list prefers base entry "Rotom" and falls back to first variant "Deoxys (Attack)"
    expect(screen.queryByText("Heat Rotom")).not.toBeInTheDocument();
    expect(screen.queryByText("Wash Rotom")).not.toBeInTheDocument();
    expect(screen.getByText("Deoxys (Attack)")).toBeInTheDocument();
    expect(screen.queryByText("Deoxys (Defense)")).not.toBeInTheDocument();

    // Verify subpath BASE_URL normalization (without trailing slash) for variant sprite
    const deoxysImg = screen.getByAltText("Deoxys (Attack)");
    expect(deoxysImg).toHaveAttribute(
      "src",
      "/PokeMMO-Compendium/sprites/pokemon/10001.svg"
    );

    // Open Rotom and verify held item sprite URL strips parentheses and respects BASE_URL
    const rotomButton = screen.getByText("Rotom").closest("button");
    expect(rotomButton).not.toBeNull();
    if (rotomButton) {
      fireEvent.click(rotomButton);
    }
    const rotomHeading = await screen.findByRole("heading", {
      name: /#479\s*rotom/iu,
      level: 2,
    });
    const rotomModal = rotomHeading.closest("dialog");
    expect(rotomModal).not.toBeNull();
    if (!rotomModal) {
      return;
    }
    const itemImg = within(rotomModal).getByAltText("Leftovers (5%)");
    expect(itemImg).toHaveAttribute(
      "src",
      "/PokeMMO-Compendium/sprites/items/Leftovers.png"
    );

    // Verify variants switcher in Evolutions tab
    fireEvent.click(
      within(rotomModal).getByRole("button", { name: /evolutions/iu })
    );
    expect(
      await within(rotomModal).findByText("Heat Rotom")
    ).toBeInTheDocument();
    expect(within(rotomModal).getByText("Wash Rotom")).toBeInTheDocument();
  });
});
