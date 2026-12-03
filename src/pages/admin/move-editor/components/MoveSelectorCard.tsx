import type { Move } from "@/types/pokemon";

interface MoveSelectorCardProps {
  moves: Move[];
  selectedMoveId: string;
  onSelectMove: (moveId: string) => void;
}

const MoveSelectorCard = ({
  moves,
  selectedMoveId,
  onSelectMove,
}: MoveSelectorCardProps) => (
  <section className="rounded-xl border border-white/5 bg-[#1a1b20] p-6 text-white">
    <h2 className="mb-4 text-xl font-bold">Select Move to Edit</h2>
    <select
      aria-label="Select Move to Edit"
      className="w-full rounded bg-slate-800 p-2 text-white focus:outline-none"
      value={selectedMoveId}
      onChange={(e) => onSelectMove(e.target.value)}
    >
      <option value="">-- Create New Move --</option>
      {moves.map((move) => (
        <option key={move.id} value={String(move.id)}>
          #{move.id} {move.name} ({move.type})
        </option>
      ))}
    </select>
  </section>
);

export default MoveSelectorCard;
