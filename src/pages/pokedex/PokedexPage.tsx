import { BookOpen } from "lucide-react";
import { useMemo, useState, useTransition } from "react";

import PageLayout from "@/components/PageLayout";
import PokemonGrid from "@/components/PokemonGrid";
import PokemonSummary from "@/components/PokemonSummary";
import SearchBar from "@/components/ui/SearchBar";
import { usePokedexContext } from "@/context/PokedexContext";
import type { Pokemon } from "@/types/pokemon";
import { FEATURE_CONFIG } from "@/utils/featureConfig";
import {
  filterPokedexByQuery,
  getPokedexMainList,
} from "@/utils/pokemonHelpers";

function PokedexPage() {
  const { allPokemonData, isLoading, error, refetch } = usePokedexContext();
  const accentColor = FEATURE_CONFIG["pokedex"].color;
  const [searchTerm, setSearchTerm] = useState("");
  const [deferredSearchTerm, setDeferredSearchTerm] = useState("");
  const [isPending, startTransition] = useTransition();
  const [selectedPokemon, setSelectedPokemon] = useState<Pokemon | null>(null);

  const handleSearchChange = (value: string) => {
    setSearchTerm(value);
    startTransition(() => {
      setDeferredSearchTerm(value);
    });
  };

  const mainPokemonList = useMemo(
    () => getPokedexMainList(allPokemonData || []),
    [allPokemonData]
  );

  const filteredPokemon = useMemo(
    () => filterPokedexByQuery(mainPokemonList, deferredSearchTerm),
    [mainPokemonList, deferredSearchTerm]
  );

  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="mt-20 flex flex-col items-center gap-4">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-800 border-t-blue-400" />
          <p className="text-slate-400">Loading Pokémon data...</p>
        </div>
      );
    }
    if (error) {
      return (
        <div
          role="alert"
          className="mt-16 flex flex-col items-center gap-4 rounded-xl border border-red-500/30 bg-red-950/30 px-6 py-8 text-center"
        >
          <p className="text-base font-medium text-red-200">
            Failed to load Pokémon data. Please try again.
          </p>
          <button
            type="button"
            onClick={() => {
              refetch().catch(() => {
                // Error state is handled by PokedexContext
              });
            }}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
          >
            Retry
          </button>
        </div>
      );
    }
    return (
      <div className="w-full">
        <PokemonGrid
          key="pokedex-main-grid"
          pokemonList={filteredPokemon}
          selectedPokemon={selectedPokemon}
          onSelectPokemon={setSelectedPokemon}
          isPending={isPending}
        />
      </div>
    );
  };

  return (
    <PageLayout title="Pokédex">
      <div className="flex w-full flex-col items-center space-y-2 text-center">
        <h1 className="flex items-center gap-3 text-3xl font-bold text-slate-200">
          <BookOpen style={{ color: accentColor }} size={32} />
          Pokédex
        </h1>
        <p className="text-slate-400">
          Search and view details for all Pokémon.
        </p>
      </div>

      <div className="flex w-full justify-center">
        <SearchBar
          value={searchTerm}
          onChange={handleSearchChange}
          placeholder="Search Pokémon..."
          ariaLabel="Search Pokémon"
          className="max-w-2xl"
        />
      </div>

      {renderContent()}

      {selectedPokemon !== null && (
        <PokemonSummary
          key={selectedPokemon.id}
          pokemon={selectedPokemon}
          allPokemon={allPokemonData || []}
          onClose={() => setSelectedPokemon(null)}
          onSelectPokemon={setSelectedPokemon}
        />
      )}
    </PageLayout>
  );
}

export default PokedexPage;
