import { fireEvent, render, screen } from "@testing-library/react";
import { createMockPokemon } from "@tests/harness/factories";
import { describe, expect, it, vi } from "vitest";
import type { Pokemon } from "@/types/pokemon";

import PokemonEvolutions from "./PokemonEvolutions";

const bulbasaur: Pokemon = createMockPokemon({
  id: 1,
  dexId: 1,
  name: "Bulbasaur",
  types: ["Grass", "Poison"],
  evolutions: [{ id: 2, name: "Ivysaur", type: "LEVEL", val: 16 }],
});

const ivysaur: Pokemon = createMockPokemon({
  id: 2,
  dexId: 2,
  name: "Ivysaur",
  types: ["Grass", "Poison"],
  evolutions: [{ id: 3, name: "Venusaur", type: "LEVEL", val: 32 }],
});

const venusaur: Pokemon = createMockPokemon({
  id: 3,
  dexId: 3,
  name: "Venusaur",
  types: ["Grass", "Poison"],
  evolutions: [],
});

const heatRotom: Pokemon = createMockPokemon({
  id: 657,
  dexId: 479,
  name: "Heat Rotom",
  types: ["Electric", "Fire"],
  evolutions: [],
});

const allPokemonMock: Pokemon[] = [bulbasaur, ivysaur, venusaur, heatRotom];

describe("PokemonEvolutions component", () => {
  it("renders the full evolution tree with current active state", () => {
    render(
      <PokemonEvolutions
        pokemon={ivysaur}
        allPokemon={allPokemonMock}
        onSelectPokemon={() => {
          /* noop */
        }}
        variants={[]}
      />
    );
    expect(screen.getByText("Evolution Tree")).toBeInTheDocument();

    expect(screen.getByText("Bulbasaur")).toBeInTheDocument();
    expect(screen.getByText("Ivysaur")).toBeInTheDocument();
    expect(screen.getByText("Venusaur")).toBeInTheDocument();

    expect(screen.getByText("Lv. 16")).toBeInTheDocument();
    expect(screen.getByText("Lv. 32")).toBeInTheDocument();

    const ivysaurText = screen.getByText("Ivysaur");
    expect(ivysaurText).toHaveClass("text-blue-400");
  });

  it("renders alternative forms if provided", () => {
    render(
      <PokemonEvolutions
        pokemon={venusaur}
        allPokemon={allPokemonMock}
        onSelectPokemon={() => {
          /* noop */
        }}
        variants={["Heat Rotom"]}
      />
    );

    expect(screen.getByText("Alternative Forms")).toBeInTheDocument();
    expect(screen.getByText("Heat Rotom")).toBeInTheDocument();
  });

  it("calls onSelectPokemon when another evolution is clicked", () => {
    const handleSelect = vi.fn();
    render(
      <PokemonEvolutions
        pokemon={ivysaur}
        allPokemon={allPokemonMock}
        onSelectPokemon={handleSelect}
        variants={[]}
      />
    );

    const venusaurBtn = screen.getByText("Venusaur").closest("button.group");
    if (venusaurBtn) {
      fireEvent.click(venusaurBtn);
    }

    expect(handleSelect).toHaveBeenCalledWith(
      expect.objectContaining({ name: "Venusaur" })
    );
  });
});
