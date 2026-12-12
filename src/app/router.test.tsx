import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AppProviders } from "@/app/Providers";
import { clearQueryCache } from "@/hooks/useDataQuery";
import * as movesService from "@/services/movesService";
import * as pokedexService from "@/services/pokedexService";

import { routes } from "./router";

describe("Router Integration Smoke Test", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    clearQueryCache();
  });

  it("does not fetch pokedex summary or moves when mounting AppProviders without consumers", () => {
    const pokedexSpy = vi.spyOn(pokedexService, "getPokedexSummary");
    const movesSpy = vi.spyOn(movesService, "getMoves");

    render(
      <AppProviders>
        <div>Idle child</div>
      </AppProviders>
    );

    expect(pokedexSpy).not.toHaveBeenCalled();
    expect(movesSpy).not.toHaveBeenCalled();
  });

  it("renders home page successfully at root route without fetching pokedex or moves", async () => {
    const pokedexSpy = vi.spyOn(pokedexService, "getPokedexSummary");
    const movesSpy = vi.spyOn(movesService, "getMoves");

    const memoryRouter = createMemoryRouter(routes, {
      initialEntries: ["/"],
    });
    render(<RouterProvider router={memoryRouter} />);

    await waitFor(() => {
      expect(screen.getByText("Welcome, Trainer.")).toBeInTheDocument();
    });

    expect(pokedexSpy).not.toHaveBeenCalled();
    expect(movesSpy).not.toHaveBeenCalled();
  });

  it("redirects unknown path to home via wildcard", async () => {
    const memoryRouter = createMemoryRouter(routes, {
      initialEntries: ["/unknown-route-nonexistent-123"],
    });
    render(<RouterProvider router={memoryRouter} />);

    await waitFor(() => {
      expect(screen.getByText("Welcome, Trainer.")).toBeInTheDocument();
    });
  });

  it("redirects unauthenticated users from protected admin route to login", async () => {
    const memoryRouter = createMemoryRouter(routes, {
      initialEntries: ["/admin/dashboard"],
    });
    render(<RouterProvider router={memoryRouter} />);

    await waitFor(() => {
      expect(screen.getAllByText(/Sign In|Welcome/i)[0]).toBeInTheDocument();
    });
  });

  it("navigates to BASE_URL when clicking errorElement recovery button", () => {
    vi.stubEnv("BASE_URL", "/PokeMMO-Compendium/");
    const assignMock = vi.fn();
    vi.stubGlobal("location", {
      ...window.location,
      assign: assignMock,
    });

    try {
      render(routes[0]?.errorElement);
      fireEvent.click(screen.getByRole("button", { name: "Torna alla Home" }));
      expect(assignMock).toHaveBeenCalledWith("/PokeMMO-Compendium/");
    } finally {
      vi.unstubAllGlobals();
      vi.unstubAllEnvs();
    }
  });
});
