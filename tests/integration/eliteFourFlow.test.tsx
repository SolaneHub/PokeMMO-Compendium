import { fireEvent, screen, waitFor } from "@testing-library/react";
import {
  failNextFetch,
  getFetchCallCount,
  renderWithAppProviders,
  resetMockDatabase,
  setupMockDatabase,
} from "@tests/harness/offlineMockHarness";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import EliteFourPage from "@/pages/elite-four/EliteFourPage";
import type { Team } from "@/types/teams";

const renderEliteFourFlow = () =>
  renderWithAppProviders(<EliteFourPage />, {
    route: "/elite-four",
  });

describe("EliteFourPage Integration Flow", () => {
  beforeEach(() => {
    resetMockDatabase();
    setupMockDatabase();
  });

  afterEach(() => {
    resetMockDatabase();
  });

  it("mounts with real providers and executes full user flow: Select Team -> Select Region -> Select Member -> Click Dewgong -> Asserts StrategyModal displays steps", async () => {
    renderEliteFourFlow();

    // 1. Wait for Pokedex and Teams data to load
    await waitFor(() => {
      expect(
        screen.queryByText(/loading pokedex data/iu)
      ).not.toBeInTheDocument();
      expect(
        screen.queryByText(/loading community teams/iu)
      ).not.toBeInTheDocument();
    });

    // Verify title is rendered
    expect(
      screen.getByRole("heading", { name: /elite four strategy/iu })
    ).toBeInTheDocument();

    // 2. Select Team: "Kanto E4 Speed Clear"
    const teamButton = await screen.findByRole("button", {
      name: /kanto e4 speed clear/iu,
    });
    expect(teamButton).toBeInTheDocument();
    fireEvent.click(teamButton);

    // 3. Region Selection appears: Click "Kanto" (exact name match to distinguish from team buttons)
    const kantoButton = await screen.findByRole("button", {
      name: /^kanto$/iu,
    });
    expect(kantoButton).toBeInTheDocument();
    fireEvent.click(kantoButton);

    // 4. Member Selection appears: Click "Lorelei"
    const loreleiText = await screen.findByText("Lorelei");
    const loreleiButton = loreleiText.closest("button");
    expect(loreleiButton).not.toBeNull();
    if (loreleiButton) {
      fireEvent.click(loreleiButton);
    }

    // 5. Pokemon Selection appears: Click "Dewgong"
    const dewgongText = await screen.findByText("Dewgong");
    const dewgongCardButton = dewgongText.closest("button");
    expect(dewgongCardButton).not.toBeNull();
    if (dewgongCardButton) {
      fireEvent.click(dewgongCardButton);
    }

    // 6. StrategyModal opens and displays correct strategy steps
    // Dewgong modal header should be visible
    const modalHeader = await screen.findByRole("heading", {
      name: "Dewgong",
      level: 2,
    });
    expect(modalHeader).toBeInTheDocument();

    // Strategy step text from mockApprovedTeams for Dewgong:
    // "Lead with Cloyster. Use Shell Smash on turn 1." (Cloyster and Shell Smash are rendered with MoveColoredText spans)
    expect(
      await screen.findByText(
        (_content, element) =>
          element?.tagName.toLowerCase() === "p" &&
          (element.textContent?.includes("Lead with Cloyster") ?? false) &&
          (element.textContent?.includes("Shell Smash") ?? false)
      )
    ).toBeInTheDocument();

    // Step variation button: "Opponent uses Surf"
    const surfVariationButton = await screen.findByRole("button", {
      name: /surf/iu,
    });
    expect(surfVariationButton).toBeInTheDocument();

    // Click variation and assert nested steps
    fireEvent.click(surfVariationButton);
    expect(
      await screen.findByText(
        (_content, element) =>
          element?.tagName.toLowerCase() === "p" &&
          (element.textContent?.includes("Rock Blast") ?? false) &&
          (element.textContent?.includes("knock out Dewgong") ?? false)
      )
    ).toBeInTheDocument();

    // Test Back button in modal (exact name match to distinguish from "Close backdrop")
    const backButton = screen.getByRole("button", { name: /^back$/iu });
    expect(backButton).toBeInTheDocument();
    fireEvent.click(backButton);

    // Should return to main step
    expect(
      await screen.findByText(
        (_content, element) =>
          element?.tagName.toLowerCase() === "p" &&
          (element.textContent?.includes("Lead with Cloyster") ?? false)
      )
    ).toBeInTheDocument();

    // Close modal
    const closeButton = screen.getByRole("button", { name: /close modal/iu });
    fireEvent.click(closeButton);

    await waitFor(() => {
      expect(
        screen.queryByRole("heading", { name: "Dewgong", level: 2 })
      ).not.toBeInTheDocument();
    });
  });

  it("displays an accessible error alert on teams index fetch failure and recovers via Retry", async () => {
    failNextFetch("data/teams/index.json", 500);

    renderEliteFourFlow();

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(/failed to load community strategies/iu);

    const retryButton = screen.getByRole("button", { name: /retry/iu });
    fireEvent.click(retryButton);

    const teamButton = await screen.findByRole("button", {
      name: /kanto e4 speed clear/iu,
    });
    expect(teamButton).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(getFetchCallCount("data/teams/index.json")).toBe(2);
  });

  it("displays an accessible error alert on member strategy fetch failure and recovers via Retry", async () => {
    renderEliteFourFlow();

    const teamButton = await screen.findByRole("button", {
      name: /kanto e4 speed clear/iu,
    });
    fireEvent.click(teamButton);

    const kantoButton = await screen.findByRole("button", {
      name: /^kanto$/iu,
    });
    fireEvent.click(kantoButton);

    failNextFetch(
      "data/teams/team-kanto-elite4-lorelei/kanto/lorelei.json",
      500
    );

    const loreleiText = await screen.findByText("Lorelei");
    const loreleiButton = loreleiText.closest("button");
    expect(loreleiButton).not.toBeNull();
    if (loreleiButton) {
      fireEvent.click(loreleiButton);
    }

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(/failed to load strategies for lorelei/iu);

    const retryButton = screen.getByRole("button", { name: /retry/iu });
    fireEvent.click(retryButton);

    expect(await screen.findByText("Dewgong")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(
      getFetchCallCount(
        "data/teams/team-kanto-elite4-lorelei/kanto/lorelei.json"
      )
    ).toBe(2);
  });

  it("sorts community teams alphabetically ignoring case and handles malformed teams index payload", async () => {
    const baseTeam: Omit<Team, "id" | "name"> = {
      region: "Kanto",
      members: [null, null, null, null, null, null],
      enemyPools: {},
      strategies: {},
    };

    resetMockDatabase();
    setupMockDatabase({
      teams: [
        { ...baseTeam, id: "t-z", name: "Wild Taste" },
        { ...baseTeam, id: "t-b", name: "burning fist" },
        { ...baseTeam, id: "t-a", name: "Balanced Nightmare" },
        { ...baseTeam, id: "t-r", name: "Reckless" },
      ],
    });

    const { unmount } = renderEliteFourFlow();
    await waitFor(() => {
      expect(
        screen.queryByText(/loading community teams/iu)
      ).not.toBeInTheDocument();
    });

    const teamButtons = screen
      .getAllByRole("button")
      .map((btn) => btn.textContent?.trim() ?? "")
      .filter((text) =>
        ["Balanced Nightmare", "burning fist", "Reckless", "Wild Taste"].some(
          (name) => text.includes(name)
        )
      );

    expect(teamButtons).toHaveLength(4);
    expect(teamButtons[0]).toContain("Balanced Nightmare");
    expect(teamButtons[1]).toContain("burning fist");
    expect(teamButtons[2]).toContain("Reckless");
    expect(teamButtons[3]).toContain("Wild Taste");
    unmount();

    vi.spyOn(console, "warn").mockImplementation(() => {
      // Suppress expected service warnings for malformed payload
    });
    resetMockDatabase();
    setupMockDatabase();
    failNextFetch("data/teams/index.json", 200, { invalid: true });

    renderEliteFourFlow();
    await waitFor(() => {
      expect(
        screen.queryByText(/loading community teams/iu)
      ).not.toBeInTheDocument();
    });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /kanto e4 speed clear/iu })
    ).not.toBeInTheDocument();
  });
});
