import { fireEvent, screen, waitFor } from "@testing-library/react";
import {
  getMockDatabaseState,
  renderWithAppProviders,
  resetMockDatabase,
  seedMockTeam,
  setupMockDatabase,
} from "@tests/harness/offlineMockHarness";
import type { RouteObject } from "react-router-dom";
import { beforeEach, describe, expect, it } from "vitest";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import { getAllApprovedTeams } from "@/firebase/services/teamsService";
import { clearQueryCache, fetchDataQuery } from "@/hooks/useDataQuery";
import AdminDashboardPage from "@/pages/admin/dashboard/AdminDashboardPage";
import AuthPage from "@/pages/auth/AuthPage";
import MyTeamsPage from "@/pages/my-teams/MyTeamsPage";
import { myTeamsLoader } from "@/pages/my-teams/myTeamsLoader";
import UserTeamEditorPage from "@/pages/my-teams/UserTeamEditorPage";
import { TeamSchema } from "@/types/teams";

const buildAppRoutes = (): RouteObject[] => [
  {
    path: "/",
    element: <h1>Home Page</h1>,
  },
  {
    path: "/login",
    element: <AuthPage />,
  },
  {
    path: "/my-teams",
    loader: myTeamsLoader,
    element: (
      <ProtectedRoute>
        <MyTeamsPage />
      </ProtectedRoute>
    ),
  },
  {
    path: "/my-teams/:id",
    element: (
      <ProtectedRoute>
        <UserTeamEditorPage />
      </ProtectedRoute>
    ),
  },
  {
    path: "/admin/dashboard",
    element: (
      <ProtectedRoute adminOnly>
        <AdminDashboardPage />
      </ProtectedRoute>
    ),
  },
];

describe("Auth, ProtectedRoute, MyTeams, and AdminDashboard Integration Flows", () => {
  beforeEach(() => {
    clearQueryCache();
    resetMockDatabase();
    setupMockDatabase();
  });

  it("redirects anonymous user from /my-teams and /admin/dashboard to /login", async () => {
    renderWithAppProviders(null, {
      route: "/my-teams",
      user: null,
      routes: buildAppRoutes(),
    });

    expect(
      await screen.findByRole("heading", { name: /^welcome$/i })
    ).toBeInTheDocument();

    renderWithAppProviders(null, {
      route: "/admin/dashboard",
      user: null,
      routes: buildAppRoutes(),
    });

    expect(
      (await screen.findAllByRole("heading", { name: /^welcome$/i })).length
    ).toBeGreaterThan(0);
  });

  it("redirects non-admin authenticated user from /admin/dashboard to home", async () => {
    renderWithAppProviders(null, {
      route: "/admin/dashboard",
      user: { uid: "trainer-pro-1", email: "pro@example.com" },
      isAdmin: false,
      routes: buildAppRoutes(),
    });

    expect(
      await screen.findByRole("heading", { name: /home page/i })
    ).toBeInTheDocument();
  });

  it("allows authenticated user to view, create, and delete teams on MyTeamsPage", async () => {
    renderWithAppProviders(null, {
      route: "/my-teams",
      user: { uid: "trainer-pro-1", email: "pro@example.com" },
      routes: buildAppRoutes(),
    });

    // Existing team owned by trainer-pro-1 should appear
    expect(
      await screen.findByText("Kanto E4 Speed Clear (Lorelei Counter)")
    ).toBeInTheDocument();

    // Delete the existing team via confirmation modal (icon-only delete button)
    const deleteButton = screen.getByRole("button", { name: "" });
    fireEvent.click(deleteButton);

    const confirmDeleteBtn = await screen.findByRole("button", {
      name: /^delete$/i,
    });
    fireEvent.click(confirmDeleteBtn);

    expect(
      await screen.findByText(/team deleted successfully\./i)
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(
        getMockDatabaseState().teams.has("team-kanto-elite4-lorelei")
      ).toBe(false);
    });

    // Create a new team
    const createBtn = screen.getByRole("button", {
      name: /create new team/i,
    });
    fireEvent.click(createBtn);

    const teamNameInput = await screen.findByLabelText(/team name/i);
    fireEvent.change(teamNameInput, {
      target: { value: "Hoenn Rerun Squad" },
    });

    const submitCreateBtn = screen.getByRole("button", {
      name: /^create team$/i,
    });
    fireEvent.click(submitCreateBtn);

    // Navigates to UserTeamEditorPage for the newly created team
    await waitFor(() => {
      const created = Array.from(getMockDatabaseState().teams.values()).find(
        (t) => t.name === "Hoenn Rerun Squad"
      );
      expect(created).toBeDefined();
    });

    const newTeamInput = (await screen.findByLabelText(
      /team name/i
    )) as HTMLInputElement;
    expect(newTeamInput.value).toBe("Hoenn Rerun Squad");
  });

  it("allows admin user to approve and reject pending teams on AdminDashboardPage", async () => {
    seedMockTeam(
      TeamSchema.parse({
        id: "team-pending-approve",
        userId: "trainer-1",
        name: "Pending Approve Squad",
        region: "Kanto",
        status: "pending",
        isPublic: false,
        members: [],
      })
    );
    seedMockTeam(
      TeamSchema.parse({
        id: "team-pending-reject",
        userId: "trainer-2",
        name: "Pending Reject Squad",
        region: "Hoenn",
        status: "pending",
        isPublic: false,
        members: [],
      })
    );

    renderWithAppProviders(null, {
      route: "/admin/dashboard",
      user: { uid: "admin-1", email: "admin@example.com" },
      isAdmin: true,
      routes: buildAppRoutes(),
    });

    expect(
      await screen.findByRole("heading", { name: /admin dashboard/i })
    ).toBeInTheDocument();

    // Switch to Pending tab
    const pendingTab = screen.getByRole("button", { name: /^pending$/i });
    fireEvent.click(pendingTab);

    expect(
      await screen.findByText("Pending Approve Squad")
    ).toBeInTheDocument();
    expect(screen.getByText("Pending Reject Squad")).toBeInTheDocument();

    // Approve first pending team
    const approveButtons = screen.getAllByRole("button", {
      name: /^approve$/i,
    });
    const firstApprove = approveButtons[0];
    expect(firstApprove).toBeDefined();
    if (firstApprove) {
      fireEvent.click(firstApprove);
    }

    const allApproveButtons = await screen.findAllByRole("button", {
      name: /^approve$/i,
    });
    const modalConfirmApprove = allApproveButtons.at(-1);
    expect(modalConfirmApprove).toBeDefined();
    if (modalConfirmApprove) {
      fireEvent.click(modalConfirmApprove);
    }

    await waitFor(() => {
      expect(
        getMockDatabaseState().teams.get("team-pending-approve")?.status
      ).toBe("approved");
    });

    // Reject remaining pending team
    const rejectBtn = await screen.findByRole("button", { name: /^reject$/i });
    fireEvent.click(rejectBtn);

    const allRejectButtons = await screen.findAllByRole("button", {
      name: /^reject$/i,
    });
    const modalConfirmReject = allRejectButtons.at(-1);
    if (modalConfirmReject) {
      fireEvent.click(modalConfirmReject);
    }

    await waitFor(() => {
      expect(
        getMockDatabaseState().teams.get("team-pending-reject")?.status
      ).toBe("rejected");
    });
  });

  it("invalidates teams:approved cache when admin approves a pending team", async () => {
    seedMockTeam(
      TeamSchema.parse({
        id: "team-cache-invalidation",
        userId: "trainer-3",
        name: "Cache Invalidation Squad",
        region: "Sinnoh",
        status: "pending",
        isPublic: false,
        members: [],
      })
    );

    const initialApproved = await fetchDataQuery(
      "teams:approved",
      getAllApprovedTeams,
      { ttl: 1000 * 60 * 10 }
    );
    expect(
      initialApproved.some((team) => team.id === "team-cache-invalidation")
    ).toBe(false);

    renderWithAppProviders(null, {
      route: "/admin/dashboard",
      user: { uid: "admin-1", email: "admin@example.com" },
      isAdmin: true,
      routes: buildAppRoutes(),
    });

    expect(
      await screen.findByRole("heading", { name: /admin dashboard/i })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^pending$/i }));
    expect(
      await screen.findByText("Cache Invalidation Squad")
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^approve$/i }));

    const allApproveButtons = await screen.findAllByRole("button", {
      name: /^approve$/i,
    });
    const modalConfirmApprove = allApproveButtons.at(-1);
    expect(modalConfirmApprove).toBeDefined();
    if (modalConfirmApprove) {
      fireEvent.click(modalConfirmApprove);
    }

    await waitFor(() => {
      expect(
        getMockDatabaseState().teams.get("team-cache-invalidation")?.status
      ).toBe("approved");
    });

    const refreshedApproved = await fetchDataQuery(
      "teams:approved",
      getAllApprovedTeams,
      { ttl: 1000 * 60 * 10 }
    );
    expect(
      refreshedApproved.some((team) => team.id === "team-cache-invalidation")
    ).toBe(true);
  });
});
