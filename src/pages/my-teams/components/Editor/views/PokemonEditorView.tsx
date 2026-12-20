import { Save, Search } from "lucide-react";
import type React from "react";
import { useId, useState } from "react";

import Button from "@/components/ui/Button";
import { useMoves } from "@/context/MovesContext";
import { usePokedexContext } from "@/context/PokedexContext";
import {
  DataListOptions,
  PokemonMovesetSection,
} from "@/pages/my-teams/components/Editor/views/PokemonMovesetSection";
import PokemonStatsSection from "@/pages/my-teams/components/Editor/views/PokemonStatsSection";
import {
  buildSavedTeamMember,
  getInitialFormData,
  type PokemonFormData,
} from "@/pages/my-teams/components/Editor/views/pokemonEditorHelpers";
import type { TeamMember } from "@/types/teams";

interface PokemonEditorViewProps {
  data: TeamMember | null;
  onSave: (data: TeamMember) => void;
}

const PokemonEditorView = ({ data, onSave }: PokemonEditorViewProps) => {
  const formId = useId();
  const nameInputId = useId();
  const pokemonListId = useId();
  const heldItemInputId = useId();
  const itemsListId = useId();
  const {
    pokemonNames: allPokemonNames = [],
    itemNames: allItems = [],
    abilityNames: allAbilities = [],
    allPokemonData,
  } = usePokedexContext();
  const { moves: masterMoves } = useMoves();
  const allMoves = masterMoves
    .map((m) => m.name)
    .sort((a, b) => a.localeCompare(b));

  const [formData, setFormData] = useState<PokemonFormData>(() =>
    getInitialFormData(data)
  );

  const handleChange = (field: keyof PokemonFormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleMoveChange = (index: number, value: string) => {
    setFormData((prev) => {
      const newMoves = [...prev.moves];
      newMoves[index] = value;
      return { ...prev, moves: newMoves };
    });
  };

  const handleSubmit = (e?: React.SyntheticEvent<HTMLFormElement>) => {
    if (e) {
      e.preventDefault();
    }
    if (!formData.name.trim()) {
      return;
    }
    onSave(buildSavedTeamMember(formData, allPokemonData));
  };

  return (
    <div className="animate-fade-in flex flex-col rounded-xl border border-white/5 bg-[#111216] p-6 text-white shadow-sm">
      <div className="flex flex-1 animate-[fade-in_0.3s_ease-out] flex-col">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between border-b-2 border-blue-600 pb-2.5 text-white">
          <div>
            <h2 className="text-xl font-bold">
              {data?.name ? `Editing ${data.name}` : "Edit Pokémon Slot"}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Configure stats, moves, and held item.
            </p>
          </div>
          <Button
            onClick={() => handleSubmit()}
            variant="primary"
            size="md"
            className="bg-green-600 hover:bg-green-500"
            icon={Save}
          >
            Apply
          </Button>
        </div>

        {/* Form Body */}
        <form id={formId} onSubmit={handleSubmit} className="space-y-8">
          <fieldset>
            <legend className="mb-4 text-sm font-bold tracking-wider text-blue-400 uppercase">
              Core Info
            </legend>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="group">
                <label
                  htmlFor={nameInputId}
                  className="mb-2 block text-sm font-medium"
                >
                  Pokémon Name
                </label>
                <div className="relative">
                  <input
                    id={nameInputId}
                    list={pokemonListId}
                    type="text"
                    required={true}
                    className="w-full rounded-lg border border-white/5 bg-[#0a0b0e] p-3 text-white transition-colors focus:border-blue-400 focus:outline-none"
                    placeholder="e.g. Garchomp"
                    value={formData.name}
                    onChange={(e) => handleChange("name", e.target.value)}
                  />
                  <Search
                    className="absolute top-3.5 left-3 text-slate-500"
                    size={18}
                  />
                  <datalist id={pokemonListId}>
                    <DataListOptions options={allPokemonNames} />
                  </datalist>
                </div>
              </div>
              <div>
                <label
                  htmlFor={heldItemInputId}
                  className="mb-2 block text-sm font-medium"
                >
                  Held Item
                </label>
                <input
                  id={heldItemInputId}
                  list={itemsListId}
                  type="text"
                  className="w-full rounded-lg border border-white/5 bg-[#0a0b0e] p-3 text-white transition-colors focus:border-blue-400 focus:outline-none"
                  placeholder="e.g. Choice Scarf"
                  value={formData.item}
                  onChange={(e) => handleChange("item", e.target.value)}
                />
                <datalist id={itemsListId}>
                  <DataListOptions options={allItems} />
                </datalist>
              </div>
            </div>
          </fieldset>

          <div className="h-px bg-white/5" />

          <PokemonStatsSection
            formData={formData}
            allAbilities={allAbilities}
            onChange={handleChange}
          />

          <div className="h-px bg-white/5" />

          <PokemonMovesetSection
            moves={formData.moves}
            allMoves={allMoves}
            onMoveChange={handleMoveChange}
          />
        </form>
      </div>
    </div>
  );
};

export default PokemonEditorView;
