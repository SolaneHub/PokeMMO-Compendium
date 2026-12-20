import { memo, useId } from "react";

interface DataListOptionsProps {
  options: string[];
}

const DataListOptions = memo(({ options }: DataListOptionsProps) => (
  <>
    {options.map((val) => (
      <option key={val} value={val} />
    ))}
  </>
));
DataListOptions.displayName = "DataListOptions";

interface PokemonMovesetSectionProps {
  moves: string[];
  allMoves: string[];
  onMoveChange: (index: number, value: string) => void;
}

const PokemonMovesetSection = ({
  moves,
  allMoves,
  onMoveChange,
}: PokemonMovesetSectionProps) => {
  const movesListId = useId();
  const moveCounts = new Map<string, number>();

  return (
    <fieldset>
      <legend className="mb-4 text-sm font-bold tracking-wider text-blue-400 uppercase">
        Moveset
      </legend>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {moves.map((move, idx) => {
          const baseKey = move || "empty";
          const count = (moveCounts.get(baseKey) ?? 0) + 1;
          moveCounts.set(baseKey, count);
          return (
            <div key={`move-slot-${baseKey}-${count}`} className="relative">
              <span className="absolute top-3.5 left-3 font-mono text-[10px] font-bold text-slate-500 uppercase">
                #{idx + 1}
              </span>
              <input
                list={movesListId}
                type="text"
                aria-label={`Move ${idx + 1}`}
                className="w-full rounded-lg border border-white/5 bg-[#0a0b0e] p-2.5 pl-10 text-white focus:border-blue-400 focus:outline-none"
                placeholder="Select move..."
                value={move}
                onChange={(e) => onMoveChange(idx, e.target.value)}
              />
            </div>
          );
        })}
      </div>
      <datalist id={movesListId}>
        <DataListOptions options={allMoves} />
      </datalist>
    </fieldset>
  );
};

export { DataListOptions, PokemonMovesetSection };
