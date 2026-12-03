import { Plus, RefreshCw, Save, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";

import Button from "@/components/ui/Button";
import PageTitle from "@/components/ui/PageTitle";
import { useConfirm } from "@/context/ConfirmationContext";
import { useMoves } from "@/context/MovesContext";
import { usePokedexContext } from "@/context/PokedexContext";
import { useToast } from "@/context/ToastContext";
import {
  deletePokedexEntry,
  savePokedexEntry,
  updatePokedexSummary,
} from "@/firebase/services/pokedexService";
import type { BaseStats, Pokemon, PokemonYields } from "@/types/pokemon";

import PokemonBasicInfoSection from "./components/PokemonBasicInfoSection";
import PokemonEvolutionsSection from "./components/PokemonEvolutionsSection";
import PokemonListSidebar from "./components/PokemonListSidebar";
import PokemonLocationsSection from "./components/PokemonLocationsSection";
import PokemonMovesSection from "./components/PokemonMovesSection";
import PokemonStatsSection from "./components/PokemonStatsSection";
import { INITIAL_POKEMON_STATE } from "./constants";

const PokedexEditorPage = () => {
  const {
    fullList: pokedex,
    isLoading: loading,
    refetch,
    getPokemonDetails,
  } = usePokedexContext();
  const { moves: masterMoves, movesByName } = useMoves();
  const showToast = useToast();
  const confirm = useConfirm();

  const [selectedPokemonId, setSelectedPokemonId] = useState<number | null>(
    null
  );
  const [searchTerm, setSearchTerm] = useState("");
  const [formData, setFormData] = useState<Pokemon>(INITIAL_POKEMON_STATE);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);

  const filteredList = (pokedex || []).filter(
    (p) =>
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      String(p.id).includes(searchTerm)
  );

  useEffect(() => {
    let active = true;
    const loadSelected = async () => {
      if (selectedPokemonId == null) {
        setFormData(INITIAL_POKEMON_STATE);
        return;
      }

      setIsLoadingDetails(true);
      const details = await getPokemonDetails(selectedPokemonId);
      if (!active) return;

      if (details) {
        setFormData(structuredClone(details));
      } else {
        const fallback = pokedex.find((p) => p.id === selectedPokemonId);
        setFormData(
          fallback ? structuredClone(fallback) : INITIAL_POKEMON_STATE
        );
      }
      setIsLoadingDetails(false);
    };

    loadSelected();
    return () => {
      active = false;
    };
  }, [selectedPokemonId, getPokemonDetails, pokedex]);

  const handleCreateNew = () => {
    setSelectedPokemonId(null);
    const nextId =
      pokedex.length > 0 ? Math.max(...pokedex.map((p) => p.id)) + 1 : 1;
    setFormData({ ...INITIAL_POKEMON_STATE, id: nextId, dexId: nextId });
  };

  const handleSave = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!formData.name || formData.id <= 0) {
      showToast("Valid numeric ID and Name are required.", "error");
      return;
    }

    setIsSaving(true);
    try {
      await savePokedexEntry(formData);
      const updatedList = pokedex.some((p) => p.id === formData.id)
        ? pokedex.map((p) => (p.id === formData.id ? formData : p))
        : [...pokedex, formData];
      await updatePokedexSummary(updatedList);
      await refetch();
      showToast(`${formData.name} saved successfully!`, "success");
    } catch (error) {
      console.error("Error saving Pokemon:", error);
      showToast("Failed to save Pokemon.", "error");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!formData.id) return;
    const confirmed = await confirm({
      title: "Delete Pokemon",
      message: `Are you sure you want to delete ${formData.name}?`,
      confirmText: "Delete",
      cancelText: "Cancel",
    });
    if (!confirmed) return;

    setIsSaving(true);
    try {
      await deletePokedexEntry(formData.id);
      const updatedList = pokedex.filter((p) => p.id !== formData.id);
      await updatePokedexSummary(updatedList);
      await refetch();
      setSelectedPokemonId(null);
      setFormData(INITIAL_POKEMON_STATE);
      showToast(`${formData.name} deleted.`, "success");
    } catch (error) {
      console.error("Error deleting Pokemon:", error);
      showToast("Failed to delete Pokemon.", "error");
    } finally {
      setIsSaving(false);
    }
  };

  const updateField = <K extends keyof Pokemon>(field: K, value: Pokemon[K]) =>
    setFormData((prev) => ({ ...prev, [field]: value }));

  const handleStatChange = (stat: keyof BaseStats, value: string) =>
    setFormData((prev) => ({
      ...prev,
      baseStats: { ...prev.baseStats, [stat]: Number.parseInt(value, 10) || 0 },
    }));

  const handleYieldChange = (field: keyof PokemonYields, value: string) =>
    setFormData((prev) => ({
      ...prev,
      yields: { ...prev.yields, [field]: Number.parseInt(value, 10) || 0 },
    }));

  return (
    <div className="mx-auto max-w-7xl p-4 text-white">
      <PageTitle title="Pokedex Editor" />
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Pokedex Editor</h1>
        <Button
          variant="secondary"
          size="sm"
          icon={Plus}
          onClick={handleCreateNew}
        >
          New Pokemon
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <PokemonListSidebar
          pokemonList={filteredList}
          selectedPokemonId={selectedPokemonId}
          searchTerm={searchTerm}
          loading={loading}
          onSearchChange={setSearchTerm}
          onSelectPokemon={setSelectedPokemonId}
        />

        <div className="rounded-xl border border-white/10 bg-[#1a1b20] p-6 lg:col-span-9">
          {isLoadingDetails ? (
            <div className="flex h-40 items-center justify-center gap-2 text-slate-400">
              <RefreshCw className="animate-spin" size={18} />
              <span>Loading details...</span>
            </div>
          ) : (
            <form onSubmit={handleSave} className="space-y-6">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <h2 className="text-lg font-bold">
                  {formData.name || "New Pokemon"}
                </h2>
                <div className="flex gap-2">
                  {selectedPokemonId != null && (
                    <Button
                      type="button"
                      variant="danger"
                      size="sm"
                      icon={Trash2}
                      onClick={handleDelete}
                      disabled={isSaving}
                    >
                      Delete
                    </Button>
                  )}
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    icon={Save}
                    disabled={isSaving}
                  >
                    {isSaving ? "Saving..." : "Save"}
                  </Button>
                </div>
              </div>

              <PokemonBasicInfoSection
                formData={formData}
                onUpdateField={updateField}
              />
              <PokemonStatsSection
                baseStats={formData.baseStats}
                yields={formData.yields}
                onStatChange={handleStatChange}
                onYieldChange={handleYieldChange}
              />
              <PokemonEvolutionsSection
                evolutions={formData.evolutions}
                onChange={(evolutions) => updateField("evolutions", evolutions)}
              />
              <PokemonMovesSection
                moves={formData.moves}
                masterMoves={masterMoves}
                movesByName={movesByName}
                onChange={(moves) => updateField("moves", moves)}
              />
              <PokemonLocationsSection
                locations={formData.locations}
                onChange={(locations) => updateField("locations", locations)}
              />
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default PokedexEditorPage;
