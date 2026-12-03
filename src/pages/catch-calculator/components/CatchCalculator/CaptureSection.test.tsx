import { fireEvent, render, screen } from "@testing-library/react";
import { createMockPokemon } from "@tests/harness/factories";
import { describe, expect, it, vi } from "vitest";

import CaptureSection from "./CaptureSection";

// Mocking atoms and molecules
vi.mock("@/components/ui/Slider", () => ({
  default: ({
    label,
    value,
    onChange,
  }: {
    label: string;
    value: number;
    onChange: (v: number) => void;
  }) => (
    <div data-testid="slider">
      <label>
        {label}
        <input
          type="range"
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
        />
      </label>
    </div>
  ),
}));

vi.mock("@/pages/catch-calculator/components/BallSelector", () => ({
  default: ({ onSelect }: { onSelect: (v: string) => void }) => (
    <div data-testid="ball-selector">
      <button type="button" onClick={() => onSelect("Fast Ball")}>
        Select Fast Ball
      </button>
      <button type="button" onClick={() => onSelect("Dream Ball")}>
        Select Dream Ball
      </button>
      <button type="button" onClick={() => onSelect("Repeat Ball")}>
        Select Repeat Ball
      </button>
      <button type="button" onClick={() => onSelect("Nest Ball")}>
        Select Nest Ball
      </button>
      <button type="button" onClick={() => onSelect("Dusk Ball")}>
        Select Dusk Ball
      </button>
      <button type="button" onClick={() => onSelect("Quick Ball")}>
        Select Quick Ball
      </button>
      <button type="button" onClick={() => onSelect("Timer Ball")}>
        Select Timer Ball
      </button>
    </div>
  ),
}));

describe("CaptureSection", () => {
  const defaultProps = {
    ballType: "Poke Ball",
    setBallType: vi.fn(),
    selectedPokemon: createMockPokemon({
      name: "Pikachu",
      baseStats: { hp: 35, atk: 55, def: 40, spa: 50, spd: 50, spe: 90 },
      types: ["Electric"],
    }),
    dreamBallTurns: 0,
    setDreamBallTurns: vi.fn(),
    targetLevel: 50,
    setTargetLevel: vi.fn(),
    turnsPassed: 1,
    setTurnsPassed: vi.fn(),
    repeatBallCaptures: 0,
    setRepeatBallCaptures: vi.fn(),
    isNightOrCave: false,
    setIsNightOrCave: vi.fn(),
    baseCatchRate: 190,
    catchProbability: 0.5,
    getProbabilityColor: vi.fn(() => "text-green-400"),
    getProbabilityMessage: vi.fn(() => "Easy catch"),
  };

  it("renders correctly with default props", () => {
    render(<CaptureSection {...defaultProps} />);
    expect(screen.getByText("Easy catch")).toBeInTheDocument();
  });

  it("shows Fast Ball options when selected", () => {
    render(<CaptureSection {...defaultProps} ballType="Fast Ball" />);
    expect(screen.getByText("Base Speed")).toBeInTheDocument();
    expect(screen.getByText("90")).toBeInTheDocument();
  });

  it("shows Dream Ball options when selected", () => {
    render(<CaptureSection {...defaultProps} ballType="Dream Ball" />);
    expect(screen.getByText("Turns Asleep")).toBeInTheDocument();
    const turnBtn = screen.getByText("2");
    fireEvent.click(turnBtn);
    expect(defaultProps.setDreamBallTurns).toHaveBeenCalledWith(2);
  });

  it("shows Repeat Ball options when selected", () => {
    render(<CaptureSection {...defaultProps} ballType="Repeat Ball" />);
    expect(screen.getByText("Times Caught")).toBeInTheDocument();
  });

  it("shows Dusk Ball options when selected", () => {
    render(<CaptureSection {...defaultProps} ballType="Dusk Ball" />);
    expect(screen.getByText("Night/Cave")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Night/Cave"));
    expect(defaultProps.setIsNightOrCave).toHaveBeenCalledWith(true);
  });

  it("shows Nest Ball options when selected", () => {
    render(<CaptureSection {...defaultProps} ballType="Nest Ball" />);
    expect(screen.getByText("Target Level")).toBeInTheDocument();
  });

  it("shows Timer Ball options when selected", () => {
    render(<CaptureSection {...defaultProps} ballType="Timer Ball" />);
    expect(screen.getByText("Turns Passed")).toBeInTheDocument();
  });

  it("shows Quick Ball options when selected", () => {
    render(<CaptureSection {...defaultProps} ballType="Quick Ball" />);
    expect(screen.getByText("Combat Turn")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Later Turns"));
    expect(defaultProps.setTurnsPassed).toHaveBeenCalledWith(2);
  });

  it("displays Guaranteed label when probability is >= 100", () => {
    render(<CaptureSection {...defaultProps} catchProbability={100} />);
    expect(screen.getByText("Guaranteed")).toBeInTheDocument();
  });
});
