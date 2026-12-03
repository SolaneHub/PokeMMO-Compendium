import { POKEMON_TYPES } from "@/constants/calculatorConstants";
import type { Pokemon, PokemonType } from "@/types/pokemon";

interface PokemonBasicInfoSectionProps {
  formData: Pokemon;
  onUpdateField: <K extends keyof Pokemon>(field: K, value: Pokemon[K]) => void;
}

const PokemonBasicInfoSection = ({
  formData,
  onUpdateField,
}: PokemonBasicInfoSectionProps) => {
  const handleToggleType = (type: PokemonType) => {
    const next = formData.types.includes(type)
      ? formData.types.filter((t) => t !== type)
      : formData.types.length < 2
        ? [...formData.types, type]
        : [formData.types[1] ?? type, type];
    onUpdateField("types", next);
  };

  return (
    <>
      {/* Core Info */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <div>
          <label
            htmlFor="pokemon-id"
            className="mb-1 block text-xs font-bold text-slate-400 uppercase"
          >
            ID
          </label>
          <input
            id="pokemon-id"
            type="number"
            value={formData.id}
            onChange={(e) =>
              onUpdateField("id", Number.parseInt(e.target.value, 10) || 0)
            }
            className="w-full rounded bg-slate-800 p-2 text-sm text-white"
            required
          />
        </div>
        <div>
          <label
            htmlFor="pokemon-dex-id"
            className="mb-1 block text-xs font-bold text-slate-400 uppercase"
          >
            Dex ID
          </label>
          <input
            id="pokemon-dex-id"
            type="number"
            value={formData.dexId}
            onChange={(e) =>
              onUpdateField("dexId", Number.parseInt(e.target.value, 10) || 0)
            }
            className="w-full rounded bg-slate-800 p-2 text-sm text-white"
            required
          />
        </div>
        <div className="col-span-2">
          <label
            htmlFor="pokemon-name"
            className="mb-1 block text-xs font-bold text-slate-400 uppercase"
          >
            Name
          </label>
          <input
            id="pokemon-name"
            value={formData.name}
            onChange={(e) => onUpdateField("name", e.target.value)}
            className="w-full rounded bg-slate-800 p-2 text-sm text-white"
            required
          />
        </div>
      </div>

      {/* Types */}
      <div>
        <span className="mb-2 block text-xs font-bold text-slate-400 uppercase">
          Types (max 2)
        </span>
        <div className="flex flex-wrap gap-1.5">
          {POKEMON_TYPES.map((type) => {
            const selected = formData.types.includes(type as PokemonType);
            return (
              <button
                key={type}
                type="button"
                aria-pressed={selected}
                onClick={() => handleToggleType(type as PokemonType)}
                className={`rounded px-2.5 py-1 text-xs font-semibold transition-colors ${
                  selected
                    ? "bg-blue-600 text-white"
                    : "bg-slate-800 text-slate-400 hover:text-white"
                }`}
              >
                {type}
              </button>
            );
          })}
        </div>
      </div>

      {/* Metadata */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <div>
          <label
            htmlFor="pokemon-catch-rate"
            className="mb-1 block text-xs font-bold text-slate-400 uppercase"
          >
            Catch Rate
          </label>
          <input
            id="pokemon-catch-rate"
            type="number"
            value={formData.catchRate}
            onChange={(e) =>
              onUpdateField(
                "catchRate",
                Number.parseInt(e.target.value, 10) || 0
              )
            }
            className="w-full rounded bg-slate-800 p-2 text-sm text-white"
          />
        </div>
        <div>
          <label
            htmlFor="pokemon-gender-ratio"
            className="mb-1 block text-xs font-bold text-slate-400 uppercase"
          >
            Gender Ratio (0-255)
          </label>
          <input
            id="pokemon-gender-ratio"
            type="number"
            value={formData.genderRatio}
            onChange={(e) =>
              onUpdateField(
                "genderRatio",
                Number.parseInt(e.target.value, 10) || 0
              )
            }
            className="w-full rounded bg-slate-800 p-2 text-sm text-white"
          />
        </div>
        <div>
          <label
            htmlFor="pokemon-height"
            className="mb-1 block text-xs font-bold text-slate-400 uppercase"
          >
            Height (dm)
          </label>
          <input
            id="pokemon-height"
            type="number"
            value={formData.height}
            onChange={(e) =>
              onUpdateField("height", Number.parseInt(e.target.value, 10) || 0)
            }
            className="w-full rounded bg-slate-800 p-2 text-sm text-white"
          />
        </div>
        <div>
          <label
            htmlFor="pokemon-weight"
            className="mb-1 block text-xs font-bold text-slate-400 uppercase"
          >
            Weight (hg)
          </label>
          <input
            id="pokemon-weight"
            type="number"
            value={formData.weight}
            onChange={(e) =>
              onUpdateField("weight", Number.parseInt(e.target.value, 10) || 0)
            }
            className="w-full rounded bg-slate-800 p-2 text-sm text-white"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div>
          <label
            htmlFor="pokemon-exp-type"
            className="mb-1 block text-xs font-bold text-slate-400 uppercase"
          >
            Growth Rate
          </label>
          <input
            id="pokemon-exp-type"
            value={formData.expType}
            onChange={(e) => onUpdateField("expType", e.target.value)}
            className="w-full rounded bg-slate-800 p-2 text-sm text-white"
          />
        </div>
        <div>
          <label
            htmlFor="pokemon-tiers"
            className="mb-1 block text-xs font-bold text-slate-400 uppercase"
          >
            Tiers (comma-separated)
          </label>
          <input
            id="pokemon-tiers"
            value={formData.tiers.join(", ")}
            onChange={(e) =>
              onUpdateField(
                "tiers",
                e.target.value
                  .split(",")
                  .map((s) => s.trim())
                  .filter(Boolean)
              )
            }
            className="w-full rounded bg-slate-800 p-2 text-sm text-white"
          />
        </div>
        <div className="flex items-end pb-2">
          <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-slate-300">
            <input
              type="checkbox"
              checked={formData.obtainable}
              onChange={(e) => onUpdateField("obtainable", e.target.checked)}
            />
            Obtainable in PokéMMO
          </label>
        </div>
      </div>

      {/* Abilities & Egg Groups */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div>
          <label
            htmlFor="pokemon-main-abilities"
            className="mb-1 block text-xs font-bold text-slate-400 uppercase"
          >
            Main Abilities (comma-separated)
          </label>
          <input
            id="pokemon-main-abilities"
            value={formData.abilities.main.join(", ")}
            onChange={(e) =>
              onUpdateField("abilities", {
                ...formData.abilities,
                main: e.target.value
                  .split(",")
                  .map((s) => s.trim())
                  .filter(Boolean),
              })
            }
            className="w-full rounded bg-slate-800 p-2 text-sm text-white"
          />
        </div>
        <div>
          <label
            htmlFor="pokemon-hidden-ability"
            className="mb-1 block text-xs font-bold text-slate-400 uppercase"
          >
            Hidden Ability
          </label>
          <input
            id="pokemon-hidden-ability"
            value={formData.abilities.hidden || ""}
            onChange={(e) =>
              onUpdateField("abilities", {
                ...formData.abilities,
                hidden: e.target.value.trim() || null,
              })
            }
            className="w-full rounded bg-slate-800 p-2 text-sm text-white"
          />
        </div>
        <div>
          <label
            htmlFor="pokemon-egg-groups"
            className="mb-1 block text-xs font-bold text-slate-400 uppercase"
          >
            Egg Groups (comma-separated)
          </label>
          <input
            id="pokemon-egg-groups"
            value={formData.eggGroups.join(", ")}
            onChange={(e) =>
              onUpdateField(
                "eggGroups",
                e.target.value
                  .split(",")
                  .map((s) => s.trim())
                  .filter(Boolean)
              )
            }
            className="w-full rounded bg-slate-800 p-2 text-sm text-white"
          />
        </div>
      </div>
    </>
  );
};

export default PokemonBasicInfoSection;
