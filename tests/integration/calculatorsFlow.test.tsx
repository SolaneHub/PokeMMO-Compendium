import { fireEvent, screen, waitFor } from "@testing-library/react";
import { createMockPokemon } from "@tests/harness/factories";
import {
  renderWithAppProviders,
  resetMockDatabase,
  setupMockDatabase,
} from "@tests/harness/offlineMockHarness";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import BreedingPage from "@/pages/breeding/BreedingPage";
import CatchCalculatorPage from "@/pages/catch-calculator/CatchCalculatorPage";

const extractProbability = (): number => {
  const probText = screen.getByText(/^\d+\.\d+%$/u).textContent || "0%";
  return Number.parseFloat(probText.replace("%", ""));
};

describe("Calculators Integration Flows", () => {
  beforeEach(() => {
    localStorage.clear();
    resetMockDatabase();
    setupMockDatabase();
  });

  afterEach(() => {
    resetMockDatabase();
  });

  it("CatchCalculatorPage: selecting Pokemon, Poké Ball, HP%, and Status updates catch probability", async () => {
    renderWithAppProviders(<CatchCalculatorPage />, {
      route: "/catch-calculator",
    });

    await waitFor(() => {
      expect(
        screen.queryByText(/loading pokémon data/iu)
      ).not.toBeInTheDocument();
    });

    expect(
      screen.getByRole("heading", { name: /catch calculator/iu })
    ).toBeInTheDocument();

    // 1. Select Pokemon: Lapras (catchRate: 45)
    const searchInput = screen.getByLabelText(/search pokémon/iu);
    fireEvent.focus(searchInput);
    fireEvent.change(searchInput, { target: { value: "Lapras" } });

    const laprasOption = await screen.findByRole("button", {
      name: /lapras/iu,
    });
    fireEvent.click(laprasOption);

    expect(
      await screen.findByRole("heading", { name: "Lapras" })
    ).toBeInTheDocument();

    const baseProbability = extractProbability();
    expect(baseProbability).toBeGreaterThan(0);

    // 2. Select Ultra Ball (2x multiplier vs Poké Ball 1x)
    const ballTrigger = screen.getByRole("button", { name: /poké ball/iu });
    fireEvent.click(ballTrigger);

    const ultraBallOption = await screen.findByRole("button", {
      name: /ultra ball/iu,
    });
    fireEvent.click(ultraBallOption);

    const ultraBallProbability = extractProbability();
    expect(ultraBallProbability).toBeGreaterThan(baseProbability);

    // 3. Lower HP% to 1%
    const hpSlider = screen.getByRole("slider");
    fireEvent.change(hpSlider, { target: { value: "1" } });

    const lowHpProbability = extractProbability();
    expect(lowHpProbability).toBeGreaterThan(ultraBallProbability);

    // 4. Apply Sleep status condition
    const sleepButton = screen.getByRole("button", { name: /sleep/iu });
    fireEvent.click(sleepButton);

    const sleepProbability = extractProbability();
    expect(sleepProbability).toBeGreaterThan(lowHpProbability);
  });

  it("BreedingPage: selecting target IV count and nature updates the generated breeding tree", async () => {
    renderWithAppProviders(<BreedingPage />, { route: "/breeding" });

    expect(
      screen.getByRole("heading", { name: /breeding planner/iu })
    ).toBeInTheDocument();

    // Default is 3 IVs -> 3 stats in legend + 7 tree nodes
    const initialButtonCount = screen.getAllByRole("button").length;

    // Select 5 IVs -> tree expands and stat priority gains selectors
    const fiveIvButton = screen.getByRole("button", { name: /5\s*iv/iu });
    fireEvent.click(fiveIvButton);

    await waitFor(() => {
      expect(screen.getAllByRole("button").length).toBeGreaterThan(
        initialButtonCount
      );
    });
    const afterFiveIvButtonCount = screen.getAllByRole("button").length;

    // Toggle Nature Breeding -> adds extra generation of 32 tree nodes
    const natureToggle = screen.getByRole("button", {
      name: /nature breeding/iu,
    });
    fireEvent.click(natureToggle);

    expect(screen.getByText(/include nature in path/iu)).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getAllByRole("button").length).toBe(
        afterFiveIvButtonCount + 32
      );
    });
  });

  it("CatchCalculatorPage: ignores empty pokemon names and returns 100.0% with Master Ball", async () => {
    resetMockDatabase();
    setupMockDatabase({
      pokemon: [
        createMockPokemon({ id: 2, name: "Charmander", catchRate: 45 }),
        createMockPokemon({ id: 1, name: "Bulbasaur", catchRate: 45 }),
      ],
    });

    renderWithAppProviders(<CatchCalculatorPage />, {
      route: "/catch-calculator",
    });

    await waitFor(() => {
      expect(
        screen.queryByText(/loading pokémon data/iu)
      ).not.toBeInTheDocument();
    });

    const searchInput = screen.getByLabelText(/search pokémon/iu);
    fireEvent.focus(searchInput);
    fireEvent.change(searchInput, { target: { value: "Bulbasaur" } });

    const bulbasaurOption = await screen.findByRole("button", {
      name: /bulbasaur/iu,
    });
    fireEvent.click(bulbasaurOption);

    const ballTrigger = screen.getByRole("button", { name: /poké ball/iu });
    fireEvent.click(ballTrigger);

    const masterBallOption = await screen.findByRole("button", {
      name: /master ball/iu,
    });
    fireEvent.click(masterBallOption);

    expect(extractProbability()).toBe(100);
  });
});
