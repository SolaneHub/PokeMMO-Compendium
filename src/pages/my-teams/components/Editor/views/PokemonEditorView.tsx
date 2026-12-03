import { Save, Search } from "lucide-react";
import type React from "react";
import { memo, useState } from "react";

import Button from "@/components/ui/Button";
import { useMoves } from "@/context/MovesContext";
import { usePokedexContext } from "@/context/PokedexContext";
import type { TeamMember } from "@/types/teams";
import { getPokemonIdByName } from "@/utils/pokedexDataExtraction";

const NATURES = [
  "Adamant",
  "Bashful",
  "Bold",
  "Brave",
  "Calm",
  "Careful",
  "Docile",
  "Gentle",
  "Hardy",
  "Hasty",
  "Impish",
  "Jolly",
  "Lax",
  "Lonely",
  "Mild",
  "Modest",
  "Naive",
  "Naughty",
  "Quiet",
  "Quirky",
  "Rash",
  "Relaxed",
  "Sassy",
  "Serious",
  "Timid",
];

interface DataListOptionsProps {
  options: string[];
}

const DataListOptions = memo(({ options }: DataListOptionsProps) => (
  <>
    {options.map((val) => (
      <option key={val} value={val} />
    ))}
  </>
));
DataListOptions.displayName = "DataListOptions";

interface PokemonFormData extends Omit<TeamMember, "moves"> {
  moves: string[];
}

const getInitialFormData = (inputData: TeamMember | null): PokemonFormData => {
  if (inputData) {
    return {
      name: inputData.name || "",
      item: inputData.item || "",
      ability: inputData.ability || "",
      nature: inputData.nature || "",
      evs: inputData.evs || "",
      ivs: inputData.ivs || "",
      moves: [
        inputData.moves?.[0] || "",
        inputData.moves?.[1] || "",
        inputData.moves?.[2] || "",
        inputData.moves?.[3] || "",
      ],
      dexId: inputData.dexId || null,
    };
  }
  return {
    name: "",
    item: "",
    ability: "",
    nature: "",
    evs: "",
    ivs: "",
    moves: ["", "", "", ""],
    dexId: null,
  };
};

interface PokemonEditorViewProps {
  data: TeamMember | null;
  onSave: (data: TeamMember) => void;
}

const PokemonEditorView = ({ data, onSave }: PokemonEditorViewProps) => {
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
    if (e) e.preventDefault();
    if (!formData.name.trim()) return;
    const cleanMoves = formData.moves.filter((m) => m.trim() !== "");
    const pokemonDexId = getPokemonIdByName(formData.name, allPokemonData);
    onSave({ ...formData, moves: cleanMoves, dexId: pokemonDexId });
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
        <form id="pokemon-form" onSubmit={handleSubmit} className="space-y-8">
          {/* Section: Core Info */}
          <div>
            <h3 className="mb-4 text-sm font-bold tracking-wider text-blue-400 uppercase">
              Core Info
            </h3>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="group">
                <label
                  htmlFor="editor-pokemon-name"
                  className="mb-2 block text-sm font-medium"
                >
                  Pokémon Name
                </label>
                <div className="relative">
                  <input
                    id="editor-pokemon-name"
                    list="pokemon-list"
                    type="text"
                    required
                    className="w-full rounded-lg border border-white/5 bg-[#0a0b0e] p-3 text-white transition-colors focus:border-blue-400 focus:outline-none"
                    placeholder="e.g. Garchomp"
                    value={formData.name}
                    onChange={(e) => handleChange("name", e.target.value)}
                  />
                  <Search
                    className="absolute top-3.5 left-3 text-slate-500"
                    size={18}
                  />
                  <datalist id="pokemon-list">
                    <DataListOptions options={allPokemonNames} />
                  </datalist>
                </div>
              </div>
              <div>
                <label
                  htmlFor="editor-held-item"
                  className="mb-2 block text-sm font-medium"
                >
                  Held Item
                </label>
                <input
                  id="editor-held-item"
                  list="items-list"
                  type="text"
                  className="w-full rounded-lg border border-white/5 bg-[#0a0b0e] p-3 text-white transition-colors focus:border-blue-400 focus:outline-none"
                  placeholder="e.g. Choice Scarf"
                  value={formData.item}
                  onChange={(e) => handleChange("item", e.target.value)}
                />
                <datalist id="items-list">
                  <DataListOptions options={allItems} />
                </datalist>
              </div>
            </div>
          </div>

          <div className="h-px bg-white/5" />

          {/* Section: Stats */}
          <div>
            <h3 className="mb-4 text-sm font-bold tracking-wider text-blue-400 uppercase">
              Stats & Nature
            </h3>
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
                  onChange={(e) => handleChange("nature", e.target.value)}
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
                  onChange={(e) => handleChange("ability", e.target.value)}
                />
                <datalist id="abilities-list">
                  {allAbilities.map((a) => (
                    <option key={a} value={a} />
                  ))}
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
                    onChange={(e) => handleChange("evs", e.target.value)}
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
                    onChange={(e) => handleChange("ivs", e.target.value)}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="h-px bg-white/5" />

          {/* Section: Moves */}
          <div>
            <h3 className="mb-4 text-sm font-bold tracking-wider text-blue-400 uppercase">
              Moveset
            </h3>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {(() => {
                const moveCounts = new Map<string, number>();
                return formData.moves.map((move, idx) => {
                  const baseKey = move || "empty";
                  const count = (moveCounts.get(baseKey) ?? 0) + 1;
                  moveCounts.set(baseKey, count);
                  return (
                    <div
                      key={`move-slot-${baseKey}-${count}`}
                      className="relative"
                    >
                      <span className="absolute top-3.5 left-3 font-mono text-[10px] font-bold text-slate-500 uppercase">
                        #{idx + 1}
                      </span>
                      <input
                        list="moves-list"
                        type="text"
                        className="w-full rounded-lg border border-white/5 bg-[#0a0b0e] p-2.5 pl-10 text-white focus:border-blue-400 focus:outline-none"
                        placeholder="Select move..."
                        value={move}
                        onChange={(e) => handleMoveChange(idx, e.target.value)}
                      />
                    </div>
                  );
                });
              })()}
            </div>
            <datalist id="moves-list">
              <DataListOptions options={allMoves} />
            </datalist>
          </div>
        </form>
      </div>
    </div>
  );
};

export default PokemonEditorView;
