import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import {
  resetMockDatabase,
  setupMockDatabase,
} from "@tests/harness/offlineMockHarness";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ConfirmationProvider } from "@/context/ConfirmationContext";
import { MovesProvider } from "@/context/MovesContext";
import { PokedexProvider } from "@/context/PokedexContext";
import { ToastProvider } from "@/context/ToastContext";
import UserTeamEditorPage from "@/pages/my-teams/UserTeamEditorPage";
import * as teamsService from "@/services/teamsService";
import { type Team, TeamSchema } from "@/types/teams";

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
    resetMockDatabase();
    setupMockDatabase();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("loads team, allows editing team metadata, and saves valid payload", async () => {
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
      expect(updateSpy).toHaveBeenCalledTimes(1);
    });

    const [savedId, savedPayload] = updateSpy.mock.calls[0] ?? [];
    expect(savedId).toBe("team-1");
    expect(savedPayload).toEqual(
      expect.objectContaining({
        name: "Updated Team Name",
        region: "Kanto",
      })
    );

    const parsed = TeamSchema.safeParse({ id: savedId, ...savedPayload });
    expect(parsed.success).toBe(true);
  });

  it("edits a Pokémon slot in the roster (Pokémon, item, stats, moves) and saves valid payload", async () => {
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

    // Open Slot 02 (currently empty) from the settings roster grid
    const slot2Btn = screen.getByRole("button", { name: /slot 02/i });
    fireEvent.click(slot2Btn);

    const nameInput = await screen.findByLabelText(/pokémon name/i);
    const itemInput = screen.getByLabelText(/held item/i);
    const natureInput = screen.getByLabelText(/nature/i);
    const abilityInput = screen.getByLabelText(/ability/i);
    const evsInput = screen.getByLabelText(/evs/i);
    const ivsInput = screen.getByLabelText(/ivs/i);
    const move1Input = screen.getByLabelText(/move 1/i);
    const move2Input = screen.getByLabelText(/move 2/i);

    fireEvent.change(nameInput, { target: { value: "Charizard" } });
    fireEvent.change(itemInput, { target: { value: "Choice Specs" } });
    fireEvent.change(natureInput, { target: { value: "Timid" } });
    fireEvent.change(abilityInput, { target: { value: "Solar Power" } });
    fireEvent.change(evsInput, {
      target: { value: "252 SpA / 4 SpD / 252 Spe" },
    });
    fireEvent.change(ivsInput, { target: { value: "31/0/31/31/31/31" } });
    fireEvent.change(move1Input, { target: { value: "Flamethrower" } });
    fireEvent.change(move2Input, { target: { value: "Air Slash" } });

    const applyBtn = screen.getByRole("button", { name: /apply/i });
    fireEvent.click(applyBtn);

    const saveBtn = screen.getByRole("button", { name: /^save$/i });
    fireEvent.click(saveBtn);

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledTimes(1);
    });

    const [savedId, savedPayload] = updateSpy.mock.calls[0] ?? [];
    expect(savedId).toBe("team-1");
    expect(savedPayload?.members?.[0]?.name).toBe("Starmie");
    expect(savedPayload?.members?.[1]).toEqual(
      expect.objectContaining({
        name: "Charizard",
        item: "Choice Specs",
        nature: "Timid",
        ability: "Solar Power",
        evs: "252 SpA / 4 SpD / 252 Spe",
        ivs: "31/0/31/31/31/31",
        moves: ["Flamethrower", "Air Slash"],
        dexId: 6,
      })
    );

    const parsed = TeamSchema.safeParse({ id: savedId, ...savedPayload });
    expect(parsed.success).toBe(true);
  });

  it("creates a strategy step and nested variation for an opponent, saves, and validates with TeamSchema", async () => {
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

    // Expand Kanto -> Lorelei in sidebar and add Dewgong as an enemy
    fireEvent.click(screen.getByRole("button", { name: /kanto/i }));
    fireEvent.click(screen.getByRole("button", { name: /lorelei/i }));
    fireEvent.click(screen.getByRole("button", { name: /\+ add enemy/i }));

    // Select Dewgong in AddEnemyPokemonModal
    const dewgongOption = await screen.findByRole("button", {
      name: /dewgong/i,
    });
    fireEvent.click(dewgongOption);

    // Create first strategy step
    const createStepBtn = await screen.findByRole("button", {
      name: /create first step/i,
    });
    fireEvent.click(createStepBtn);

    const mainInstructions = screen.getByLabelText(/step instructions/i);
    fireEvent.change(mainInstructions, {
      target: { value: "Lead with Starmie and use Thunderbolt." },
    });

    // Open Branching section and add a variation with a nested step
    fireEvent.click(screen.getByRole("button", { name: /branching/i }));
    fireEvent.click(screen.getByRole("button", { name: /\+ add branch/i }));

    const logicTypeSelect = screen.getByLabelText(/logic type/i);
    fireEvent.change(logicTypeSelect, { target: { value: "step" } });

    const triggerNameInput = screen.getByLabelText(/trigger name/i);
    fireEvent.change(triggerNameInput, {
      target: { value: "If Dewgong uses Protect" },
    });

    fireEvent.click(screen.getByRole("button", { name: /\+ add sub-step/i }));

    const allInstructions = screen.getAllByLabelText(/step instructions/i);
    expect(allInstructions).toHaveLength(2);
    const nestedInstructions = allInstructions[1];
    expect(nestedInstructions).toBeDefined();
    if (nestedInstructions) {
      fireEvent.change(nestedInstructions, {
        target: { value: "Use Thunderbolt again to KO." },
      });
    }

    // Save team
    fireEvent.click(screen.getByRole("button", { name: /^save$/i }));

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledTimes(1);
    });

    const [savedId, savedPayload] = updateSpy.mock.calls[0] ?? [];
    expect(savedId).toBe("team-1");
    expect(savedPayload?.enemyPools?.["Lorelei"]).toContain("Dewgong");

    const dewgongSteps = savedPayload?.strategies?.["Lorelei"]?.["Dewgong"];
    expect(dewgongSteps).toHaveLength(1);
    expect(dewgongSteps?.[0]).toEqual(
      expect.objectContaining({
        type: "main",
        player: "Lead with Starmie and use Thunderbolt.",
        variations: [
          expect.objectContaining({
            type: "step",
            name: "If Dewgong uses Protect",
            steps: [
              expect.objectContaining({
                type: "main",
                player: "Use Thunderbolt again to KO.",
              }),
            ],
          }),
        ],
      })
    );

    const parsed = TeamSchema.safeParse({ id: savedId, ...savedPayload });
    expect(parsed.success).toBe(true);
  });
});
