import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  listMockTempTeamsDir,
  readMockTempTeamsFile,
  renderWithAppProviders,
  resetMockDatabase,
  setupMockDatabase,
} from "@tests/harness/offlineMockHarness";
import { Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { z } from "zod";
import MyTeamsPage from "@/pages/my-teams/MyTeamsPage";
import UserTeamEditorPage from "@/pages/my-teams/UserTeamEditorPage";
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

const renderTeamEditorFlow = (teamId: string) =>
  renderWithAppProviders(
    <Routes>
      <Route path="/my-teams/:id" element={<UserTeamEditorPage />} />
    </Routes>,
    { route: `/my-teams/${teamId}` }
  );

const renderMyTeamsFlow = () =>
  renderWithAppProviders(
    <Routes>
      <Route path="/my-teams" element={<MyTeamsPage />} />
      <Route path="/my-teams/:id" element={<UserTeamEditorPage />} />
    </Routes>,
    { route: "/my-teams" }
  );

async function readPersistedTeams(): Promise<Team[]> {
  const raw = await readMockTempTeamsFile();
  const parsed: unknown = JSON.parse(raw);
  const validation = z.array(TeamSchema).safeParse(parsed);
  if (!validation.success) {
    throw new Error(
      `Persisted teams JSON failed TeamSchema validation: ${validation.error.message}`
    );
  }
  return validation.data;
}

describe("UserTeamEditorPage Integration Flow", () => {
  beforeEach(() => {
    resetMockDatabase();
    setupMockDatabase({
      teams: [structuredClone(mockTeam)],
      persistToTempFile: true,
    });
  });

  afterEach(() => {
    resetMockDatabase();
  });

  it("loads team, allows editing team metadata, and saves valid payload to disk", async () => {
    renderTeamEditorFlow("team-1");

    await waitFor(() => {
      expect(
        screen.queryByText(/loading team editor\.\.\./iu)
      ).not.toBeInTheDocument();
    });

    const nameInput = screen.getByLabelText(/team name/iu) as HTMLInputElement;
    expect(nameInput.value).toBe("Kanto E4 Speed Clear");

    fireEvent.change(nameInput, { target: { value: "Updated Team Name" } });
    expect(nameInput.value).toBe("Updated Team Name");

    const saveBtn = screen.getByRole("button", { name: /save/iu });
    fireEvent.click(saveBtn);

    await waitFor(async () => {
      const teams = await readPersistedTeams();
      expect(teams[0]?.name).toBe("Updated Team Name");
    });

    const savedTeams = await readPersistedTeams();
    expect(savedTeams).toHaveLength(1);
    expect(savedTeams[0]).toEqual(
      expect.objectContaining({
        id: "team-1",
        name: "Updated Team Name",
        region: "Kanto",
      })
    );
    expect(savedTeams[0]?.updatedAt).toBeDefined();
    expect(await listMockTempTeamsDir()).toEqual(["eliteFourTeams.json"]);
  });

  it("edits a Pokémon slot in the roster (Pokémon, item, stats, moves) and saves valid payload to disk", async () => {
    renderTeamEditorFlow("team-1");

    await waitFor(() => {
      expect(
        screen.queryByText(/loading team editor\.\.\./iu)
      ).not.toBeInTheDocument();
    });

    // Open Slot 02 (currently empty) from the settings roster grid
    const slot2Btn = screen.getByRole("button", { name: /slot 02/iu });
    fireEvent.click(slot2Btn);

    const nameInput = await screen.findByLabelText(/pokémon name/iu);
    const itemInput = screen.getByLabelText(/held item/iu);
    const natureInput = screen.getByLabelText(/nature/iu);
    const abilityInput = screen.getByLabelText(/ability/iu);
    const evsInput = screen.getByLabelText(/evs/iu);
    const ivsInput = screen.getByLabelText(/ivs/iu);
    const move1Input = screen.getByLabelText(/move 1/iu);
    const move2Input = screen.getByLabelText(/move 2/iu);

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

    const applyBtn = screen.getByRole("button", { name: /apply/iu });
    fireEvent.click(applyBtn);

    const saveBtn = screen.getByRole("button", { name: /^save$/iu });
    fireEvent.click(saveBtn);

    await waitFor(async () => {
      const teams = await readPersistedTeams();
      expect(teams[0]?.members?.[1]?.name).toBe("Charizard");
    });

    const [savedTeam] = await readPersistedTeams();
    expect(savedTeam?.id).toBe("team-1");
    expect(savedTeam?.members?.[0]?.name).toBe("Starmie");
    expect(savedTeam?.members?.[1]).toEqual(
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
  });

  it("creates a strategy step and nested variation for an opponent, saves to disk, and validates with TeamSchema", async () => {
    renderTeamEditorFlow("team-1");

    await waitFor(() => {
      expect(
        screen.queryByText(/loading team editor\.\.\./iu)
      ).not.toBeInTheDocument();
    });

    // Expand Kanto -> Lorelei in sidebar and add Dewgong as an enemy
    const sidebar = screen.getByRole("complementary");
    fireEvent.click(within(sidebar).getByText(/^kanto$/iu));
    fireEvent.click(within(sidebar).getByText(/^lorelei$/iu));
    fireEvent.click(within(sidebar).getByText(/\+ add enemy/iu));

    // Select Dewgong in AddEnemyPokemonModal
    const dewgongOption = await screen.findByText(/^dewgong$/iu);
    fireEvent.click(dewgongOption);

    // Create first strategy step
    const createStepBtn = await screen.findByText(/create first step/iu);
    fireEvent.click(createStepBtn);

    const mainInstructions = screen.getByLabelText(/step instructions/iu);
    fireEvent.change(mainInstructions, {
      target: { value: "Lead with Starmie and use Thunderbolt." },
    });

    // Open Branching section and add a variation with a nested step
    fireEvent.click(screen.getByText(/branching/iu));
    fireEvent.click(screen.getByText(/\+ add branch/iu));

    const logicTypeSelect = screen.getByLabelText(/logic type/iu);
    fireEvent.change(logicTypeSelect, { target: { value: "step" } });

    const triggerNameInput = screen.getByLabelText(/trigger name/iu);
    fireEvent.change(triggerNameInput, {
      target: { value: "If Dewgong uses Protect" },
    });

    fireEvent.click(screen.getByText(/\+ add sub-step/iu));

    const allInstructions = screen.getAllByLabelText(/step instructions/iu);
    expect(allInstructions).toHaveLength(2);
    const [, nestedInstructions] = allInstructions;
    expect(nestedInstructions).toBeDefined();
    if (nestedInstructions) {
      fireEvent.change(nestedInstructions, {
        target: { value: "Use Thunderbolt again to KO." },
      });
    }

    // Save team
    fireEvent.click(screen.getByText(/^save$/iu));

    await waitFor(async () => {
      const teams = await readPersistedTeams();
      expect(teams[0]?.enemyPools?.["Lorelei"]).toContain("Dewgong");
    });

    const [savedTeam] = await readPersistedTeams();
    expect(savedTeam?.id).toBe("team-1");
    expect(savedTeam?.enemyPools?.["Lorelei"]).toContain("Dewgong");

    const dewgongSteps = savedTeam?.strategies?.["Lorelei"]?.["Dewgong"];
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
  });
});

describe("MyTeamsPage Integration Flow", () => {
  beforeEach(() => {
    resetMockDatabase();
    setupMockDatabase({
      teams: [structuredClone(mockTeam)],
      persistToTempFile: true,
    });
  });

  afterEach(() => {
    resetMockDatabase();
  });

  it("validates empty/whitespace team name, creates a new team via CreateTeamModal, persists to JSON, and navigates to /my-teams/:id", async () => {
    const user = userEvent.setup();
    renderMyTeamsFlow();

    expect(
      await screen.findByRole("heading", { name: /my teams/iu })
    ).toBeInTheDocument();
    expect(await screen.findByText("Kanto E4 Speed Clear")).toBeInTheDocument();

    // Open CreateTeamModal
    await user.click(screen.getByRole("button", { name: /create new team/iu }));
    expect(
      screen.getByRole("heading", { name: /create new team/iu })
    ).toBeInTheDocument();

    const nameInput = screen.getByLabelText(/team name/iu);
    const submitBtn = screen.getByRole("button", { name: /^create team$/iu });

    // Whitespace-only name triggers action validation error
    await user.type(nameInput, "   ");
    await user.click(submitBtn);
    expect(
      await screen.findByText(/team name is required/iu)
    ).toBeInTheDocument();
    expect(await readPersistedTeams()).toHaveLength(1);

    // Valid name creates the team, persists to eliteFourTeams.json, and navigates to /my-teams/:id
    await user.clear(nameInput);
    await user.type(nameInput, "Johto Farm Team");
    await user.click(submitBtn);

    await waitFor(async () => {
      const teams = await readPersistedTeams();
      expect(teams).toHaveLength(2);
      expect(teams.some((t) => t.name === "Johto Farm Team")).toBe(true);
    });

    // Verify navigation to UserTeamEditorPage for the new team
    const editorNameInput = (await screen.findByLabelText(
      /team name/iu
    )) as HTMLInputElement;
    expect(editorNameInput.value).toBe("Johto Farm Team");
    expect(await listMockTempTeamsDir()).toEqual(["eliteFourTeams.json"]);
  });

  it("deletes a team through the real ConfirmationModal (Cancel keeps it, Confirm removes it from UI and disk)", async () => {
    const user = userEvent.setup();
    renderMyTeamsFlow();

    const teamHeading = await screen.findByRole("heading", {
      name: "Kanto E4 Speed Clear",
    });
    expect(teamHeading).toBeInTheDocument();

    // Locate the card's delete button (the sibling button without an Edit Strategies aria-label)
    const cardRoot =
      teamHeading.closest("div")?.parentElement?.parentElement?.parentElement;
    expect(cardRoot).not.toBeNull();
    const deleteBtn = within(cardRoot as HTMLElement)
      .getAllByRole("button")
      .find((btn) => !btn.getAttribute("aria-label"));
    expect(deleteBtn).toBeDefined();

    // 1. Open ConfirmationModal and click Cancel
    await user.click(deleteBtn as HTMLButtonElement);
    const cancelDialog = await screen.findByRole("dialog");
    expect(
      within(cancelDialog).getByRole("heading", { name: /delete team/iu })
    ).toBeInTheDocument();
    expect(
      within(cancelDialog).getByText(
        /are you sure you want to delete this team/iu
      )
    ).toBeInTheDocument();

    await user.click(
      within(cancelDialog).getByRole("button", { name: /cancel/iu })
    );
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(screen.getByText("Kanto E4 Speed Clear")).toBeInTheDocument();
    expect(await readPersistedTeams()).toHaveLength(1);

    // 2. Open ConfirmationModal again and click Delete
    await user.click(deleteBtn as HTMLButtonElement);
    const confirmDialog = await screen.findByRole("dialog");
    await user.click(
      within(confirmDialog).getByRole("button", { name: /^delete$/iu })
    );

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(
        screen.queryByText("Kanto E4 Speed Clear")
      ).not.toBeInTheDocument();
    });

    await waitFor(async () => {
      expect(await readPersistedTeams()).toHaveLength(0);
    });
    expect(
      screen.getByText(/you haven't created any teams yet/iu)
    ).toBeInTheDocument();
  });
});
