import { screen } from "@testing-library/react";
import { render } from "@tests/harness/testUtils";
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
    render(<BossFightsPage />);
    expect(
      await screen.findByRole("heading", { name: /boss fights strategies/i })
    ).toBeInTheDocument();
  });

  it("renders SuperTrainersPage from static JSON", async () => {
    render(<SuperTrainersPage />);
    expect(
      await screen.findByRole("heading", { name: /super trainers/i })
    ).toBeInTheDocument();
  });

  it("renders RaidsPage from static JSON", async () => {
    render(<RaidsPage />);
    expect(
      await screen.findByRole("heading", { name: /raid strategies/i })
    ).toBeInTheDocument();
  });

  it("renders PickupPage from static JSON", async () => {
    render(<PickupPage />);
    expect(
      await screen.findByRole("heading", { name: /pickup/i })
    ).toBeInTheDocument();
  });

  it("renders TrainerRerunPage from static JSON", async () => {
    render(<TrainerRerunPage />);
    expect(
      await screen.findByRole("heading", { name: /trainer rerun/i })
    ).toBeInTheDocument();
  });
});
