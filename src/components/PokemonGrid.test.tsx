import { fireEvent, render, screen } from "@testing-library/react";
import { createMockPokemon } from "@tests/harness/factories";
import { describe, expect, it, vi } from "vitest";
import type { Pokemon } from "@/types/pokemon";

import PokemonGrid from "./PokemonGrid";

// Mocking PokemonCard
vi.mock("@/components/PokemonCard", () => ({
  default: ({
    pokemon,
    pokemonName,
    onClick,
    onSelect,
    deferRender,
  }: {
    pokemon?: Pokemon;
    pokemonName: string;
    onClick?: () => void;
    onSelect?: (p: Pokemon) => void;
    deferRender?: boolean;
  }) => (
    <button
      type="button"
      data-defer-render={deferRender ? "true" : "false"}
      onClick={() => {
        if (onSelect && pokemon) onSelect(pokemon);
        onClick?.();
      }}
    >
      {pokemonName}
    </button>
  ),
}));

describe("PokemonGrid", () => {
  const mockPokemon: Pokemon[] = [
    createMockPokemon({ id: 1, dexId: 1, name: "Bulbasaur", types: ["Grass"] }),
    createMockPokemon({ id: 2, dexId: 2, name: "Ivysaur", types: ["Grass"] }),
  ];

  const defaultProps = {
    pokemonList: mockPokemon,
    selectedPokemon: null,
    onSelectPokemon: vi.fn(),
    isPending: false,
  };

  it("renders the list of pokemon", () => {
    render(<PokemonGrid {...defaultProps} />);
    expect(screen.getByText("Bulbasaur")).toBeInTheDocument();
    expect(screen.getByText("Ivysaur")).toBeInTheDocument();
  });

  it("calls onSelectPokemon when a card is clicked", () => {
    render(<PokemonGrid {...defaultProps} />);
    fireEvent.click(screen.getByText("Bulbasaur"));
    expect(defaultProps.onSelectPokemon).toHaveBeenCalledWith(mockPokemon[0]);
  });

  it("shows pending state", () => {
    const { container } = render(
      <PokemonGrid {...defaultProps} isPending={true} />
    );
    const gridDiv = container.querySelector(".opacity-50");
    expect(gridDiv).toBeInTheDocument();
  });

  it("renders empty state when list is empty", () => {
    render(<PokemonGrid {...defaultProps} pokemonList={[]} />);
    expect(screen.getByText(/No Pokémon found/i)).toBeInTheDocument();
  });

  it("resets visibleCount and scrolls to top when pokemonList changes", () => {
    const scrollToMock = vi.fn();
    window.scrollTo = scrollToMock;

    const manyPokemon: Pokemon[] = Array.from({ length: 60 }, (_, i) =>
      createMockPokemon({
        id: i + 1,
        dexId: i + 1,
        name: `Pokemon ${i + 1}`,
        types: ["Normal"],
      })
    );

    const { rerender } = render(
      <PokemonGrid {...defaultProps} pokemonList={manyPokemon} />
    );
    expect(screen.getAllByRole("button")).toHaveLength(40);
    expect(scrollToMock).toHaveBeenCalledWith({ top: 0, behavior: "smooth" });

    // Update list to 10 pokemon
    const fewPokemon = manyPokemon.slice(0, 10);
    rerender(<PokemonGrid {...defaultProps} pokemonList={fewPokemon} />);
    expect(screen.getAllByRole("button")).toHaveLength(10);
    expect(scrollToMock).toHaveBeenCalledTimes(2);
  });

  it("defers rendering only for below-the-fold cards", () => {
    const manyPokemon: Pokemon[] = Array.from({ length: 24 }, (_, i) =>
      createMockPokemon({
        id: i + 1,
        dexId: i + 1,
        name: `Pokemon ${i + 1}`,
        types: ["Normal"],
      })
    );

    render(<PokemonGrid {...defaultProps} pokemonList={manyPokemon} />);
    const buttons = screen.getAllByRole("button");
    expect(buttons).toHaveLength(24);
    expect(buttons[0]).toHaveAttribute("data-defer-render", "false");
    expect(buttons[15]).toHaveAttribute("data-defer-render", "false");
    expect(buttons[16]).toHaveAttribute("data-defer-render", "true");
    expect(buttons[23]).toHaveAttribute("data-defer-render", "true");
  });
});
