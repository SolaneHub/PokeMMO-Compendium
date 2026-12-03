import type { BaseStats, PokemonYields } from "@/types/pokemon";

interface PokemonStatsSectionProps {
  baseStats: BaseStats;
  yields: PokemonYields;
  onStatChange: (stat: keyof BaseStats, value: string) => void;
  onYieldChange: (field: keyof PokemonYields, value: string) => void;
}

const BASE_STAT_KEYS = ["hp", "atk", "def", "spa", "spd", "spe"] as const;

const YIELD_FIELDS: readonly [keyof PokemonYields, string][] = [
  ["exp", "EXP"],
  ["evHp", "HP"],
  ["evAtk", "Atk"],
  ["evDef", "Def"],
  ["evSpa", "SpA"],
  ["evSpd", "SpD"],
  ["evSpe", "Spe"],
];

const PokemonStatsSection = ({
  baseStats,
  yields,
  onStatChange,
  onYieldChange,
}: PokemonStatsSectionProps) => {
  return (
    <>
      {/* Base Stats */}
      <div>
        <h3 className="mb-2 text-xs font-bold text-slate-400 uppercase">
          Base Stats
        </h3>
        <div className="grid grid-cols-3 gap-2 md:grid-cols-6">
          {BASE_STAT_KEYS.map((stat) => (
            <div key={stat}>
              <label
                htmlFor={`stat-${stat}`}
                className="mb-1 block text-[10px] font-bold text-slate-400 uppercase"
              >
                {stat}
              </label>
              <input
                id={`stat-${stat}`}
                type="number"
                value={baseStats[stat]}
                onChange={(e) => onStatChange(stat, e.target.value)}
                className="w-full rounded bg-slate-800 p-2 text-sm text-white"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Yields */}
      <div>
        <h3 className="mb-2 text-xs font-bold text-slate-400 uppercase">
          EXP & EV Yields
        </h3>
        <div className="grid grid-cols-4 gap-2 md:grid-cols-7">
          {YIELD_FIELDS.map(([field, label]) => (
            <div key={field}>
              <label
                htmlFor={`yield-${field}`}
                className="mb-1 block text-[10px] font-bold text-slate-400 uppercase"
              >
                {label}
              </label>
              <input
                id={`yield-${field}`}
                type="number"
                value={yields[field]}
                onChange={(e) => onYieldChange(field, e.target.value)}
                className="w-full rounded bg-slate-800 p-2 text-sm text-white"
              />
            </div>
          ))}
        </div>
      </div>
    </>
  );
};

export default PokemonStatsSection;
