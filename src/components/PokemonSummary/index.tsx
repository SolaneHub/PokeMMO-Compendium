import { useEffect, useRef, useState } from "react";

import Tabs from "@/components/ui/Tabs";
import TypeBadge from "@/components/ui/TypeBadge";
import { usePokedexContext } from "@/context/PokedexContext";
import { usePokemonUI } from "@/hooks/usePokemonUI";
import type { Pokemon } from "@/types/pokemon";
import { getPokemonBackgroundStyle } from "@/utils/pokemonColors";
import { formatHeight, formatWeight } from "@/utils/pokemonFormatters";
import { getPokemonVariants } from "@/utils/pokemonHelpers";
import { calculateDefenses } from "@/utils/typeUtils";

import PokemonEvolutions from "./PokemonEvolutions";
import PokemonLocations from "./PokemonLocations";
import PokemonMoves from "./PokemonMoves";
import PokemonOverview from "./PokemonOverview";
import PokemonStats from "./PokemonStats";

interface PokemonSummaryProps {
  pokemon: Pokemon | null;
  allPokemon: Pokemon[];
  onClose: () => void;
  onSelectPokemon: (pokemon: Pokemon) => void;
}

const formatPokedexId = (dexId: number) =>
  dexId > 0 ? `#${String(dexId).padStart(3, "0")}` : "???";

const shouldUseInitialPokemon = (pokemon: Pokemon) =>
  Boolean(pokemon._isFullData) || pokemon.moves.length > 0;

interface TabPanelParams {
  activeTab: string;
  pokemon: Pokemon;
  allPokemon: Pokemon[];
  defenses: Record<string, number>;
  variants: string[];
  onSelectPokemon: (pokemon: Pokemon) => void;
}

function renderTabPanel({
  activeTab,
  pokemon,
  allPokemon,
  defenses,
  variants,
  onSelectPokemon,
}: TabPanelParams) {
  switch (activeTab) {
    case "OVERVIEW": {
      return (
        <div className="space-y-6">
          <PokemonOverview pokemon={pokemon} />
        </div>
      );
    }
    case "STATS": {
      return <PokemonStats stats={pokemon.baseStats} defenses={defenses} />;
    }
    case "MOVES": {
      return <PokemonMoves moves={pokemon.moves || []} />;
    }
    case "LOCATIONS": {
      return <PokemonLocations locations={pokemon.locations || []} />;
    }
    case "EVOLUTIONS": {
      return (
        <PokemonEvolutions
          pokemon={pokemon}
          allPokemon={allPokemon}
          onSelectPokemon={onSelectPokemon}
          variants={variants}
        />
      );
    }
    default: {
      return null;
    }
  }
}

function syncModalState(
  dialog: HTMLDialogElement | null,
  isOpen: boolean
): void {
  if (isOpen) {
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
  } else {
    dialog?.close();
  }
}

const PokemonSummary = ({
  pokemon: initialPokemon,
  allPokemon,
  onClose,
  onSelectPokemon,
}: PokemonSummaryProps) => {
  const [activeTab, setActiveTab] = useState("OVERVIEW");
  const { getPokemonDetails } = usePokedexContext();
  const [fullPokemon, setFullPokemon] = useState<Pokemon | null>(
    initialPokemon
  );
  const [isFetchingFull, setIsFetchingFull] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    syncModalState(dialogRef.current, Boolean(initialPokemon));
  }, [initialPokemon]);

  useEffect(() => {
    const fetchFullData = async () => {
      if (!initialPokemon?.id) {
        return;
      }

      if (shouldUseInitialPokemon(initialPokemon)) {
        setFullPokemon(initialPokemon);
        return;
      }

      setIsFetchingFull(true);
      const details = await getPokemonDetails(initialPokemon.id);
      if (details) {
        setFullPokemon(details);
      }
      setIsFetchingFull(false);
    };

    fetchFullData();
  }, [initialPokemon, getPokemonDetails]);

  const { sprite } = usePokemonUI(initialPokemon);

  if (!initialPokemon) {
    return null;
  }

  const pokemon = fullPokemon || initialPokemon;
  const background = getPokemonBackgroundStyle(pokemon.types || []);
  const variants = getPokemonVariants(pokemon.name, allPokemon).filter(
    (v) => v !== pokemon.name
  );
  const defenses = pokemon.types ? calculateDefenses(pokemon.types) : {};

  const tabs = ["OVERVIEW", "LOCATIONS", "STATS", "EVOLUTIONS", "MOVES"];

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onCancel={onClose}
      className="fixed inset-0 z-2000 m-0 flex h-full max-h-none w-full max-w-none items-center justify-center border-none bg-transparent p-2 md:p-6"
    >
      <button
        type="button"
        className="fixed inset-0 h-full w-full animate-[fade-in_0.3s_ease-out_forwards] border-none bg-black/75 backdrop-blur-sm"
        onClick={onClose}
        aria-label="Close backdrop"
      />
      <div className="relative flex h-full max-h-[95vh] w-full max-w-4xl animate-[scale-in_0.4s_ease-out_forwards] flex-col overflow-hidden rounded-xl border border-white/10 bg-[#1a1b20] text-white shadow-2xl md:h-[85vh]">
        {/* Header - Fixed Width */}
        <div
          className="z-10 flex shrink-0 items-center justify-between p-4 shadow-md"
          style={{ background }}
        >
          <h2 className="flex items-center gap-2 text-xl font-bold drop-shadow-md">
            <span className="rounded-md bg-black/30 px-2 py-1 font-mono text-sm text-white">
              {formatPokedexId(pokemon.dexId || pokemon.id)}
            </span>
            {pokemon.name}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-black/10 text-xl leading-none font-bold text-slate-900 transition-colors hover:bg-black/20"
            aria-label="Close summary"
          >
            <span className="mb-1">×</span>
          </button>
        </div>

        {/* Content Area - Responsive Layout with Internal Scroll */}
        <div className="scrollbar-hide flex flex-1 flex-col overflow-y-auto md:flex-row md:overflow-hidden">
          {/* Left Side: Sprite, Types, Quick Metadata */}
          <div className="relative flex w-full shrink-0 flex-col items-center justify-center border-b border-white/5 bg-[#0f1014] p-6 md:w-[300px] md:border-r md:border-b-0">
            <div className="flex w-full flex-col items-center gap-4 py-4 md:gap-6">
              <img
                className="h-32 w-32 animate-[float_6s_infinite] object-contain drop-shadow-xl md:h-48 md:w-48"
                src={sprite || ""}
                alt={pokemon.name}
              />

              <div className="flex w-full flex-col items-center gap-4 text-center md:gap-5">
                <div className="flex gap-2">
                  {pokemon.types?.map((t) => (
                    <TypeBadge key={t} type={t} />
                  ))}
                </div>

                {!pokemon.obtainable && (
                  <span className="rounded-full border border-amber-500/40 bg-amber-500/10 px-3 py-1 text-[10px] font-bold tracking-wider text-amber-300 uppercase">
                    Unobtainable in PokéMMO
                  </span>
                )}

                <div className="grid w-full grid-cols-2 gap-2 px-2">
                  <div className="rounded-lg border border-white/5 bg-white/5 p-2.5">
                    <span className="block text-[10px] font-bold tracking-widest text-slate-500 uppercase">
                      Height
                    </span>
                    <span className="text-sm font-semibold text-slate-200">
                      {formatHeight(pokemon.height)}
                    </span>
                  </div>
                  <div className="rounded-lg border border-white/5 bg-white/5 p-2.5">
                    <span className="block text-[10px] font-bold tracking-widest text-slate-500 uppercase">
                      Weight
                    </span>
                    <span className="text-sm font-semibold text-slate-200">
                      {formatWeight(pokemon.weight)}
                    </span>
                  </div>
                </div>

                {pokemon.tiers && pokemon.tiers.length > 0 && (
                  <div className="flex flex-col items-center gap-1">
                    <span className="text-[10px] font-bold tracking-widest text-slate-500 uppercase">
                      PvP Tier
                    </span>
                    <div className="flex flex-wrap justify-center gap-1.5">
                      {pokemon.tiers.map((tier) => (
                        <span
                          key={tier}
                          className="rounded-md border border-white/10 bg-white/5 px-2.5 py-0.5 text-xs font-semibold text-slate-300"
                        >
                          {tier}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Side: Menu and Content */}
          <div className="flex min-w-0 flex-1 flex-col bg-[#1a1b20]">
            {/* Menu (Tabs) */}
            <div className="scrollbar-hide sticky top-0 z-20 shrink-0 overflow-x-auto border-b border-white/5 bg-[#1a1b20]">
              <Tabs
                tabs={tabs}
                activeTab={activeTab}
                onTabChange={setActiveTab}
              />
            </div>

            {/* Content Container */}
            <div className="scrollbar-thin scrollbar-thumb-slate-700 flex-1 p-4 md:overflow-y-auto md:p-6">
              {isFetchingFull && activeTab !== "OVERVIEW" ? (
                <div className="flex h-40 items-center justify-center text-slate-400">
                  <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-700 border-t-blue-500" />
                  <p className="ml-3 text-sm">Fetching details...</p>
                </div>
              ) : (
                <div className="animate-[fade-in_0.2s_ease-out]">
                  {renderTabPanel({
                    activeTab,
                    pokemon,
                    allPokemon,
                    defenses,
                    variants,
                    onSelectPokemon,
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </dialog>
  );
};

export default PokemonSummary;
