import { Plus, Trash2 } from "lucide-react";

import Button from "@/components/ui/Button";
import type { Move, MoveLearnMethod, PokemonMove } from "@/types/pokemon";

import { LEARN_METHODS } from "../constants";

interface PokemonMovesSectionProps {
  moves: PokemonMove[];
  masterMoves: Move[];
  movesByName: Map<string, Move>;
  onChange: (moves: PokemonMove[]) => void;
}

const PokemonMovesSection = ({
  moves,
  masterMoves,
  movesByName,
  onChange,
}: PokemonMovesSectionProps) => {
  const addMove = () =>
    onChange([...moves, { id: 0, name: "", learnMethod: "level", level: 1 }]);

  const updateMove = (idx: number, patch: Partial<PokemonMove>) => {
    const next = [...moves];
    const existing = next[idx];
    if (!existing) return;
    const merged = { ...existing, ...patch };
    if (patch.name) {
      const master = movesByName.get(patch.name.toLowerCase());
      if (master) merged.id = master.id;
    }
    next[idx] = merged;
    onChange(next);
  };

  const removeMove = (idx: number) =>
    onChange(moves.filter((_, i) => i !== idx));

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-xs font-bold text-slate-400 uppercase">
          Moves ({moves.length})
        </h3>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          icon={Plus}
          onClick={addMove}
        >
          Add Move
        </Button>
      </div>
      <datalist id="master-moves-list">
        {masterMoves.map((m) => (
          <option key={m.id} value={m.name} />
        ))}
      </datalist>
      <div className="max-h-60 space-y-2 overflow-y-auto">
        {moves.map((mv, idx) => (
          <div
            key={`${mv.id}-${mv.learnMethod}-${mv.level ?? ""}`}
            className="grid grid-cols-12 items-center gap-2 rounded bg-slate-800/50 p-2"
          >
            <select
              value={mv.learnMethod}
              onChange={(e) =>
                updateMove(idx, {
                  learnMethod: e.target.value as MoveLearnMethod,
                })
              }
              className="col-span-3 rounded bg-slate-700 p-1.5 text-xs text-white"
            >
              {LEARN_METHODS.map((method) => (
                <option key={method} value={method}>
                  {method}
                </option>
              ))}
            </select>
            <input
              type="number"
              placeholder="Lvl"
              value={mv.level ?? ""}
              onChange={(e) =>
                updateMove(idx, {
                  level: e.target.value
                    ? Number.parseInt(e.target.value, 10)
                    : undefined,
                })
              }
              className="col-span-2 rounded bg-slate-700 p-1.5 text-xs text-white"
            />
            <input
              list="master-moves-list"
              placeholder="Move Name"
              value={mv.name}
              onChange={(e) => updateMove(idx, { name: e.target.value })}
              className="col-span-6 rounded bg-slate-700 p-1.5 text-xs text-white"
            />
            <button
              type="button"
              onClick={() => removeMove(idx)}
              className="col-span-1 flex justify-center text-red-400 hover:text-red-300"
            >
              <Trash2 size={14} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default PokemonMovesSection;
