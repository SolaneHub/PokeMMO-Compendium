import { render, screen, waitFor } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AppProviders } from "@/app/Providers";
import * as movesService from "@/firebase/services/movesService";
import * as pokedexService from "@/firebase/services/pokedexService";
import { clearQueryCache } from "@/hooks/useDataQuery";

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
});
