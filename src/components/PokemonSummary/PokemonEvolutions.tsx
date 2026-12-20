import { ChevronRight } from "lucide-react";
import { Fragment, useMemo } from "react";

import { useMoves } from "@/context/MovesContext";
import type { Pokemon } from "@/types/pokemon";
import { buildEvolutionStages } from "@/utils/pokemonFormatters";
import { getSpriteUrlByName } from "@/utils/pokemonImageHelper";

interface PokemonEvolutionsProps {
  pokemon: Pokemon;
  allPokemon: Pokemon[];
  onSelectPokemon: (pokemon: Pokemon) => void;
  variants: string[];
}

interface EvolutionItemProps {
  target: Pokemon;
  method?: string | undefined;
  isCurrent: boolean;
  onSelectPokemon: (pokemon: Pokemon) => void;
}

const EvolutionItem = ({
  target,
  method,
  isCurrent,
  onSelectPokemon,
}: EvolutionItemProps) => {
  const sprite = getSpriteUrlByName(target.name);

  return (
    <button
      type="button"
      className={`group flex min-w-[90px] cursor-pointer flex-col items-center gap-2 rounded-xl p-2 transition-all ${
        isCurrent
          ? "bg-blue-600/10 ring-1 ring-blue-500/50"
          : "hover:bg-white/5"
      }`}
      onClick={() => !isCurrent && onSelectPokemon(target)}
      disabled={isCurrent}
    >
      <div
        className={`relative flex h-20 w-20 items-center justify-center rounded-full border transition-transform group-hover:scale-110 ${
          isCurrent
            ? "border-blue-500 bg-blue-500/20 shadow-[0_0_15px_rgba(59,130,246,0.3)]"
            : "border-white/10 bg-black/40 shadow-inner"
        }`}
      >
        <img
          src={sprite || undefined}
          alt={target.name}
          className="h-14 w-14 object-contain drop-shadow-md"
        />
        {Boolean(isCurrent) && (
          <div className="absolute -top-1 -right-1 flex h-5 w-5 animate-pulse items-center justify-center rounded-full bg-blue-500 text-[10px] font-bold text-white shadow-lg">
            ★
          </div>
        )}
      </div>
      <div className="flex flex-col items-center text-center">
        <span
          className={`text-xs font-bold ${isCurrent ? "text-blue-400" : "text-slate-200"}`}
        >
          {target.name}
        </span>
        <span className="max-w-[110px] text-[10px] font-medium tracking-tighter text-slate-400">
          {method || "Base"}
        </span>
      </div>
    </button>
  );
};

const PokemonEvolutions = ({
  pokemon,
  allPokemon,
  onSelectPokemon,
  variants,
}: PokemonEvolutionsProps) => {
  const { movesById } = useMoves();

  const stages = useMemo(
    () => buildEvolutionStages(pokemon, allPokemon, movesById),
    [pokemon, allPokemon, movesById]
  );

  return (
    <div className="flex flex-col gap-8 py-2 text-white">
      {/* Evolution Tree */}
      <div className="flex flex-col gap-2.5">
        <h4 className="border-b border-white/5 pb-1 text-[10px] font-bold tracking-widest text-slate-500 uppercase">
          Evolution Tree
        </h4>
        {stages.length > 0 ? (
          <div className="scrollbar-hide flex items-center justify-around gap-2 overflow-x-auto rounded-2xl border border-white/5 bg-black/20 p-4">
            {stages.map((stage, stageIndex) => (
              <Fragment key={stage.map((n) => n.pokemon.id).join("-")}>
                <div className="flex flex-col items-center gap-2">
                  {stage.map((node) => (
                    <EvolutionItem
                      key={node.pokemon.id}
                      target={node.pokemon}
                      method={node.method}
                      isCurrent={
                        node.pokemon.id === pokemon.id ||
                        node.pokemon.id === pokemon.dexId
                      }
                      onSelectPokemon={onSelectPokemon}
                    />
                  ))}
                </div>
                {stageIndex < stages.length - 1 && (
                  <div className="flex shrink-0 items-center justify-center text-slate-700">
                    <ChevronRight size={18} strokeWidth={3} />
                  </div>
                )}
              </Fragment>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-white/10 p-6 text-center text-sm text-slate-500 italic">
            No evolution data found for this Pokémon.
          </div>
        )}
      </div>

      {/* Alternative Forms */}
      {variants.length > 0 && (
        <div className="flex flex-col gap-2.5">
          <h4 className="border-b border-white/5 pb-1 text-[10px] font-bold tracking-widest text-slate-500 uppercase">
            Alternative Forms
          </h4>
          <div className="scrollbar-hide flex items-center gap-3 overflow-x-auto p-1">
            {variants.map((variantName) => {
              const variantObj = allPokemon.find((p) => p.name === variantName);
              if (!variantObj) {
                return null;
              }
              const sprite = getSpriteUrlByName(variantName);
              return (
                <button
                  type="button"
                  key={variantName}
                  className="group flex cursor-pointer flex-col items-center gap-2"
                  onClick={() => onSelectPokemon(variantObj)}
                >
                  <div className="overflow-hidden rounded-xl border border-white/10 bg-white/5 p-2 transition-all hover:border-purple-500 hover:bg-purple-500/10 hover:shadow-[0_0_15px_rgba(168,85,247,0.2)]">
                    <img
                      src={sprite || undefined}
                      alt={variantName}
                      className="h-12 w-12 object-contain transition-transform group-hover:scale-110"
                    />
                  </div>
                  <span className="max-w-[70px] truncate text-[10px] font-semibold text-slate-400 group-hover:text-slate-200">
                    {variantName}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default PokemonEvolutions;
