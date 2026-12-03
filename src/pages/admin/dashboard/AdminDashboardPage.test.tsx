import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import * as AuthContext from "@/context/AuthContext";
import * as ConfirmationContext from "@/context/ConfirmationContext";
import * as MovesContext from "@/context/MovesContext";
import * as PokedexContext from "@/context/PokedexContext";
import * as ToastContext from "@/context/ToastContext";
import {
  createMockAppUser,
  createMockAuthContext,
  createMockMovesContext,
  createMockPokedexContext,
} from "@/test/factories";

import AdminDashboardPage from "./AdminDashboardPage";

vi.mock("@/context/AuthContext");
vi.mock("@/context/ConfirmationContext");
vi.mock("@/context/MovesContext");
vi.mock("@/context/PokedexContext");
vi.mock("@/context/ToastContext");
vi.mock("@/firebase/services/movesService");
vi.mock("@/firebase/services/pokedexService");
vi.mock("@/pages/admin/components/AdminTeamList", () => ({
  default: () => <div data-testid="admin-team-list" />,
}));

describe("AdminDashboardPage", () => {
  const showToastMock = vi.fn();
  const confirmMock = vi.fn().mockResolvedValue(true);

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(ToastContext.useToast).mockReturnValue(showToastMock);
    vi.mocked(ConfirmationContext.useConfirm).mockReturnValue(confirmMock);
    vi.mocked(PokedexContext.usePokedexContext).mockReturnValue(
      createMockPokedexContext()
    );
    vi.mocked(MovesContext.useMoves).mockReturnValue(createMockMovesContext());
    vi.spyOn(console, "error").mockImplementation(vi.fn());
  });

  it("shows loading state", () => {
    vi.mocked(AuthContext.useAuth).mockReturnValue(
      createMockAuthContext({ loading: true })
    );
    render(
      <MemoryRouter>
        <AdminDashboardPage />
      </MemoryRouter>
    );
    expect(screen.getByText("Loading...")).toBeInTheDocument();
  });

  it("displays dump importer and database migrations information", () => {
    vi.mocked(AuthContext.useAuth).mockReturnValue(
      createMockAuthContext({
        loading: false,
        currentUser: createMockAppUser({ email: "admin@test.com" }),
        isAdmin: true,
      })
    );

    render(
      <MemoryRouter>
        <AdminDashboardPage />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByText("System"));

    expect(screen.getByText("Import PokéMMO Dump")).toBeInTheDocument();
    expect(screen.getByText("Database Migrations")).toBeInTheDocument();
    expect(
      screen.getByText(/scripts\/migrations\/importDump\.ts/)
    ).toBeInTheDocument();
  });
});
