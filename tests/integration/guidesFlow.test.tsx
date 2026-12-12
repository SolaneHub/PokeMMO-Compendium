import { screen } from "@testing-library/react";
import { renderWithAppProviders } from "@tests/harness/offlineMockHarness";
import { beforeEach, describe, expect, it } from "vitest";
import { clearQueryCache } from "@/hooks/useDataQuery";
import BossFightsPage from "@/pages/boss-fights/BossFightsPage";
import PickupPage from "@/pages/pickup/PickupPage";
import RaidsPage from "@/pages/raids/RaidsPage";
import SuperTrainersPage from "@/pages/super-trainers/SuperTrainersPage";
import TrainerRerunPage from "@/pages/trainer-rerun/TrainerRerunPage";

describe("Guides Integration Flows", () => {
  beforeEach(() => {
    clearQueryCache();
  });

  it("renders BossFightsPage from static JSON", async () => {
    renderWithAppProviders(<BossFightsPage />);
    expect(
      await screen.findByRole("heading", { name: /boss fights strategies/i })
    ).toBeInTheDocument();
  });

  it("renders SuperTrainersPage from static JSON", async () => {
    renderWithAppProviders(<SuperTrainersPage />);
    expect(
      await screen.findByRole("heading", { name: /super trainers/i })
    ).toBeInTheDocument();
  });

  it("renders RaidsPage from static JSON", async () => {
    renderWithAppProviders(<RaidsPage />);
    expect(
      await screen.findByRole("heading", { name: /raid strategies/i })
    ).toBeInTheDocument();
  });

  it("renders PickupPage from static JSON", async () => {
    renderWithAppProviders(<PickupPage />);
    expect(
      await screen.findByRole("heading", { name: /pickup/i })
    ).toBeInTheDocument();
  });

  it("renders TrainerRerunPage from static JSON", async () => {
    renderWithAppProviders(<TrainerRerunPage />);
    expect(
      await screen.findByRole("heading", { name: /trainer rerun/i })
    ).toBeInTheDocument();
  });
});
