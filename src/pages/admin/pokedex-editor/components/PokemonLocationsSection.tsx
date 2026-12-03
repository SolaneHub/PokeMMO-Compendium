import { Plus, Trash2 } from "lucide-react";

import Button from "@/components/ui/Button";
import type { Location } from "@/types/pokemon";

interface PokemonLocationsSectionProps {
  locations: Location[];
  onChange: (locations: Location[]) => void;
}

const PokemonLocationsSection = ({
  locations,
  onChange,
}: PokemonLocationsSectionProps) => {
  const addLocation = () =>
    onChange([
      ...locations,
      {
        region: "Kanto",
        location: "",
        type: "Grass",
        minLevel: 1,
        maxLevel: 5,
        season: "Any",
        rarityMorning: "Common",
        rarityDay: "Common",
        rarityNight: "Common",
      },
    ]);

  const updateLocation = (idx: number, patch: Partial<Location>) => {
    const next = [...locations];
    const existing = next[idx];
    if (!existing) return;
    next[idx] = { ...existing, ...patch };
    onChange(next);
  };

  const removeLocation = (idx: number) =>
    onChange(locations.filter((_, i) => i !== idx));

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-xs font-bold text-slate-400 uppercase">
          Locations ({locations.length})
        </h3>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          icon={Plus}
          onClick={addLocation}
        >
          Add Location
        </Button>
      </div>
      <div className="max-h-60 space-y-2 overflow-y-auto">
        {locations.map((loc, idx) => (
          <div
            key={`${loc.region}-${loc.location}-${loc.type ?? ""}-${loc.minLevel ?? ""}`}
            className="grid grid-cols-12 items-center gap-2 rounded bg-slate-800/50 p-2"
          >
            <input
              placeholder="Region"
              value={loc.region}
              onChange={(e) => updateLocation(idx, { region: e.target.value })}
              className="col-span-2 rounded bg-slate-700 p-1.5 text-xs text-white"
            />
            <input
              placeholder="Location"
              value={loc.location}
              onChange={(e) =>
                updateLocation(idx, { location: e.target.value })
              }
              className="col-span-4 rounded bg-slate-700 p-1.5 text-xs text-white"
            />
            <input
              placeholder="Method"
              value={loc.type}
              onChange={(e) => updateLocation(idx, { type: e.target.value })}
              className="col-span-2 rounded bg-slate-700 p-1.5 text-xs text-white"
            />
            <input
              type="number"
              placeholder="Min"
              value={loc.minLevel}
              onChange={(e) =>
                updateLocation(idx, {
                  minLevel: Number.parseInt(e.target.value, 10) || 1,
                })
              }
              className="col-span-1 rounded bg-slate-700 p-1.5 text-xs text-white"
            />
            <input
              type="number"
              placeholder="Max"
              value={loc.maxLevel}
              onChange={(e) =>
                updateLocation(idx, {
                  maxLevel: Number.parseInt(e.target.value, 10) || 1,
                })
              }
              className="col-span-1 rounded bg-slate-700 p-1.5 text-xs text-white"
            />
            <input
              placeholder="Rarity"
              value={loc.rarityDay}
              onChange={(e) =>
                updateLocation(idx, {
                  rarityMorning: e.target.value,
                  rarityDay: e.target.value,
                  rarityNight: e.target.value,
                })
              }
              className="col-span-1 rounded bg-slate-700 p-1.5 text-xs text-white"
            />
            <button
              type="button"
              onClick={() => removeLocation(idx)}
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

export default PokemonLocationsSection;
