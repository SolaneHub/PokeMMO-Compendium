import { Search } from "lucide-react";

import type { Pokemon } from "@/types/pokemon";

interface PokemonListSidebarProps {
  pokemonList: Pokemon[];
  selectedPokemonId: number | null;
  searchTerm: string;
  loading: boolean;
  onSearchChange: (value: string) => void;
  onSelectPokemon: (id: number) => void;
}

const PokemonListSidebar = ({
  pokemonList,
  selectedPokemonId,
  searchTerm,
  loading,
  onSearchChange,
  onSelectPokemon,
}: PokemonListSidebarProps) => {
  return (
    <div className="rounded-xl border border-white/10 bg-[#1a1b20] p-4 lg:col-span-3">
      <search className="relative mb-3 block">
        <Search
          size={16}
          aria-hidden="true"
          className="absolute top-2.5 left-3 text-slate-400"
        />
        <input
          type="text"
          placeholder="Search..."
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
          className="w-full rounded-lg bg-slate-800 py-2 pr-3 pl-9 text-sm text-white focus:ring-1 focus:ring-blue-500 focus:outline-none"
        />
      </search>

      {loading ? (
        <div className="py-8 text-center text-sm text-slate-400">
          Loading...
        </div>
      ) : (
        <div className="max-h-[70vh] space-y-1 overflow-y-auto">
          {pokemonList.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onSelectPokemon(p.id)}
              className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                selectedPokemonId === p.id
                  ? "bg-blue-600 text-white"
                  : "hover:bg-white/5"
              }`}
            >
              <span className="truncate font-medium">{p.name}</span>
              <span className="font-mono text-xs text-slate-400">
                #{String(p.id).padStart(3, "0")}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default PokemonListSidebar;
