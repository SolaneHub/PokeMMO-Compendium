import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  failNextFetch,
  getFetchCallCount,
  listMockTempTeamsDir,
  readMockTempTeamsFile,
  renderWithAppProviders,
  resetMockDatabase,
  setupMockDatabase,
} from "@tests/harness/offlineMockHarness";
import { Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import MyTeamsPage from "@/pages/my-teams/MyTeamsPage";
import UserTeamEditorPage from "@/pages/my-teams/UserTeamEditorPage";
import {
  type MemberStrategyFile,
  MemberStrategyFileSchema,
  type Team,
  type TeamSummary,
  TeamSummarySchema,
} from "@/types/teams";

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

async function readPersistedIndex(): Promise<TeamSummary[]> {
  const raw = await readMockTempTeamsFile("index.json");
  const parsed: unknown = JSON.parse(raw);
  const validation = z.array(TeamSummarySchema).safeParse(parsed);
  if (!validation.success) {
    throw new Error(
      `Persisted index JSON failed TeamSummarySchema validation: ${validation.error.message}`
    );
  }
  return validation.data;
}

async function readPersistedMemberFile(
  relPath: string
): Promise<MemberStrategyFile> {
  const raw = await readMockTempTeamsFile(relPath);
  const parsed: unknown = JSON.parse(raw);
  return MemberStrategyFileSchema.parse(parsed);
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
    vi.unstubAllEnvs();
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
      const teams = await readPersistedIndex();
      expect(teams[0]?.name).toBe("Updated Team Name");
    });

    const savedTeams = await readPersistedIndex();
    expect(savedTeams).toHaveLength(1);
    expect(savedTeams[0]).toEqual(
      expect.objectContaining({
        id: "team-1",
        name: "Updated Team Name",
        region: "Kanto",
      })
    );
    expect(savedTeams[0]?.updatedAt).toBeDefined();
    expect(await listMockTempTeamsDir()).toEqual(["index.json"]);
  });

  it("edits a Pokémon slot in the roster (Pokémon, item, stats, moves) and saves valid payload to disk", async () => {
    renderTeamEditorFlow("team-1");

    await waitFor(() => {
      expect(
        screen.queryByText(/loading team editor\.\.\./iu)
      ).not.toBeInTheDocument();
    });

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

    fireEvent.click(screen.getByRole("button", { name: /apply/iu }));
    fireEvent.click(screen.getByRole("button", { name: /^save$/iu }));

    await waitFor(async () => {
      const teams = await readPersistedIndex();
      expect(teams[0]?.members?.[1]?.name).toBe("Charizard");
    });

    const [savedTeam] = await readPersistedIndex();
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
      })
    );
  });

  it("creates a strategy step and nested variation for an opponent, saves split file to disk, and updates index coverage", async () => {
    renderTeamEditorFlow("team-1");

    await waitFor(() => {
      expect(
        screen.queryByText(/loading team editor\.\.\./iu)
      ).not.toBeInTheDocument();
    });

    const sidebar = screen.getByRole("complementary");
    fireEvent.click(within(sidebar).getByText(/^kanto$/iu));
    fireEvent.click(within(sidebar).getByText(/^lorelei$/iu));
    fireEvent.click(within(sidebar).getByText(/\+ add enemy/iu));

    const dewgongOption = await screen.findByText(/^dewgong$/iu);
    fireEvent.click(dewgongOption);

    const createStepBtn = await screen.findByText(/create first step/iu);
    fireEvent.click(createStepBtn);

    const mainInstructions = screen.getByLabelText(/step instructions/iu);
    fireEvent.change(mainInstructions, {
      target: { value: "Lead with Starmie and use Thunderbolt." },
    });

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
    if (nestedInstructions) {
      fireEvent.change(nestedInstructions, {
        target: { value: "Use Thunderbolt again to KO." },
      });
    }

    fireEvent.click(screen.getByText(/^save$/iu));

    await waitFor(async () => {
      const index = await readPersistedIndex();
      expect(index[0]?.coverage?.["Kanto"]).toEqual(["Lorelei"]);
    });

    const loreleiFile = await readPersistedMemberFile(
      "team-1/kanto/lorelei.json"
    );
    expect(loreleiFile.enemyPool).toEqual(["Dewgong"]);

    const dewgongSteps = loreleiFile.strategies["Dewgong"];
    expect(dewgongSteps).toHaveLength(1);
    expect(dewgongSteps?.[0]).toEqual({
      player: "Lead with Starmie and use Thunderbolt.",
      variations: [
        {
          name: "If Dewgong uses Protect",
          steps: [
            {
              player: "Use Thunderbolt again to KO.",
            },
          ],
        },
      ],
    });
  });

  it("shows error feedback on save failure without corrupting persisted data and persists on retry", async () => {
    renderTeamEditorFlow("team-1");

    await waitFor(() => {
      expect(
        screen.queryByText(/loading team editor\.\.\./iu)
      ).not.toBeInTheDocument();
    });

    const nameInput = screen.getByLabelText(/team name/iu) as HTMLInputElement;
    fireEvent.change(nameInput, { target: { value: "Retried Team Name" } });

    failNextFetch("/__local-api/teams", 500);

    const saveBtn = screen.getByRole("button", { name: /^save$/iu });
    fireEvent.click(saveBtn);

    expect(
      await screen.findByText(/failed to save team/iu)
    ).toBeInTheDocument();

    const afterFailure = await readPersistedIndex();
    expect(afterFailure).toHaveLength(1);
    expect(afterFailure[0]?.id).toBe("team-1");
    expect(afterFailure[0]?.name).toBe("Kanto E4 Speed Clear");

    fireEvent.click(saveBtn);

    await waitFor(async () => {
      const afterRetry = await readPersistedIndex();
      expect(afterRetry[0]?.name).toBe("Retried Team Name");
    });
    expect(
      await screen.findByText(/team saved successfully/iu)
    ).toBeInTheDocument();
    expect(getFetchCallCount("/__local-api/teams")).toBe(2);
  });

  it("refuses to persist changes outside of DEV mode without modifying disk state", async () => {
    renderTeamEditorFlow("team-1");

    await waitFor(() => {
      expect(
        screen.queryByText(/loading team editor\.\.\./iu)
      ).not.toBeInTheDocument();
    });

    vi.stubEnv("DEV", false);
    const nameInput = screen.getByLabelText(/team name/iu) as HTMLInputElement;
    fireEvent.change(nameInput, { target: { value: "Prod Attempt" } });

    const callsBefore = getFetchCallCount("/__local-api/teams");
    fireEvent.click(screen.getByRole("button", { name: /^save$/iu }));

    expect(
      await screen.findByText(/failed to save team/iu)
    ).toBeInTheDocument();
    expect(getFetchCallCount("/__local-api/teams")).toBe(callsBefore);

    const persisted = await readPersistedIndex();
    expect(persisted[0]?.name).toBe("Kanto E4 Speed Clear");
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
    vi.unstubAllEnvs();
    resetMockDatabase();
  });

  it("validates empty/whitespace team name, creates a new team via CreateTeamModal, persists to index.json, and navigates to /my-teams/:id", async () => {
    const user = userEvent.setup();
    renderMyTeamsFlow();

    expect(
      await screen.findByRole("heading", { name: /my teams/iu })
    ).toBeInTheDocument();
    expect(await screen.findByText("Kanto E4 Speed Clear")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /create new team/iu }));
    expect(
      screen.getByRole("heading", { name: /create new team/iu })
    ).toBeInTheDocument();

    const nameInput = screen.getByLabelText(/team name/iu);
    const submitBtn = screen.getByRole("button", { name: /^create team$/iu });

    await user.type(nameInput, "   ");
    await user.click(submitBtn);
    expect(
      await screen.findByText(/team name is required/iu)
    ).toBeInTheDocument();
    expect(await readPersistedIndex()).toHaveLength(1);

    await user.clear(nameInput);
    await user.type(nameInput, "Johto Farm Team");
    await user.click(submitBtn);

    await waitFor(async () => {
      const teams = await readPersistedIndex();
      expect(teams).toHaveLength(2);
      expect(teams.some((t) => t.name === "Johto Farm Team")).toBe(true);
    });

    const editorNameInput = (await screen.findByLabelText(
      /team name/iu
    )) as HTMLInputElement;
    expect(editorNameInput.value).toBe("Johto Farm Team");
    expect(await listMockTempTeamsDir()).toEqual(["index.json"]);
  });

  it("deletes a team through the real ConfirmationModal (Cancel keeps it, Confirm removes it from UI and disk)", async () => {
    const user = userEvent.setup();
    renderMyTeamsFlow();

    const teamHeading = await screen.findByRole("heading", {
      name: "Kanto E4 Speed Clear",
    });
    expect(teamHeading).toBeInTheDocument();

    const deleteBtn = screen.getByRole("button", {
      name: /delete kanto e4 speed clear/iu,
    });

    await user.click(deleteBtn);
    const cancelDialog = await screen.findByRole("dialog");
    await user.click(
      within(cancelDialog).getByRole("button", { name: /cancel/iu })
    );
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(screen.getByText("Kanto E4 Speed Clear")).toBeInTheDocument();
    expect(await readPersistedIndex()).toHaveLength(1);

    await user.click(deleteBtn);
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
      expect(await readPersistedIndex()).toHaveLength(0);
    });
    expect(
      screen.getByText(/you haven't created any teams yet/iu)
    ).toBeInTheDocument();
  });
});
