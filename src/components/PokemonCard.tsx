import { type CSSProperties, memo, useState } from "react";

import type { Pokemon } from "@/types/pokemon";

interface PokemonCardProps {
  pokemon?: Pokemon;
  pokemonName?: string;
  pokemonImageSrc?: string | null;
  nameBackground?: string;
  onClick?: () => void;
  onSelect?: (pokemon: Pokemon) => void;
  isSelected?: boolean;
  deferRender?: boolean;
}

const PokemonCard = memo(
  ({
    pokemon,
    pokemonName,
    pokemonImageSrc,
    nameBackground,
    onClick,
    onSelect,
    isSelected,
    deferRender = false,
  }: PokemonCardProps) => {
    const [failedSrc, setFailedSrc] = useState<string | null>(null);
    const hasError = Boolean(pokemonImageSrc && failedSrc === pokemonImageSrc);

    const handleClick = () => {
      if (onSelect && pokemon) {
        onSelect(pokemon);
      }
      onClick?.();
    };

    const cardStyle: CSSProperties = {
      ...(deferRender
        ? {
            contentVisibility: "auto",
            containIntrinsicSize: "auto 160px auto 162px",
          }
        : {}),
      ...(isSelected
        ? {
            borderColor: nameBackground,
            boxShadow: `0 0 15px ${nameBackground}4d`,
          }
        : {}),
    };

    return (
      <button
        type="button"
        className={`group relative w-40 cursor-pointer overflow-hidden rounded-2xl border bg-[#1a1b20] p-0 text-left transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 ${
          isSelected
            ? "z-10 scale-105"
            : "border-white/5 hover:-translate-y-1 hover:border-white/20 hover:bg-white/5 hover:shadow-xl"
        } `}
        style={cardStyle}
        onClick={handleClick}
        aria-pressed={isSelected}
      >
        {Boolean(pokemonName) && (
          <div
            className="px-2 py-1.5 text-center"
            style={{ background: nameBackground }}
          >
            <p className="m-0 truncate text-sm font-bold text-[#1a1b20]">
              {pokemonName}
            </p>
          </div>
        )}
        <div className="flex h-32 w-full items-center justify-center p-4">
          {pokemonImageSrc && !hasError ? (
            <img
              src={pokemonImageSrc}
              alt={pokemonName || "Pokemon"}
              className="h-full w-full object-contain drop-shadow-lg transition-transform duration-300 group-hover:scale-110"
              onError={() => setFailedSrc(pokemonImageSrc)}
            />
          ) : (
            <div className="text-4xl font-bold text-slate-600 opacity-30">
              ?
            </div>
          )}
        </div>
      </button>
    );
  }
);

PokemonCard.displayName = "PokemonCard";

export default PokemonCard;
