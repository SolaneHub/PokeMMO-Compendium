import { POKEMON_TYPES } from "@/constants/calculatorConstants";
import type { PokemonType } from "@/types/pokemon";

interface PokemonTypeSelectorProps {
  selectedTypes: PokemonType[];
  onToggleType: (type: PokemonType) => void;
}

const PokemonTypeSelector = ({
  selectedTypes,
  onToggleType,
}: PokemonTypeSelectorProps) => (
  <fieldset>
    <legend className="mb-2 block text-xs font-bold text-slate-400 uppercase">
      Types (max 2)
    </legend>
    <div className="flex flex-wrap gap-1.5">
      {POKEMON_TYPES.map((type) => {
        const selected = selectedTypes.includes(type as PokemonType);
        return (
          <button
            key={type}
            type="button"
            aria-pressed={selected}
            onClick={() => onToggleType(type as PokemonType)}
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
  </fieldset>
);

export default PokemonTypeSelector;
