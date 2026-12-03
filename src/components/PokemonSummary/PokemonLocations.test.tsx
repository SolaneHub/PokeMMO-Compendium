import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { Location } from "@/types/pokemon";

import PokemonLocations from "./PokemonLocations";

const mockLocations: Location[] = [
  {
    region: "Kanto",
    location: "Route 1",
    type: "Grass",
    minLevel: 2,
    maxLevel: 4,
    season: "Any",
    rarityMorning: "Common",
    rarityDay: "Common",
    rarityNight: "Common",
  },
  {
    region: "Johto",
    location: "Route 29",
    type: "Water",
    minLevel: 10,
    maxLevel: 15,
    season: "Winter",
    rarityMorning: "5%",
    rarityDay: "10%",
    rarityNight: "--",
  },
];

describe("PokemonLocations component", () => {
  it("renders locations with season column and icon-based rarity without literal M:/D:/N:", () => {
    render(<PokemonLocations locations={mockLocations} />);

    expect(screen.getByText("Wild Locations (2)")).toBeInTheDocument();
    expect(screen.getByText("Season")).toBeInTheDocument();
    expect(screen.getByText("Route 1")).toBeInTheDocument();
    expect(screen.getByText("Route 29")).toBeInTheDocument();
    expect(screen.getByText("Any")).toBeInTheDocument();
    expect(screen.getByText("5%")).toBeInTheDocument();
    expect(screen.getByText("10%")).toBeInTheDocument();
    expect(screen.getByText("--")).toBeInTheDocument();
    expect(screen.queryByText(/M:/)).not.toBeInTheDocument();
  });

  it("filters locations by region, season, method, and search query", () => {
    render(<PokemonLocations locations={mockLocations} />);

    // Filter by region
    fireEvent.click(screen.getByRole("button", { name: "Johto" }));
    expect(screen.getByText("Route 29")).toBeInTheDocument();
    expect(screen.queryByText("Route 1")).not.toBeInTheDocument();

    // Reset region, filter by season (Spring excludes Winter-only Route 29, keeps Any Route 1)
    fireEvent.click(screen.getByRole("button", { name: "All Regions" }));
    fireEvent.click(screen.getByRole("button", { name: "Spring" }));
    expect(screen.getByText("Route 1")).toBeInTheDocument();
    expect(screen.queryByText("Route 29")).not.toBeInTheDocument();

    // Reset season, filter by method
    fireEvent.click(screen.getByRole("button", { name: "All Seasons" }));
    fireEvent.click(screen.getByRole("button", { name: "Water" }));
    expect(screen.getByText("Route 29")).toBeInTheDocument();
    expect(screen.queryByText("Route 1")).not.toBeInTheDocument();

    // Reset method, filter by search
    fireEvent.click(screen.getByRole("button", { name: "All Methods" }));
    fireEvent.change(screen.getByPlaceholderText("Search location..."), {
      target: { value: "Route 1" },
    });
    expect(screen.getByText("Route 1")).toBeInTheDocument();
    expect(screen.queryByText("Route 29")).not.toBeInTheDocument();
  });

  it("renders a fallback message when locations array is empty", () => {
    render(<PokemonLocations locations={[]} />);
    expect(screen.getByText("No wild locations found.")).toBeInTheDocument();
  });
});
