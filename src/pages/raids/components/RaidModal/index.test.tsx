import { fireEvent, render, screen } from "@testing-library/react";
import {
  createMockRaid,
  createMockRaidBuild,
  createMockRaidStrategy,
  mockPokemonList,
} from "@tests/harness/factories";
import { describe, expect, it, vi } from "vitest";
import type { Pokemon } from "@/types/pokemon";

import RaidModal from "./index";

const mockPokemonMap = new Map<string, Pokemon>(
  mockPokemonList.map((p) => [p.name, p])
);

const mockRaid = createMockRaid({
  name: "Charizard",
  stars: 5,
  moves: ["Flamethrower"],
  teamStrategies: [],
  locations: { Kanto: "Mt. Ember" },
  mechanics: { ability: "Solar Power", notes: "Sets harsh sunlight." },
});

const mockRaidWithStrategy = createMockRaid({
  name: "Charizard",
  stars: 5,
  moves: ["Flamethrower"],
  teamStrategies: [
    createMockRaidStrategy({
      id: "main-strat",
      label: "Main Strat",
      roles: {
        player2: ["Helping Hand"],
        player1: ["Dragon Claw"],
      },
      recommended: [
        createMockRaidBuild({ name: "Charizard", player: "player1", order: 2 }),
        createMockRaidBuild({
          name: "Starmie",
          player: "player1",
          order: 1,
        }),
        createMockRaidBuild({ name: "Dewgong", player: undefined }),
        createMockRaidBuild({ name: "Lapras", player: undefined }),
      ],
    }),
  ],
  locations: { Kanto: "Mt. Ember" },
  mechanics: { ability: "Solar Power" },
});

describe("RaidModal component", () => {
  it("renders null if currentRaid is not provided", () => {
    const { container } = render(
      <RaidModal
        onClose={vi.fn()}
        pokemonMap={mockPokemonMap}
        currentRaid={null}
      />
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("renders modal header with boss name and stars", () => {
    render(
      <RaidModal
        onClose={vi.fn()}
        pokemonMap={mockPokemonMap}
        currentRaid={mockRaid}
      />
    );
    expect(screen.getByText("Charizard")).toBeInTheDocument();
    expect(screen.getByText("5★ Raid")).toBeInTheDocument();
  });

  it("switches across Strategy, Builds, Mechanics, and Locations tabs", () => {
    render(
      <RaidModal
        onClose={vi.fn()}
        pokemonMap={mockPokemonMap}
        currentRaid={mockRaid}
      />
    );

    expect(screen.getByText("No strategy data available.")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "BUILDS" }));
    expect(
      screen.getByText("No recommended builds available.")
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "MECHANICS" }));
    expect(screen.getByText("Boss Info")).toBeInTheDocument();
    expect(screen.getByText("Solar Power")).toBeInTheDocument();
    expect(screen.getByText("Sets harsh sunlight.")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "LOCATIONS" }));
    expect(screen.getByText("Where to find")).toBeInTheDocument();
    expect(screen.getByText("Mt. Ember")).toBeInTheDocument();
  });

  it("calls onClose when the background overlay is clicked", () => {
    const handleClose = vi.fn();
    render(
      <RaidModal
        onClose={handleClose}
        pokemonMap={mockPokemonMap}
        currentRaid={mockRaid}
      />
    );

    fireEvent.click(screen.getByLabelText("Close backdrop"));
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  describe("Strategy and Builds behavior", () => {
    it("defaults to player1 role and updates moves when switching to player2", () => {
      render(
        <RaidModal
          onClose={vi.fn()}
          pokemonMap={mockPokemonMap}
          currentRaid={mockRaidWithStrategy}
        />
      );

      expect(screen.getByText("Dragon Claw")).toBeInTheDocument();
      expect(screen.queryByText("Helping Hand")).not.toBeInTheDocument();

      fireEvent.click(screen.getByRole("button", { name: /Player 2/i }));
      expect(screen.getByText("Helping Hand")).toBeInTheDocument();
    });

    it("groups builds by player and switches groups", () => {
      render(
        <RaidModal
          onClose={vi.fn()}
          pokemonMap={mockPokemonMap}
          currentRaid={mockRaidWithStrategy}
        />
      );

      fireEvent.click(screen.getByRole("button", { name: "BUILDS" }));

      // Defaults to "General" alphabetically
      expect(screen.getByText("Dewgong")).toBeInTheDocument();
      expect(screen.getByText("Lapras")).toBeInTheDocument();

      // Switch to Player 1 group
      fireEvent.click(screen.getByRole("button", { name: /Player 1/i }));
      expect(screen.getByText("Starmie")).toBeInTheDocument();
      expect(screen.queryByText("Dewgong")).not.toBeInTheDocument();
    });
  });
});
