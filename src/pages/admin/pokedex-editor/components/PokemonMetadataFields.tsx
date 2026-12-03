import {
  parseCommaSeparatedList,
  parseIntOrZero,
} from "@/pages/admin/pokedex-editor/components/pokemonBasicInfoHelpers";
import type { Pokemon } from "@/types/pokemon";

interface PokemonMetadataFieldsProps {
  formData: Pokemon;
  onUpdateField: <K extends keyof Pokemon>(field: K, value: Pokemon[K]) => void;
}

const PokemonMetadataFields = ({
  formData,
  onUpdateField,
}: PokemonMetadataFieldsProps) => (
  <>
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
            onUpdateField("catchRate", parseIntOrZero(e.target.value))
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
            onUpdateField("genderRatio", parseIntOrZero(e.target.value))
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
            onUpdateField("height", parseIntOrZero(e.target.value))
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
            onUpdateField("weight", parseIntOrZero(e.target.value))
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
            onUpdateField("tiers", parseCommaSeparatedList(e.target.value))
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
  </>
);

export default PokemonMetadataFields;
