import InfoCard from "@/components/ui/InfoCard";
import ItemImage from "@/components/ui/ItemImage";
import type { Pokemon } from "@/types/pokemon";
import {
  formatEvYield,
  formatGenderRatio,
  formatHeight,
  formatWeight,
} from "@/utils/pokemonFormatters";

interface PokemonOverviewProps {
  pokemon: Pokemon;
}

const PokemonOverview = ({ pokemon }: PokemonOverviewProps) => {
  const gender = formatGenderRatio(pokemon.genderRatio);

  const renderHeldItems = () => {
    if (!pokemon.heldItems || pokemon.heldItems.length === 0) {
      return "None";
    }

    return (
      <div className="mt-1 flex flex-wrap gap-2">
        {pokemon.heldItems.map((item) => (
          <div
            key={`${item.id}-${item.name}`}
            className="flex items-center rounded-md border border-white/5 bg-white/5 px-2 py-1 text-xs"
          >
            <ItemImage
              item={item.name}
              className="mr-1.5 h-4 w-4 object-contain"
            />
            <span>{item.name}</span>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-5 text-white">
      <div className="flex flex-col gap-2.5">
        <h4 className="border-b border-white/5 pb-1 text-[10px] font-bold tracking-widest text-slate-500 uppercase">
          Abilities
        </h4>
        <div className="flex gap-2.5">
          {pokemon.abilities?.main?.map((a) => (
            <div
              key={a}
              className="flex-1 rounded-md border border-white/5 bg-[#0f1014] p-2 text-center text-sm"
            >
              {a}
            </div>
          ))}
          {Boolean(pokemon.abilities?.hidden) && (
            <div className="flex-1 rounded-md border border-red-500/50 bg-red-900/10 p-2 text-center text-sm">
              {pokemon.abilities.hidden}
              <small className="mt-0.5 block text-[10px] text-slate-400">
                Hidden
              </small>
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-2.5">
        <h4 className="border-b border-white/5 pb-1 text-[10px] font-bold tracking-widest text-slate-500 uppercase">
          Breeding & Size
        </h4>
        <div className="grid grid-cols-2 gap-2">
          <InfoCard label="Height" value={formatHeight(pokemon.height)} />
          <InfoCard label="Weight" value={formatWeight(pokemon.weight)} />
          <InfoCard
            label="Egg Group"
            value={
              pokemon.eggGroups.length > 0
                ? pokemon.eggGroups.join(", ")
                : "None"
            }
          />
          <div className="flex flex-col justify-center rounded-lg border border-white/10 bg-white/5 p-2.5">
            <span className="mb-1 text-[10px] font-bold text-slate-400 uppercase">
              Gender
            </span>
            {gender.isGenderless ? (
              <span className="text-sm font-semibold text-slate-300">
                Genderless
              </span>
            ) : (
              <span className="flex gap-2 text-sm font-semibold">
                <span className="text-blue-400">{gender.male}% ♂</span>
                <span className="text-red-400">{gender.female}% ♀</span>
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-2.5">
        <h4 className="border-b border-white/5 pb-1 text-[10px] font-bold tracking-widest text-slate-500 uppercase">
          Training
        </h4>
        <div className="grid grid-cols-2 gap-2">
          <InfoCard label="Catch Rate" value={pokemon.catchRate} />
          <InfoCard label="Base Exp" value={pokemon.yields?.exp ?? 0} />
          <InfoCard label="Growth Rate" value={pokemon.expType || "-"} />
          <InfoCard
            label="EV Yield"
            value={formatEvYield(pokemon.yields)}
            valueClass="text-yellow-200"
          />
        </div>
      </div>

      <div className="flex flex-col gap-2.5">
        <h4 className="border-b border-white/5 pb-1 text-[10px] font-bold tracking-widest text-slate-500 uppercase">
          Other Details
        </h4>
        <div className="grid grid-cols-2 gap-2">
          <InfoCard label="Held Item" value={renderHeldItems()} />
          <InfoCard
            label="PvP Tier"
            value={pokemon.tiers.length > 0 ? pokemon.tiers.join(", ") : "-"}
          />
        </div>
      </div>
    </div>
  );
};

export default PokemonOverview;
