import { Plus, Trash2 } from "lucide-react";

import Button from "@/components/ui/Button";
import type { Evolution } from "@/types/pokemon";

interface PokemonEvolutionsSectionProps {
  evolutions: Evolution[];
  onChange: (evolutions: Evolution[]) => void;
}

const PokemonEvolutionsSection = ({
  evolutions,
  onChange,
}: PokemonEvolutionsSectionProps) => {
  const addEvolution = () =>
    onChange([...evolutions, { id: 0, name: "", type: "LEVEL", val: 16 }]);

  const updateEvolution = (idx: number, patch: Partial<Evolution>) => {
    const next = [...evolutions];
    const existing = next[idx];
    if (!existing) return;
    next[idx] = { ...existing, ...patch };
    onChange(next);
  };

  const removeEvolution = (idx: number) =>
    onChange(evolutions.filter((_, i) => i !== idx));

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-xs font-bold text-slate-400 uppercase">
          Evolutions ({evolutions.length})
        </h3>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          icon={Plus}
          onClick={addEvolution}
        >
          Add Evolution
        </Button>
      </div>
      <div className="space-y-2">
        {evolutions.map((evo, idx) => (
          <div
            key={`${evo.id}-${evo.type}-${evo.val}`}
            className="grid grid-cols-12 items-center gap-2 rounded bg-slate-800/50 p-2"
          >
            <input
              type="number"
              placeholder="ID"
              value={evo.id}
              onChange={(e) =>
                updateEvolution(idx, {
                  id: Number.parseInt(e.target.value, 10) || 0,
                })
              }
              className="col-span-2 rounded bg-slate-700 p-1.5 text-xs text-white"
            />
            <input
              placeholder="Name"
              value={evo.name}
              onChange={(e) => updateEvolution(idx, { name: e.target.value })}
              className="col-span-3 rounded bg-slate-700 p-1.5 text-xs text-white"
            />
            <input
              placeholder="Type (LEVEL, ITEM...)"
              value={evo.type}
              onChange={(e) => updateEvolution(idx, { type: e.target.value })}
              className="col-span-3 rounded bg-slate-700 p-1.5 text-xs text-white"
            />
            <input
              type="number"
              placeholder="Val"
              value={evo.val}
              onChange={(e) =>
                updateEvolution(idx, {
                  val: Number.parseInt(e.target.value, 10) || 0,
                })
              }
              className="col-span-1 rounded bg-slate-700 p-1.5 text-xs text-white"
            />
            <input
              placeholder="Item Name"
              value={evo.itemName || ""}
              onChange={(e) =>
                updateEvolution(idx, {
                  itemName: e.target.value || undefined,
                })
              }
              className="col-span-2 rounded bg-slate-700 p-1.5 text-xs text-white"
            />
            <button
              type="button"
              onClick={() => removeEvolution(idx)}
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

export default PokemonEvolutionsSection;
