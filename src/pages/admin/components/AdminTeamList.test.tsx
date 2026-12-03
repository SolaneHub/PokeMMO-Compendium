import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMockTeam, createMockTeamMember } from "@tests/harness/factories";
import {
  getMockDatabaseState,
  renderWithAppProviders,
  resetMockDatabase,
  seedMockTeam,
  setupMockDatabase,
  wireMockDatabaseToFirestore,
} from "@tests/harness/offlineMockHarness";
import * as firestoreLite from "firebase/firestore/lite";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Team } from "@/types/teams";

import AdminTeamList from "./AdminTeamList";

function seedAdminTeams(teams: Team[]) {
  getMockDatabaseState().rawCollections.get("elite_four_teams")?.clear();
  getMockDatabaseState().teams.clear();
  for (const team of teams) {
    seedMockTeam(team);
  }
}

describe("AdminTeamList component", () => {
  const mockTeamPending = createMockTeam({
    id: "1",
    name: "Pending Team",
    status: "pending",
    isPublic: false,
    userId: "user123",
    members: [createMockTeamMember({ name: "Pikachu" })],
    region: "Kanto",
  });

  const mockTeamApproved = createMockTeam({
    id: "2",
    name: "Approved Team",
    status: "approved",
    isPublic: true,
    userId: "user456",
    members: [],
    region: "Sinnoh",
  });

  const mockTeamDraft = createMockTeam({
    id: "3",
    name: "Draft Team",
    status: "draft",
    isPublic: false,
    userId: "user789",
    members: [],
    region: "Hoenn",
  });

  const mockTeamRejected = createMockTeam({
    id: "4",
    name: "Rejected Team",
    status: "rejected",
    isPublic: false,
    userId: "user999",
    members: [],
    region: "Unova",
  });

  beforeEach(() => {
    vi.clearAllMocks();
    resetMockDatabase();
    setupMockDatabase();
    vi.spyOn(console, "error").mockImplementation(() => {
      /* noop */
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders loading state initially", async () => {
    renderWithAppProviders(<AdminTeamList status="pending" />);

    expect(screen.getByText(/Loading pending teams/i)).toBeInTheDocument();

    await waitFor(() => {
      expect(
        screen.queryByText(/Loading pending teams/i)
      ).not.toBeInTheDocument();
    });
  });

  it("shows error state when Firestore query fails and recovers on retry", async () => {
    const user = userEvent.setup();
    wireMockDatabaseToFirestore();
    vi.spyOn(firestoreLite, "getDocs").mockRejectedValueOnce(
      new Error("Network Error")
    );

    renderWithAppProviders(<AdminTeamList status="pending" />, {
      skipFirestoreWire: true,
    });

    await waitFor(() => {
      expect(screen.getByText("Error loading teams")).toBeInTheDocument();
      expect(screen.getByText("Network Error")).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: "Retry" }));

    await waitFor(() => {
      expect(screen.queryByText("Error loading teams")).not.toBeInTheDocument();
    });
  });

  it("renders all teams when status is 'all' and handles Publish", async () => {
    const user = userEvent.setup();
    seedAdminTeams([mockTeamDraft]);

    renderWithAppProviders(<AdminTeamList status="all" />);

    await waitFor(() => {
      expect(screen.getByText("Draft Team")).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: "Publish" }));

    const dialog = await screen.findByRole("dialog");
    await user.click(
      within(dialog).getByRole("button", { name: "Reset to Pending" })
    );

    await waitFor(() => {
      expect(
        screen.getByText(/reset to pendinged successfully/i)
      ).toBeInTheDocument();
    });
    expect(getMockDatabaseState().teams.get("3")?.status).toBe("pending");
  });

  it("renders pending teams and handles Approve and Reject error", async () => {
    const user = userEvent.setup();
    seedAdminTeams([mockTeamPending]);

    renderWithAppProviders(<AdminTeamList status="pending" />);

    await waitFor(() => {
      expect(screen.getByText("Pending Team")).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: "Approve" }));
    const approveDialog = await screen.findByRole("dialog");
    await user.click(
      within(approveDialog).getByRole("button", { name: "Approve" })
    );

    await waitFor(() => {
      expect(screen.getByText(/approveed successfully/i)).toBeInTheDocument();
    });
    expect(screen.queryByText("Pending Team")).not.toBeInTheDocument();
  });

  it("handles Reject error by showing an error toast", async () => {
    const user = userEvent.setup();
    seedAdminTeams([mockTeamPending]);

    renderWithAppProviders(<AdminTeamList status="pending" />);

    await waitFor(() => {
      expect(screen.getByText("Pending Team")).toBeInTheDocument();
    });

    vi.spyOn(firestoreLite, "updateDoc").mockRejectedValueOnce(
      new Error("Firebase err")
    );

    await user.click(screen.getByRole("button", { name: "Reject" }));
    const rejectDialog = await screen.findByRole("dialog");
    await user.click(
      within(rejectDialog).getByRole("button", { name: "Reject" })
    );

    await waitFor(() => {
      expect(screen.getByText(/Failed to reject team/i)).toBeInTheDocument();
    });
  });

  it("handles cancel in confirmation dialog without updating status", async () => {
    const user = userEvent.setup();
    seedAdminTeams([mockTeamPending]);

    renderWithAppProviders(<AdminTeamList status="pending" />);

    await waitFor(() => {
      expect(screen.getByText("Pending Team")).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: "Approve" }));
    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(screen.getByText("Pending Team")).toBeInTheDocument();
  });

  it("handles Revoke Approval for approved teams", async () => {
    const user = userEvent.setup();
    seedAdminTeams([mockTeamApproved]);

    renderWithAppProviders(<AdminTeamList status="approved" />);

    await waitFor(() => {
      expect(screen.getByText("Approved Team")).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: "Revoke Approval" }));
    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Reject" }));

    await waitFor(() => {
      expect(screen.queryByText("Approved Team")).not.toBeInTheDocument();
    });
  });

  it("handles Move to Pending for rejected teams", async () => {
    const user = userEvent.setup();
    seedAdminTeams([mockTeamRejected]);

    renderWithAppProviders(<AdminTeamList status="rejected" />);

    await waitFor(() => {
      expect(screen.getByText("Rejected Team")).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: "Move to Pending" }));
    const dialog = await screen.findByRole("dialog");
    await user.click(
      within(dialog).getByRole("button", { name: "Reset to Pending" })
    );

    await waitFor(() => {
      expect(screen.queryByText("Rejected Team")).not.toBeInTheDocument();
    });
  });

  it("handles Team Deletion", async () => {
    const user = userEvent.setup();
    seedAdminTeams([mockTeamPending]);

    renderWithAppProviders(<AdminTeamList status="pending" />);

    await waitFor(() => {
      expect(screen.getByText("Pending Team")).toBeInTheDocument();
    });

    const buttons = screen.getAllByRole("button");
    const deleteBtn = buttons.at(-1);
    if (deleteBtn) {
      await user.click(deleteBtn);
    }

    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Delete" }));

    await waitFor(() => {
      expect(screen.getByText(/deleted successfully/i)).toBeInTheDocument();
    });
    expect(screen.queryByText("Pending Team")).not.toBeInTheDocument();
  });

  it("shows error toast when team deletion fails", async () => {
    const user = userEvent.setup();
    seedAdminTeams([mockTeamPending]);

    renderWithAppProviders(<AdminTeamList status="pending" />);

    await waitFor(() => {
      expect(screen.getByText("Pending Team")).toBeInTheDocument();
    });

    vi.spyOn(firestoreLite, "deleteDoc").mockRejectedValueOnce(
      new Error("Err")
    );

    const buttons = screen.getAllByRole("button");
    const deleteBtn = buttons.at(-1);
    if (deleteBtn) {
      await user.click(deleteBtn);
    }

    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Delete" }));

    await waitFor(() => {
      expect(screen.getByText("Failed to delete team.")).toBeInTheDocument();
    });
  });
});
