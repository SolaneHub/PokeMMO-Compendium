import { fireEvent, render, screen } from "@testing-library/react";
import {
  createMockMoveMaster,
  createMockMovesContext,
} from "@tests/harness/factories";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as MovesContext from "@/context/MovesContext";
import type { PokemonMove } from "@/types/pokemon";

import PokemonMoves from "./PokemonMoves";

vi.mock("@/context/MovesContext");

const mockPokemonMoves: PokemonMove[] = [
  { id: 33, name: "Tackle", learnMethod: "level", level: 1 },
  { id: 45, name: "Growl", learnMethod: "level", level: 5 },
  { id: 85, name: "Thunderbolt", learnMethod: "TM" },
];

describe("PokemonMoves component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(MovesContext.useMoves).mockReturnValue(
      createMockMovesContext({
        moves: [
          createMockMoveMaster({
            id: 33,
            name: "Tackle",
            type: "Normal",
            category: "Physical",
            power: 40,
            accuracy: 100,
            pp: 35,
          }),
          createMockMoveMaster({
            id: 45,
            name: "Growl",
            type: "Normal",
            category: "Status",
            power: 0,
            accuracy: 100,
            pp: 40,
          }),
          createMockMoveMaster({
            id: 85,
            name: "Thunderbolt",
            type: "Electric",
            category: "Special",
            power: 90,
            accuracy: 100,
            pp: 15,
          }),
        ],
      })
    );
  });

  it("renders moves with their resolved master stats", () => {
    render(<PokemonMoves moves={mockPokemonMoves} />);

    expect(screen.getByText("Moves (3)")).toBeInTheDocument();
    expect(screen.getByText("Tackle")).toBeInTheDocument();
    expect(screen.getAllByText("40").length).toBeGreaterThan(0);
    expect(screen.getByText("35")).toBeInTheDocument();
    expect(screen.getByText("Lv.1")).toBeInTheDocument();
  });

  it("filters moves by learn method", () => {
    render(<PokemonMoves moves={mockPokemonMoves} />);

    fireEvent.click(screen.getByRole("button", { name: "TM" }));

    expect(screen.getByText("Thunderbolt")).toBeInTheDocument();
    expect(screen.queryByText("Tackle")).not.toBeInTheDocument();
  });

  it("filters moves by search query", () => {
    render(<PokemonMoves moves={mockPokemonMoves} />);

    const input = screen.getByPlaceholderText("Search move...");
    fireEvent.change(input, { target: { value: "Growl" } });

    expect(screen.getByText("Growl")).toBeInTheDocument();
    expect(screen.queryByText("Tackle")).not.toBeInTheDocument();
  });

  it("shows fallback text if search yields no results", () => {
    render(<PokemonMoves moves={mockPokemonMoves} />);

    const input = screen.getByPlaceholderText("Search move...");
    fireEvent.change(input, { target: { value: "Hyper Beam" } });

    expect(screen.getByText("No moves found.")).toBeInTheDocument();
  });
});
