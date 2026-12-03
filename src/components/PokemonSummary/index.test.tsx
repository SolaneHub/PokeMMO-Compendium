import { fireEvent, screen, waitFor } from "@testing-library/react";
import { createMockPokemon, mockPokemonList } from "@tests/harness/factories";
import {
  renderWithAppProviders,
  resetMockDatabase,
  setupMockDatabase,
} from "@tests/harness/offlineMockHarness";
import { beforeEach, describe, expect, it, vi } from "vitest";

import PokemonSummary from "./index";

describe("PokemonSummary index", () => {
  const lapras =
    mockPokemonList.find((p) => p.name === "Lapras") ??
    createMockPokemon({ name: "Lapras" });
  const dewgong =
    mockPokemonList.find((p) => p.name === "Dewgong") ??
    createMockPokemon({ name: "Dewgong" });

  const defaultProps = {
    pokemon: lapras,
    allPokemon: [lapras, dewgong],
    onClose: vi.fn(),
    onSelectPokemon: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    resetMockDatabase();
    setupMockDatabase();
  });

  it("renders user-visible content across all tabs", async () => {
    renderWithAppProviders(<PokemonSummary {...defaultProps} />);

    expect(
      screen.getByRole("heading", { name: /Lapras/i })
    ).toBeInTheDocument();
    expect(screen.getByText("Water Absorb")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "STATS" }));
    await waitFor(() => {
      expect(screen.getByText("Base Stats")).toBeInTheDocument();
      expect(screen.getByText("130")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "MOVES" }));
    await waitFor(() => {
      expect(screen.getByText("Hydro Pump")).toBeInTheDocument();
      expect(screen.getByText("Ice Beam")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "LOCATIONS" }));
    await waitFor(() => {
      expect(screen.getByText("Icefall Cave")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "EVOLUTIONS" }));
    await waitFor(() => {
      expect(screen.getByText("Evolution Tree")).toBeInTheDocument();
    });
  });

  it("calls onClose when clicking the close button", () => {
    renderWithAppProviders(<PokemonSummary {...defaultProps} />);
    fireEvent.click(screen.getByLabelText("Close summary"));
    expect(defaultProps.onClose).toHaveBeenCalled();
  });
});
