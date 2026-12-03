import PokemonMetadataFields from "@/pages/admin/pokedex-editor/components/PokemonMetadataFields";
import PokemonTypeSelector from "@/pages/admin/pokedex-editor/components/PokemonTypeSelector";
import {
  parseCommaSeparatedList,
  parseIntOrZero,
  togglePokemonType,
} from "@/pages/admin/pokedex-editor/components/pokemonBasicInfoHelpers";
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
    onUpdateField("types", togglePokemonType(formData.types, type));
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
              onUpdateField("id", parseIntOrZero(e.target.value))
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
              onUpdateField("dexId", parseIntOrZero(e.target.value))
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
      <PokemonTypeSelector
        selectedTypes={formData.types}
        onToggleType={handleToggleType}
      />

      {/* Metadata */}
      <PokemonMetadataFields
        formData={formData}
        onUpdateField={onUpdateField}
      />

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
                main: parseCommaSeparatedList(e.target.value),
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
                parseCommaSeparatedList(e.target.value)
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
