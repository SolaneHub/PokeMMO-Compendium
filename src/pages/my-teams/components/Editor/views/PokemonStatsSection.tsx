import { useId } from "react";

import { DataListOptions } from "@/pages/my-teams/components/Editor/views/PokemonMovesetSection";
import {
  NATURES,
  type PokemonFormData,
} from "@/pages/my-teams/components/Editor/views/pokemonEditorHelpers";

interface PokemonStatsSectionProps {
  formData: PokemonFormData;
  allAbilities: string[];
  onChange: (field: keyof PokemonFormData, value: string) => void;
}

const PokemonStatsSection = ({
  formData,
  allAbilities,
  onChange,
}: PokemonStatsSectionProps) => {
  const natureInputId = useId();
  const naturesListId = useId();
  const abilityInputId = useId();
  const abilitiesListId = useId();
  const evsInputId = useId();
  const ivsInputId = useId();

  return (
    <fieldset>
      <legend className="mb-4 text-sm font-bold tracking-wider text-blue-400 uppercase">
        Stats & Nature
      </legend>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div>
          <label
            htmlFor={natureInputId}
            className="mb-2 block text-sm font-medium"
          >
            Nature
          </label>
          <input
            id={natureInputId}
            list={naturesListId}
            type="text"
            className="w-full rounded-lg border border-white/5 bg-[#0a0b0e] p-2.5 text-white focus:border-blue-400 focus:outline-none"
            value={formData.nature}
            onChange={(e) => onChange("nature", e.target.value)}
          />
          <datalist id={naturesListId}>
            <DataListOptions options={NATURES} />
          </datalist>
        </div>
        <div>
          <label
            htmlFor={abilityInputId}
            className="mb-2 block text-sm font-medium"
          >
            Ability
          </label>
          <input
            id={abilityInputId}
            list={abilitiesListId}
            type="text"
            className="w-full rounded-lg border border-white/5 bg-[#0a0b0e] p-2.5 text-white focus:border-blue-400 focus:outline-none"
            value={formData.ability}
            onChange={(e) => onChange("ability", e.target.value)}
          />
          <datalist id={abilitiesListId}>
            <DataListOptions options={allAbilities} />
          </datalist>
        </div>
        <div className="grid grid-cols-1 gap-6 md:col-span-2 md:grid-cols-2">
          <div>
            <label
              htmlFor={evsInputId}
              className="mb-2 block text-sm font-medium"
            >
              EVs
            </label>
            <input
              id={evsInputId}
              type="text"
              className="w-full rounded-lg border border-white/5 bg-[#0a0b0e] p-2.5 text-white focus:border-blue-400 focus:outline-none"
              placeholder="e.g. 6 HP / 252 Atk / 252 Spe"
              value={formData.evs}
              onChange={(e) => onChange("evs", e.target.value)}
            />
          </div>
          <div>
            <label
              htmlFor={ivsInputId}
              className="mb-2 block text-sm font-medium"
            >
              IVs
            </label>
            <input
              id={ivsInputId}
              type="text"
              className="w-full rounded-lg border border-white/5 bg-[#0a0b0e] p-2.5 text-white focus:border-blue-400 focus:outline-none"
              placeholder="e.g. 5x31/4x31/3x31/2x31/1x31/0"
              value={formData.ivs}
              onChange={(e) => onChange("ivs", e.target.value)}
            />
          </div>
        </div>
      </div>
    </fieldset>
  );
};

export default PokemonStatsSection;
