import { Users } from "lucide-react";
import { useState } from "react";

import PageLayout from "@/components/PageLayout";
import PokemonCard from "@/components/PokemonCard";
import { usePokedexContext } from "@/context/PokedexContext";
import RaidModal from "@/pages/raids/components/RaidModal";
import { useRaidsData } from "@/pages/raids/hooks/useRaidsData";
import { FEATURE_CONFIG } from "@/utils/featureConfig";
import { getPokemonBackgroundStyle } from "@/utils/pokemonColors";
import { getSpriteUrlByName } from "@/utils/pokemonImageHelper";

function RaidsPage() {
  const accentColor = FEATURE_CONFIG["raids"].color;
  const [selectedStar, setSelectedStar] = useState<number | undefined>();
  const [selectedPokemon, setSelectedPokemon] = useState<string | null>(null);
  const [isPokemonDetailsVisible, setIsPokemonDetailsVisible] = useState(false);

  const { pokemonMap, isLoading: isPokedexLoading } = usePokedexContext();
  const {
    raidsData,
    raidsMap,
    starLevels,
    isLoading: isRaidsLoading,
  } = useRaidsData();

  const isLoading = isPokedexLoading || isRaidsLoading;

  const filteredRaids = selectedStar
    ? raidsData.filter((r) => r.stars === selectedStar)
    : [];

  const closePokemonDetails = () => {
    setSelectedPokemon(null);
    setIsPokemonDetailsVisible(false);
  };

  const handleStarClick = (star: number) => {
    setSelectedStar((prev) => (prev === star ? undefined : star));
    closePokemonDetails();
  };

  const handlePokemonCardClick = (pokemonName: string) => {
    setSelectedPokemon(pokemonName);
    setIsPokemonDetailsVisible(true);
  };

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center text-slate-400">
        <p>Loading Raids data...</p>
      </div>
    );
  }

  return (
    <PageLayout title="Raids">
      {/* Header */}
      <div className="mb-8 flex flex-col items-center space-y-2 text-center text-white">
        <h1 className="flex items-center gap-3 text-3xl font-bold">
          <Users style={{ color: accentColor }} size={32} />
          Raid Strategies
        </h1>
        <p className="text-slate-400">
          Detailed strategies for defeating various raids.
        </p>
      </div>

      <div className="my-8 flex flex-wrap justify-center gap-4">
        {starLevels.map((star) => {
          const isSelected = selectedStar === star;
          return (
            <button
              type="button"
              key={star}
              onClick={() => handleStarClick(star)}
              style={{
                borderColor: isSelected ? accentColor : undefined,
                backgroundColor: isSelected ? `${accentColor}20` : undefined,
                color: isSelected ? accentColor : undefined,
                boxShadow: isSelected ? `0 0 20px ${accentColor}33` : undefined,
              }}
              className={`relative h-16 w-40 rounded-2xl border text-lg font-bold transition-all duration-300 ${
                isSelected
                  ? "scale-105"
                  : "border-white/5 bg-[#1e2025] text-slate-400 hover:-translate-y-1 hover:border-white/20 hover:bg-[#25272e] hover:text-slate-200"
              }`}
            >
              {star}★
            </button>
          );
        })}
      </div>

      {selectedStar && filteredRaids.length > 0 && (
        <div className="mb-8 flex flex-wrap justify-center gap-4">
          {filteredRaids.map((raid) => {
            const pokemon = pokemonMap.get(raid.name);
            const background = getPokemonBackgroundStyle(pokemon?.types || []);
            const sprite = getSpriteUrlByName(raid.name);

            return (
              <PokemonCard
                key={raid.name}
                pokemonName={raid.name}
                pokemonImageSrc={sprite}
                nameBackground={background}
                onClick={() => handlePokemonCardClick(raid.name)}
                isSelected={selectedPokemon === raid.name}
              />
            );
          })}
        </div>
      )}

      {isPokemonDetailsVisible && selectedPokemon && (
        <RaidModal
          raidName={selectedPokemon}
          onClose={closePokemonDetails}
          pokemonMap={pokemonMap}
          currentRaid={raidsMap.get(selectedPokemon) || null}
        />
      )}
    </PageLayout>
  );
}
export default RaidsPage;
