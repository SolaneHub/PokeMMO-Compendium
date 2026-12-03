import { screen, waitFor } from "@testing-library/react";
import { createMockAppUser } from "@tests/harness/factories";
import {
  renderWithAppProviders,
  resetMockDatabase,
  setupMockDatabase,
} from "@tests/harness/offlineMockHarness";
import { beforeEach, describe, expect, it } from "vitest";

import Home from "./Home";

describe("Home Page", () => {
  beforeEach(() => {
    resetMockDatabase();
    setupMockDatabase();
  });

  it("renders hero, tools, footer, and login prompt when user is not logged in", async () => {
    renderWithAppProviders(<Home />, { user: null });

    expect(
      screen.getByRole("heading", { name: /Welcome, Trainer\./i })
    ).toBeInTheDocument();
    expect(screen.getByText("Tools & Guides")).toBeInTheDocument();
    expect(screen.getByText("About")).toBeInTheDocument();
    expect(screen.getByText("Credits")).toBeInTheDocument();

    await waitFor(() => {
      expect(
        screen.getByText(/Log in to create, save and manage/i)
      ).toBeInTheDocument();
    });
  });

  it("renders authenticated My Teams description when user is logged in", async () => {
    renderWithAppProviders(<Home />, {
      user: createMockAppUser({ email: "user@test.com" }),
    });

    await waitFor(() => {
      expect(
        screen.getByText(/Build, save and manage your own competitive teams/i)
      ).toBeInTheDocument();
    });

    expect(
      screen.queryByText(/Log in to create, save and manage/i)
    ).not.toBeInTheDocument();
  });
});
