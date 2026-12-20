import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMockMove, createMockPokemon } from "@tests/harness/factories";
import {
  renderWithAppProviders,
  resetMockDatabase,
  setupMockDatabase,
} from "@tests/harness/offlineMockHarness";
import { suppressExpectedConsoleError } from "@tests/harness/setup";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  bossFightsData,
  pickupRegions,
  raidsData,
  trainerRerunData,
} from "@/data/staticGuides";
import BossFightsPage from "@/pages/boss-fights/BossFightsPage";
import PickupPage from "@/pages/pickup/PickupPage";
import RaidsPage from "@/pages/raids/RaidsPage";
import SuperTrainersPage from "@/pages/super-trainers/SuperTrainersPage";
import TrainerRerunPage from "@/pages/trainer-rerun/TrainerRerunPage";

const guidesMockPokemon = [
  createMockPokemon({
    id: 6,
    dexId: 6,
    name: "Charizard",
    types: ["Fire", "Flying"],
  }),
  createMockPokemon({
    id: 248,
    dexId: 248,
    name: "Tyranitar",
    types: ["Rock", "Dark"],
  }),
  createMockPokemon({
    id: 250,
    dexId: 250,
    name: "Ho-Oh",
    types: ["Fire", "Flying"],
  }),
  createMockPokemon({
    id: 430,
    dexId: 430,
    name: "Honchkrow",
    types: ["Dark", "Flying"],
  }),
  createMockPokemon({
    id: 491,
    dexId: 491,
    name: "Darkrai",
    types: ["Dark"],
  }),
];

const guidesMockMoves = [
  createMockMove({ id: 242, name: "Crunch", type: "Dark" }),
  createMockMove({ id: 246, name: "Ancient Power", type: "Rock" }),
  createMockMove({ id: 370, name: "Close Combat", type: "Fighting" }),
  createMockMove({ id: 389, name: "Sucker Punch", type: "Dark" }),
  createMockMove({ id: 533, name: "Sacred Sword", type: "Fighting" }),
];

function findColoredTokenSpan(container: HTMLElement, tokenText: string) {
  const spans = Array.from(container.querySelectorAll("span"));
  return spans.find(
    (span) =>
      span.textContent === tokenText &&
      (span.style.color !== "" || span.style.backgroundImage !== "")
  );
}

describe("Guides Integration Flows", () => {
  beforeEach(() => {
    resetMockDatabase();
    setupMockDatabase({
      pokemon: guidesMockPokemon,
      moves: guidesMockMoves,
    });
  });

  afterEach(() => {
    resetMockDatabase();
  });

  it("BossFightsPage: opens StrategyModal on Pokémon click, renders colored moves/Pokémon, navigates variations, and closes", async () => {
    const user = userEvent.setup();
    renderWithAppProviders(<BossFightsPage />);

    expect(
      await screen.findByRole("heading", { name: /boss fights strategies/iu })
    ).toBeInTheDocument();

    const [firstBoss] = bossFightsData;
    expect(firstBoss).toBeDefined();

    // Click Ho-Oh card button in the Sacred Gold section
    const hoOhCard = screen
      .getAllByText("Ho-Oh")
      .map((el) => el.closest("button"))
      .find((btn): btn is HTMLButtonElement => btn !== null);
    expect(hoOhCard).toBeDefined();
    await user.click(hoOhCard as HTMLButtonElement);

    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).getByRole("heading", { name: "Ho-Oh", level: 2 })
    ).toBeInTheDocument();

    // Verify colored spans produced by renderColoredText for move and Pokémon
    await waitFor(() => {
      expect(findColoredTokenSpan(dialog, "Ancient Power")).toBeDefined();
      expect(findColoredTokenSpan(dialog, "Tyranitar")).toBeDefined();
    });

    // Navigate into nested variation step and back
    const variationBtn = within(dialog).getByRole("button", {
      name: /tyranitar/iu,
    });
    await user.click(variationBtn);
    expect(within(dialog).getByText(/crunch/iu)).toBeInTheDocument();

    await user.click(within(dialog).getByRole("button", { name: /^back$/iu }));
    expect(findColoredTokenSpan(dialog, "Ancient Power")).toBeDefined();

    // Close modal
    await user.click(
      within(dialog).getByRole("button", { name: /close modal/iu })
    );
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });

  it("SuperTrainersPage: selects team, opens StrategyModal on Pokémon click, renders colored moves/Pokémon, and closes", async () => {
    const user = userEvent.setup();
    renderWithAppProviders(<SuperTrainersPage />);

    expect(
      await screen.findByRole("heading", { name: /super trainers/iu })
    ).toBeInTheDocument();

    // Red's teams are sorted alphabetically (Blilligon, Metaoyster, Skunkrow)
    const skunkrowTeamBtn = await screen.findByRole("button", {
      name: /^skunkrow$/iu,
    });
    await user.click(skunkrowTeamBtn);

    const charizardText = await screen.findByText("Charizard");
    const charizardBtn = charizardText.closest("button");
    expect(charizardBtn).not.toBeNull();
    await user.click(charizardBtn as HTMLButtonElement);

    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).getByRole("heading", { name: "Charizard", level: 2 })
    ).toBeInTheDocument();

    // Verify colored spans produced by renderColoredText
    await waitFor(() => {
      expect(findColoredTokenSpan(dialog, "Sucker Punch")).toBeDefined();
      expect(findColoredTokenSpan(dialog, "Honchkrow")).toBeDefined();
    });

    await user.click(
      within(dialog).getByRole("button", { name: /close modal/iu })
    );
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });

  it("RaidsPage: selects 5★ level, opens RaidModal with strategy/mechanics/locations details, closes, and toggles star off", async () => {
    const user = userEvent.setup();
    renderWithAppProviders(<RaidsPage />);

    expect(
      await screen.findByRole("heading", { name: /raid strategies/iu })
    ).toBeInTheDocument();

    const fiveStarRaids = raidsData.filter((r) => r.stars === 5);
    expect(fiveStarRaids.length).toBeGreaterThan(0);

    // Select 5★ star level
    const fiveStarBtn = screen.getByRole("button", { name: "5★" });
    await user.click(fiveStarBtn);

    // Click Darkrai raid card
    const darkraiText = await screen.findByText("Darkrai");
    const darkraiBtn = darkraiText.closest("button");
    expect(darkraiBtn).not.toBeNull();
    await user.click(darkraiBtn as HTMLButtonElement);

    // RaidModal opens with STRATEGY tab active
    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).getByRole("heading", { name: "Darkrai", level: 2 })
    ).toBeInTheDocument();
    expect(within(dialog).getByText("5★ Raid")).toBeInTheDocument();
    expect(within(dialog).getByText(/sacred sword/iu)).toBeInTheDocument();

    // Switch tabs to inspect mechanics and locations
    await user.click(
      within(dialog).getByRole("button", { name: /mechanics/iu })
    );
    expect(within(dialog).getByText(/bad dreams/iu)).toBeInTheDocument();

    await user.click(
      within(dialog).getByRole("button", { name: /locations/iu })
    );
    expect(within(dialog).getByText(/newmoon island/iu)).toBeInTheDocument();

    // Close modal
    await user.click(
      within(dialog).getByRole("button", { name: /close modal/iu })
    );
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    // Deselect 5★ star level hides raid cards
    await user.click(fiveStarBtn);
    await waitFor(() => {
      expect(screen.queryByText("Darkrai")).not.toBeInTheDocument();
    });
  });

  it("PickupPage: renders regions and opens/closes Pickup Pokémon build modal", async () => {
    const user = userEvent.setup();
    renderWithAppProviders(<PickupPage />);

    expect(
      await screen.findByRole("heading", { name: /pickup guide/iu })
    ).toBeInTheDocument();

    // Verify all configured regions are rendered
    const [firstRegion] = pickupRegions;
    expect(firstRegion).toBeDefined();
    expect(screen.getByText(firstRegion?.name ?? "")).toBeInTheDocument();
    const firstLocation = firstRegion?.locations[0];
    expect(firstLocation).toBeDefined();
    expect(screen.getByText(firstLocation?.name ?? "")).toBeInTheDocument();

    // Open and close the Pickup Pokémon TeamBuildModal
    await user.click(
      screen.getByRole("button", { name: /show pickup pokémon/iu })
    );

    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).getByRole("heading", {
        name: /pickup pokémon build/iu,
        level: 2,
      })
    ).toBeInTheDocument();

    await user.click(
      within(dialog).getByRole("button", { name: /close modal/iu })
    );
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });

  it("TrainerRerunPage: renders intro, requirements, tips, and region route cards with trainers", async () => {
    // Pre-existing duplicate React keys in src/pages/trainer-rerun/components/
    // (RegionRoutes.tsx and RouteCard.tsx) emit console.error warnings.
    suppressExpectedConsoleError();
    renderWithAppProviders(<TrainerRerunPage />);

    expect(
      await screen.findByRole("heading", { name: /trainer rerun/iu })
    ).toBeInTheDocument();

    expect(
      screen.getByRole("heading", { name: /trainer routes/iu })
    ).toBeInTheDocument();

    const [firstRegion] = trainerRerunData.regions;
    expect(firstRegion).toBeDefined();
    expect(
      screen.getByRole("heading", {
        name: new RegExp(firstRegion?.name ?? "", "iu"),
      })
    ).toBeInTheDocument();
    const firstRoute = firstRegion?.routes[0];
    expect(firstRoute).toBeDefined();
    expect(
      screen.getByRole("heading", { name: firstRoute?.name ?? "" })
    ).toBeInTheDocument();
    const firstTrainer = firstRoute?.trainers?.[0];
    expect(firstTrainer).toBeDefined();
    expect(
      screen.getAllByText(new RegExp(firstTrainer?.name ?? "", "iu")).length
    ).toBeGreaterThan(0);
  });
});
