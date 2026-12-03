import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import * as MovesContext from "@/context/MovesContext";
import { createMockMoveMaster, createMockMovesContext } from "@/test/factories";
import type { Move } from "@/types/pokemon";

import MoveEditorPage from "./MoveEditorPage";

vi.mock("@/context/MovesContext");
vi.mock("@/context/ToastContext", () => ({
  useToast: () => vi.fn(),
}));
vi.mock("@/context/ConfirmationContext", () => ({
  useConfirm: () => vi.fn().mockResolvedValue(true),
}));
vi.mock("@/firebase/services/movesService");

describe("MoveEditorPage", () => {
  const mockMoves: Move[] = [
    createMockMoveMaster({
      id: 85,
      name: "Thunderbolt",
      type: "Electric",
      category: "Special",
      power: 90,
      accuracy: 100,
      pp: 15,
    }),
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(MovesContext.useMoves).mockReturnValue(
      createMockMovesContext({
        moves: mockMoves,
      })
    );
  });

  it("renders correctly and selects a move", () => {
    render(
      <MemoryRouter>
        <MoveEditorPage />
      </MemoryRouter>
    );

    expect(document.title).toContain("Move Editor");

    const select = screen.getByDisplayValue("-- Create New Move --");
    fireEvent.change(select, { target: { value: "85" } });

    expect(screen.getByDisplayValue("Thunderbolt")).toBeInTheDocument();
  });

  it("handles new move creation", () => {
    render(
      <MemoryRouter>
        <MoveEditorPage />
      </MemoryRouter>
    );

    const nameInput = screen.getByLabelText(/Name/i);
    fireEvent.change(nameInput, { target: { value: "Flamethrower" } });

    expect(screen.getByDisplayValue("Flamethrower")).toBeInTheDocument();
  });
});
