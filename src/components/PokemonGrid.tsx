import { useEffect, useRef, useState } from "react";

import PokemonCard from "@/components/PokemonCard";
import type { Pokemon } from "@/types/pokemon";
import { getPokemonBackgroundStyle } from "@/utils/pokemonColors";
import { getSpriteUrlByName } from "@/utils/pokemonImageHelper";

const PAGE_SIZE = 40;
const INITIAL_EAGER_COUNT = 16;

interface PokemonGridProps {
  readonly pokemonList: Pokemon[];
  readonly selectedPokemon: Pokemon | null;
  readonly onSelectPokemon: (pokemon: Pokemon) => void;
  readonly isPending?: boolean;
}

const PokemonGrid = ({
  pokemonList = [],
  selectedPokemon,
  onSelectPokemon,
  isPending = false,
}: PokemonGridProps) => {
  const [pagination, setPagination] = useState<{
    list: Pokemon[];
    visibleCount: number;
  }>({
    list: pokemonList,
    visibleCount: PAGE_SIZE,
  });
  const loadMoreRef = useRef<HTMLDivElement>(null);

  const visibleCount =
    pagination.list === pokemonList ? pagination.visibleCount : PAGE_SIZE;

  useEffect(() => {
    if (
      typeof globalThis !== "undefined" &&
      typeof globalThis.scrollTo === "function"
    ) {
      globalThis.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [pokemonList]);

  useEffect(() => {
    if (!pokemonList || pokemonList.length === 0) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (entry?.isIntersecting) {
          setPagination((prev) => {
            const currentCount =
              prev.list === pokemonList ? prev.visibleCount : PAGE_SIZE;
            return {
              list: pokemonList,
              visibleCount: Math.min(
                currentCount + PAGE_SIZE,
                pokemonList.length
              ),
            };
          });
        }
      },
      { root: null, rootMargin: "400px", threshold: 0.1 }
    );

    const { current } = loadMoreRef;
    if (current) {
      observer.observe(current);
    }

    return () => {
      if (current) {
        observer.unobserve(current);
      }
    };
  }, [pokemonList]);

  if (pokemonList?.length === 0) {
    return (
      <p className="mt-10 text-center text-xl text-white">No Pokémon found.</p>
    );
  }

  const visiblePokemon = (pokemonList || []).slice(0, visibleCount);

  return (
    <div className="flex w-full flex-col items-center">
      <div
        className={`flex w-full flex-wrap justify-center gap-5 transition-opacity duration-200 ${
          isPending ? "opacity-50" : "opacity-100"
        }`}
      >
        {visiblePokemon.map((pokemon, index) => {
          const sprite = getSpriteUrlByName(pokemon.name);
          const background = getPokemonBackgroundStyle(pokemon.types || []);

          return (
            <PokemonCard
              key={pokemon.id ?? pokemon.name}
              pokemon={pokemon}
              pokemonName={pokemon.name}
              pokemonImageSrc={sprite}
              nameBackground={background}
              onSelect={onSelectPokemon}
              isSelected={selectedPokemon?.name === pokemon.name}
              deferRender={index >= INITIAL_EAGER_COUNT}
            />
          );
        })}
      </div>

      {visibleCount < pokemonList.length && (
        <div
          ref={loadMoreRef}
          className="mt-10 h-20 w-full text-center text-slate-500"
        >
          Loading more Pokémon...
        </div>
      )}
    </div>
  );
};

export default PokemonGrid;
