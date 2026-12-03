import { fireEvent, screen, waitFor } from "@testing-library/react";
import {
  getMockDatabaseState,
  renderWithAppProviders,
  resetMockDatabase,
  setupMockDatabase,
  wireMockDatabaseToFirestore,
} from "@tests/harness/offlineMockHarness";
import * as firestoreLite from "firebase/firestore/lite";
import { Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import UserTeamEditorPage from "@/pages/my-teams/UserTeamEditorPage";

const renderTeamEditorFlow = (teamId: string) => {
  return renderWithAppProviders(
    <Routes>
      <Route path="/my-teams/:id" element={<UserTeamEditorPage />} />
    </Routes>,
    {
      route: `/my-teams/${teamId}`,
      user: { uid: "trainer-pro-1", email: "pro@example.com" },
    }
  );
};

describe("UserTeamEditorPage Integration Flow", () => {
  beforeEach(() => {
    resetMockDatabase();
    setupMockDatabase();
  });

  it("loads team from offline harness, allows editing team name, and saves changes", async () => {
    renderTeamEditorFlow("team-kanto-elite4-lorelei");

    // 1. Wait for team data to load
    await waitFor(() => {
      expect(
        screen.queryByText(/loading team editor\.\.\./i)
      ).not.toBeInTheDocument();
    });

    // Verify team name input exists and has current value
    const nameInput = screen.getByLabelText(/team name/i) as HTMLInputElement;
    expect(nameInput).toBeInTheDocument();
    expect(nameInput.value).toBe("Kanto E4 Speed Clear (Lorelei Counter)");

    // Verify Active Roster slots are rendered (Starmie, Cloyster, Charizard)
    expect(screen.getAllByText("Starmie").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Cloyster").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Charizard").length).toBeGreaterThan(0);

    // 2. Edit team name
    fireEvent.change(nameInput, {
      target: { value: "Updated Speed Clear Team" },
    });
    expect(nameInput.value).toBe("Updated Speed Clear Team");

    // 3. Click Save button
    const saveButton = screen.getByRole("button", { name: /^save$/i });
    fireEvent.click(saveButton);

    // 4. Verify database state was updated and success notification appeared
    expect(
      await screen.findByText(/team saved successfully!/i)
    ).toBeInTheDocument();

    const updatedTeam = getMockDatabaseState().teams.get(
      "team-kanto-elite4-lorelei"
    );
    expect(updatedTeam?.name).toBe("Updated Speed Clear Team");
  });

  it("navigates into strategy editor for Dewgong under Lorelei and displays strategy steps", async () => {
    renderTeamEditorFlow("team-kanto-elite4-lorelei");

    await waitFor(() => {
      expect(
        screen.queryByText(/loading team editor\.\.\./i)
      ).not.toBeInTheDocument();
    });

    // In Battle Plans sidebar: expand Kanto -> Lorelei -> Dewgong
    const kantoRegionBtn = screen.getByRole("button", { name: /kanto/i });
    fireEvent.click(kantoRegionBtn);

    const loreleiMemberBtn = await screen.findByRole("button", {
      name: /lorelei/i,
    });
    fireEvent.click(loreleiMemberBtn);

    const dewgongItemBtn = await screen.findByRole("button", {
      name: /dewgong/i,
    });
    fireEvent.click(dewgongItemBtn);

    // Should switch to strategy view with StrategyEditor
    await waitFor(() => {
      expect(screen.getByText(/vs\./i)).toBeInTheDocument();
      expect(
        screen.getByText(/define your turn-by-turn strategy\./i)
      ).toBeInTheDocument();
    });

    // Strategy step textarea / input should contain step text
    expect(
      screen.getByDisplayValue(
        /lead with cloyster\. use shell smash on turn 1\./i
      )
    ).toBeInTheDocument();
  });

  it("redirects to /my-teams and shows error toast when team is not found", async () => {
    renderWithAppProviders(
      <Routes>
        <Route path="/my-teams/:id" element={<UserTeamEditorPage />} />
        <Route path="/my-teams" element={<div>My Teams List</div>} />
      </Routes>,
      {
        route: "/my-teams/non-existent-team",
        user: { uid: "trainer-pro-1", email: "pro@example.com" },
      }
    );

    expect(await screen.findByText("My Teams List")).toBeInTheDocument();
    expect(screen.getByText(/team not found/i)).toBeInTheDocument();
  });

  it("shows error toast when saving team fails", async () => {
    renderTeamEditorFlow("team-kanto-elite4-lorelei");

    await waitFor(() => {
      expect(
        screen.queryByText(/loading team editor\.\.\./i)
      ).not.toBeInTheDocument();
    });

    wireMockDatabaseToFirestore();
    vi.mocked(firestoreLite.updateDoc).mockRejectedValueOnce(
      new Error("Save failed")
    );

    const saveButton = screen.getByRole("button", { name: /^save$/i });
    fireEvent.click(saveButton);

    expect(
      await screen.findByText(/failed to save team\. data might be invalid\./i)
    ).toBeInTheDocument();
  });
});
