import { fireEvent, screen, waitFor } from "@testing-library/react";
import * as firestoreLite from "firebase/firestore/lite";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { clearQueryCache } from "@/hooks/useDataQuery";
import BossFightsPage from "@/pages/boss-fights/BossFightsPage";
import PickupPage from "@/pages/pickup/PickupPage";
import RaidsPage from "@/pages/raids/RaidsPage";
import SuperTrainersPage from "@/pages/super-trainers/SuperTrainersPage";
import TrainerRerunPage from "@/pages/trainer-rerun/TrainerRerunPage";
import {
  renderWithAppProviders,
  resetMockDatabase,
  setupMockDatabase,
} from "@/test/harness/offlineMockHarness";

describe("Guides Integration Flows", () => {
  beforeEach(() => {
    clearQueryCache();
    resetMockDatabase();
    setupMockDatabase();
  });

  describe("BossFightsPage", () => {
    it("loads boss fights from mock DB, opens StrategyModal on Pokemon click, and closes it", async () => {
      renderWithAppProviders(<BossFightsPage />, { route: "/boss-fights" });

      expect(
        await screen.findByRole("heading", { name: /boss fights strategies/i })
      ).toBeInTheDocument();

      expect(screen.getByText("Cynthia")).toBeInTheDocument();
      expect(screen.getByText("Red")).toBeInTheDocument();

      const laprasBtn = screen.getByText("Lapras").closest("button");
      expect(laprasBtn).not.toBeNull();
      if (laprasBtn) fireEvent.click(laprasBtn);

      expect(
        await screen.findByText(/watch out for freeze-dry\./i)
      ).toBeInTheDocument();

      const closeBtn = screen.getByRole("button", { name: "Close modal" });
      fireEvent.click(closeBtn);

      await waitFor(() => {
        expect(
          screen.queryByText(/watch out for freeze-dry\./i)
        ).not.toBeInTheDocument();
      });
    });

    it("renders error state when boss fights query fails", async () => {
      vi.mocked(firestoreLite.getDocs).mockRejectedValue(
        new Error("Boss fights fetch failed")
      );
      try {
        renderWithAppProviders(<BossFightsPage />, {
          route: "/boss-fights",
          skipFirestoreWire: true,
        });

        expect(
          await screen.findByText(/failed to load boss fights data\./i)
        ).toBeInTheDocument();
      } finally {
        vi.mocked(firestoreLite.getDocs).mockReset();
      }
    });
  });

  describe("SuperTrainersPage", () => {
    it("loads super trainers from mock DB and opens StrategyModal on Pokemon click", async () => {
      renderWithAppProviders(<SuperTrainersPage />, {
        route: "/super-trainers",
      });

      expect(
        await screen.findByRole("heading", {
          name: /super trainers strategies/i,
        })
      ).toBeInTheDocument();

      expect(screen.getByText("Morimoto")).toBeInTheDocument();
      expect(screen.getByText("Steven")).toBeInTheDocument();

      const dewgongBtn = screen.getByText("Dewgong").closest("button");
      expect(dewgongBtn).not.toBeNull();
      if (dewgongBtn) fireEvent.click(dewgongBtn);

      expect(
        await screen.findByText(/watch out for thick fat\./i)
      ).toBeInTheDocument();
    });

    it("renders error state when super trainers query fails", async () => {
      vi.mocked(firestoreLite.getDocs).mockRejectedValue(
        new Error("Super trainers fetch failed")
      );
      try {
        renderWithAppProviders(<SuperTrainersPage />, {
          route: "/super-trainers",
          skipFirestoreWire: true,
        });

        expect(
          await screen.findByText(/failed to load super trainers data\./i)
        ).toBeInTheDocument();
      } finally {
        vi.mocked(firestoreLite.getDocs).mockReset();
      }
    });
  });

  describe("RaidsPage", () => {
    it("loads raids, filters by star level, opens RaidModal with tabs, and closes it", async () => {
      renderWithAppProviders(<RaidsPage />, { route: "/raids" });

      expect(
        await screen.findByRole("heading", { name: /raid strategies/i })
      ).toBeInTheDocument();

      const fiveStarBtn = screen.getByRole("button", { name: "5★" });
      fireEvent.click(fiveStarBtn);

      const charizardCard = await screen.findByText("Charizard");
      fireEvent.click(charizardCard.closest("button") ?? charizardCard);

      expect(
        await screen.findByText(/lead starmie with surf/i)
      ).toBeInTheDocument();

      // Switch to Mechanics tab inside RaidModal
      const mechanicsTab = screen.getByRole("button", { name: /mechanics/i });
      fireEvent.click(mechanicsTab);
      expect(
        await screen.findByText(/sets harsh sunlight at 50% hp\./i)
      ).toBeInTheDocument();

      // Switch to Locations tab
      const locationsTab = screen.getByRole("button", { name: /locations/i });
      fireEvent.click(locationsTab);
      expect(await screen.findByText(/mt\. ember/i)).toBeInTheDocument();

      // Close modal
      const closeBtn = screen.getByRole("button", { name: "Close modal" });
      fireEvent.click(closeBtn);

      await waitFor(() => {
        expect(screen.queryByText(/mt\. ember/i)).not.toBeInTheDocument();
      });
    });
  });

  describe("PickupPage", () => {
    it("loads pickup regions and opens/closes Pickup Pokémon modal", async () => {
      renderWithAppProviders(<PickupPage />, { route: "/pickup" });

      expect(
        await screen.findByRole("heading", { name: /pickup guide/i })
      ).toBeInTheDocument();

      expect(screen.getByText("Kanto")).toBeInTheDocument();
      expect(screen.getByText("Hoenn")).toBeInTheDocument();
      expect(screen.getByText("Berry Forest")).toBeInTheDocument();
      expect(screen.getByText("Oran Berry")).toBeInTheDocument();

      const openModalBtn = screen.getByRole("button", {
        name: /show pickup pokémon/i,
      });
      fireEvent.click(openModalBtn);

      expect(
        await screen.findByRole("heading", { name: /pickup pokémon build/i })
      ).toBeInTheDocument();

      const closeBtn = screen.getByRole("button", { name: "Close modal" });
      fireEvent.click(closeBtn);

      await waitFor(() => {
        expect(
          screen.queryByRole("heading", { name: /pickup pokémon build/i })
        ).not.toBeInTheDocument();
      });
    });
  });

  describe("TrainerRerunPage", () => {
    it("loads trainer rerun guide and renders requirements, tips, and routes", async () => {
      renderWithAppProviders(<TrainerRerunPage />, { route: "/trainer-rerun" });

      expect(
        await screen.findByRole("heading", { name: /trainer rerun guide/i })
      ).toBeInTheDocument();

      expect(screen.getByText("Amulet Coin")).toBeInTheDocument();
      expect(
        screen.getByText(/use teleport to return to pokémon centers quickly\./i)
      ).toBeInTheDocument();
      expect(screen.getByText("Unova")).toBeInTheDocument();
      expect(screen.getByText("Route 13")).toBeInTheDocument();
      expect(screen.getByText("Socialite Marian")).toBeInTheDocument();
    });

    it("renders error state when trainer rerun data is missing", async () => {
      resetMockDatabase();
      renderWithAppProviders(<TrainerRerunPage />, { route: "/trainer-rerun" });

      expect(
        await screen.findByText(/failed to load trainer rerun data:/i)
      ).toBeInTheDocument();
    });
  });
});
