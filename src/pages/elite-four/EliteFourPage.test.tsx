import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import * as PokedexContext from "@/context/PokedexContext";
import * as TeamsService from "@/firebase/services/teamsService";
import { clearQueryCache } from "@/hooks/useDataQuery";
import {
  createMockPokedexContext,
  createMockPokemon,
  createMockTeam,
  createMockTeamMember,
} from "@/test/factories";
import type { Team } from "@/types/teams";

import EliteFourPage from "./EliteFourPage";

// Mocking dependencies
vi.mock("@/context/PokedexContext");
vi.mock("@/firebase/services/teamsService");
vi.mock("@/hooks/useStrategyNavigation", () => ({
  useStrategyNavigation: () => ({
    currentStrategyView: [],
    strategyHistory: [],
    initializeStrategy: vi.fn(),
    navigateToStep: vi.fn(),
    navigateBack: vi.fn(),
    resetStrategy: vi.fn(),
  }),
}));

describe("EliteFourPage", () => {
  const mockTeams: Team[] = [
    createMockTeam({
      id: "t1",
      name: "Community Team 1",
      region: "Kanto",
      members: [
        createMockTeamMember({
          name: "Pikachu",
          item: "Light Ball",
          moves: ["Thunderbolt"],
        }),
      ],
      enemyPools: { Lorelei: ["Dewgong"] },
      strategies: { Lorelei: { Dewgong: [] } },
    }),
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    clearQueryCache();
    vi.mocked(PokedexContext.usePokedexContext).mockReturnValue(
      createMockPokedexContext({
        pokemonMap: new Map([
          [
            "Pikachu",
            createMockPokemon({ name: "Pikachu", types: ["Electric"] }),
          ],
        ]),
      })
    );
    vi.mocked(TeamsService.getAllApprovedTeams).mockResolvedValue(mockTeams);
  });

  it("shows loading state for pokedex", async () => {
    vi.mocked(PokedexContext.usePokedexContext).mockReturnValue(
      createMockPokedexContext({ isLoading: true })
    );
    await act(async () => {
      render(<EliteFourPage />);
    });
    expect(screen.getByText("Loading Pokedex data...")).toBeInTheDocument();
  });

  it("renders teams and handles selection flow", async () => {
    await act(async () => {
      render(
        <MemoryRouter>
          <EliteFourPage />
        </MemoryRouter>
      );
    });

    // Check if team appears (it will replace the loading state automatically)
    await waitFor(() => {
      expect(screen.getByText("Community Team 1")).toBeInTheDocument();
    });

    // Select Team
    await act(async () => {
      fireEvent.click(screen.getByText("Community Team 1"));
    });

    // Should show region selection
    expect(screen.getByText("Select Region")).toBeInTheDocument();

    // Select Region (Kanto)
    await act(async () => {
      fireEvent.click(screen.getByText("Kanto"));
    });

    // Select Member (Lorelei)
    await waitFor(() => {
      expect(screen.getByText("Lorelei")).toBeInTheDocument();
    });
    await act(async () => {
      fireEvent.click(screen.getByText("Lorelei"));
    });

    // Select Pokemon (Dewgong)
    await waitFor(() => {
      expect(screen.getByText("Dewgong")).toBeInTheDocument();
    });
  });

  it("shows error if teams fail to load", async () => {
    vi.mocked(TeamsService.getAllApprovedTeams).mockRejectedValue(
      new Error("Fail")
    );
    await act(async () => {
      render(
        <MemoryRouter>
          <EliteFourPage />
        </MemoryRouter>
      );
    });

    await waitFor(() => {
      expect(
        screen.getByText(/Failed to load community strategies/i)
      ).toBeInTheDocument();
    });
  });
});
