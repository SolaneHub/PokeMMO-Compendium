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
}: PokemonStatsSectionProps) => (
  <fieldset>
    <legend className="mb-4 text-sm font-bold tracking-wider text-blue-400 uppercase">
      Stats & Nature
    </legend>
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      <div>
        <label
          htmlFor="editor-nature"
          className="mb-2 block text-sm font-medium"
        >
          Nature
        </label>
        <input
          id="editor-nature"
          list="natures-list"
          type="text"
          className="w-full rounded-lg border border-white/5 bg-[#0a0b0e] p-2.5 text-white focus:border-blue-400 focus:outline-none"
          value={formData.nature}
          onChange={(e) => onChange("nature", e.target.value)}
        />
        <datalist id="natures-list">
          <DataListOptions options={NATURES} />
        </datalist>
      </div>
      <div>
        <label
          htmlFor="editor-ability"
          className="mb-2 block text-sm font-medium"
        >
          Ability
        </label>
        <input
          id="editor-ability"
          list="abilities-list"
          type="text"
          className="w-full rounded-lg border border-white/5 bg-[#0a0b0e] p-2.5 text-white focus:border-blue-400 focus:outline-none"
          value={formData.ability}
          onChange={(e) => onChange("ability", e.target.value)}
        />
        <datalist id="abilities-list">
          <DataListOptions options={allAbilities} />
        </datalist>
      </div>
      <div className="grid grid-cols-1 gap-6 md:col-span-2 md:grid-cols-2">
        <div>
          <label
            htmlFor="editor-evs"
            className="mb-2 block text-sm font-medium"
          >
            EVs
          </label>
          <input
            id="editor-evs"
            type="text"
            className="w-full rounded-lg border border-white/5 bg-[#0a0b0e] p-2.5 text-white focus:border-blue-400 focus:outline-none"
            placeholder="e.g. 6 HP / 252 Atk / 252 Spe"
            value={formData.evs}
            onChange={(e) => onChange("evs", e.target.value)}
          />
        </div>
        <div>
          <label
            htmlFor="editor-ivs"
            className="mb-2 block text-sm font-medium"
          >
            IVs
          </label>
          <input
            id="editor-ivs"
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

export default PokemonStatsSection;
