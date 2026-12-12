import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ConfirmationProvider } from "@/context/ConfirmationContext";
import { MovesProvider } from "@/context/MovesContext";
import { PokedexProvider } from "@/context/PokedexContext";
import { ToastProvider } from "@/context/ToastContext";
import UserTeamEditorPage from "@/pages/my-teams/UserTeamEditorPage";
import * as teamsService from "@/services/teamsService";
import type { Team } from "@/types/teams";

const mockTeam: Team = {
  id: "team-1",
  name: "Kanto E4 Speed Clear",
  region: "Kanto",
  members: [
    {
      name: "Starmie",
      item: "Life Orb",
      ability: "Natural Cure",
      nature: "Timid",
      evs: "252 SpA / 4 SpD / 252 Spe",
      ivs: "31/0/31/31/31/31",
      moves: ["Surf", "Ice Beam", "Thunderbolt", "Psychic"],
    },
    null,
    null,
    null,
    null,
    null,
  ],
  strategies: {},
  enemyPools: {},
  status: "approved",
  isPublic: true,
};

const renderTeamEditorFlow = (teamId: string) => {
  return render(
    <MemoryRouter initialEntries={[`/my-teams/${teamId}`]}>
      <PokedexProvider>
        <MovesProvider>
          <ConfirmationProvider>
            <ToastProvider>
              <Routes>
                <Route path="/my-teams/:id" element={<UserTeamEditorPage />} />
              </Routes>
            </ToastProvider>
          </ConfirmationProvider>
        </MovesProvider>
      </PokedexProvider>
    </MemoryRouter>
  );
};

describe("UserTeamEditorPage Integration Flow", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("loads team, allows editing team name, and saves changes", async () => {
    vi.spyOn(teamsService, "getUserTeam").mockResolvedValueOnce(
      structuredClone(mockTeam)
    );
    const updateSpy = vi
      .spyOn(teamsService, "updateUserTeam")
      .mockResolvedValueOnce();

    renderTeamEditorFlow("team-1");

    await waitFor(() => {
      expect(
        screen.queryByText(/loading team editor\.\.\./i)
      ).not.toBeInTheDocument();
    });

    const nameInput = screen.getByLabelText(/team name/i) as HTMLInputElement;
    expect(nameInput.value).toBe("Kanto E4 Speed Clear");

    fireEvent.change(nameInput, { target: { value: "Updated Team Name" } });
    expect(nameInput.value).toBe("Updated Team Name");

    const saveBtn = screen.getByRole("button", { name: /save/i });
    fireEvent.click(saveBtn);

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith(
        "team-1",
        expect.objectContaining({ name: "Updated Team Name" })
      );
    });
  });
});
