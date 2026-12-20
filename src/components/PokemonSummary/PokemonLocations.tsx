import { Moon, Sun, Sunrise } from "lucide-react";
import { useMemo, useState } from "react";

import type { Location } from "@/types/pokemon";

interface PokemonLocationsProps {
  locations: Location[];
}

type SeasonFilter = "ALL" | "Spring" | "Summer" | "Autumn" | "Winter";

const SEASON_FILTERS: { id: SeasonFilter; label: string }[] = [
  { id: "ALL", label: "All Seasons" },
  { id: "Spring", label: "Spring" },
  { id: "Summer", label: "Summer" },
  { id: "Autumn", label: "Autumn" },
  { id: "Winter", label: "Winter" },
];

function formatLevels(minLevel: number, maxLevel: number): string {
  if (minLevel === maxLevel) {
    return `${minLevel}`;
  }
  return `${minLevel}-${maxLevel}`;
}

function getSeasonBadgeClasses(season: string): string {
  switch (season) {
    case "Spring":
      return "border-emerald-500/30 bg-emerald-500/10 text-emerald-300";
    case "Summer":
      return "border-amber-500/30 bg-amber-500/10 text-amber-300";
    case "Autumn":
      return "border-orange-500/30 bg-orange-500/10 text-orange-300";
    case "Winter":
      return "border-sky-500/30 bg-sky-500/10 text-sky-300";
    default:
      return "border-white/10 bg-white/5 text-slate-300";
  }
}

function matchesSeason(locSeason: string, filter: SeasonFilter): boolean {
  if (filter === "ALL") {
    return true;
  }
  if (!locSeason || locSeason === "Any") {
    return true;
  }
  return locSeason.toLowerCase().includes(filter.toLowerCase());
}

const RarityCell = ({ loc }: { loc: Location }) => {
  const sameAllDay =
    loc.rarityMorning === loc.rarityDay && loc.rarityDay === loc.rarityNight;

  if (sameAllDay) {
    return (
      <span className="text-xs font-bold text-amber-400">
        {loc.rarityDay || "-"}
      </span>
    );
  }

  return (
    <div className="flex flex-col items-center gap-0.5 text-[10px] font-bold">
      <div className="flex items-center gap-2">
        <span
          className="inline-flex items-center gap-0.5 text-amber-300"
          title="Morning"
        >
          <Sunrise size={11} aria-hidden="true" />
          <span>{loc.rarityMorning || "-"}</span>
        </span>
        <span
          className="inline-flex items-center gap-0.5 text-yellow-400"
          title="Day"
        >
          <Sun size={11} aria-hidden="true" />
          <span>{loc.rarityDay || "-"}</span>
        </span>
        <span
          className="inline-flex items-center gap-0.5 text-indigo-300"
          title="Night"
        >
          <Moon size={11} aria-hidden="true" />
          <span>{loc.rarityNight || "-"}</span>
        </span>
      </div>
    </div>
  );
};

const PokemonLocations = ({ locations }: PokemonLocationsProps) => {
  const [regionFilter, setRegionFilter] = useState("ALL");
  const [seasonFilter, setSeasonFilter] = useState<SeasonFilter>("ALL");
  const [methodFilter, setMethodFilter] = useState("ALL");
  const [searchTerm, setSearchTerm] = useState("");

  const regions = useMemo(() => {
    const set = new Set<string>();
    for (const l of locations || []) {
      if (l.region) {
        set.add(l.region);
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [locations]);

  const methods = useMemo(() => {
    const set = new Set<string>();
    for (const l of locations || []) {
      if (l.type) {
        set.add(l.type);
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [locations]);

  const filteredLocations = useMemo(() => {
    if (!locations) {
      return [];
    }
    const term = searchTerm.trim().toLowerCase();
    return locations.filter((loc) => {
      if (regionFilter !== "ALL" && loc.region !== regionFilter) {
        return false;
      }
      if (!matchesSeason(loc.season, seasonFilter)) {
        return false;
      }
      if (methodFilter !== "ALL" && loc.type !== methodFilter) {
        return false;
      }
      if (
        term &&
        !loc.location.toLowerCase().includes(term) &&
        !loc.type.toLowerCase().includes(term) &&
        !loc.region.toLowerCase().includes(term)
      ) {
        return false;
      }
      return true;
    });
  }, [locations, regionFilter, seasonFilter, methodFilter, searchTerm]);

  const gridTemplate = "grid-cols-[80px_65px_1fr_82px_52px_125px]";

  return (
    <div className="flex flex-col gap-2.5 text-white">
      <div className="mb-1 flex flex-col justify-between gap-2 border-b border-white/5 pb-2 sm:flex-row sm:items-center">
        <h4 className="m-0 border-none p-0 text-[10px] font-bold tracking-widest text-slate-500 uppercase">
          Wild Locations ({filteredLocations.length})
        </h4>
        <input
          type="text"
          className="w-full rounded-md border border-white/10 bg-[#0f1014] px-3 py-1.5 text-xs text-white transition-all outline-none placeholder:text-slate-600 placeholder:italic focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 sm:w-44"
          placeholder="Search location..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {/* Filters */}
      {locations && locations.length > 0 && (
        <div className="flex flex-col gap-2">
          {/* Region Filter */}
          {regions.length > 1 && (
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setRegionFilter("ALL")}
                className={`rounded-md px-2.5 py-1 text-[10px] font-bold tracking-wider uppercase transition-colors ${
                  regionFilter === "ALL"
                    ? "bg-blue-600 text-white"
                    : "border border-white/10 bg-[#0f1014] text-slate-400 hover:text-white"
                }`}
              >
                All Regions
              </button>
              {regions.map((region) => (
                <button
                  key={region}
                  type="button"
                  onClick={() => setRegionFilter(region)}
                  className={`rounded-md px-2.5 py-1 text-[10px] font-bold tracking-wider uppercase transition-colors ${
                    regionFilter === region
                      ? "bg-blue-600 text-white"
                      : "border border-white/10 bg-[#0f1014] text-slate-400 hover:text-white"
                  }`}
                >
                  {region}
                </button>
              ))}
            </div>
          )}

          {/* Season Filter */}
          <div className="flex flex-wrap gap-1.5">
            {SEASON_FILTERS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSeasonFilter(opt.id)}
                className={`rounded-md px-2.5 py-1 text-[10px] font-bold tracking-wider uppercase transition-colors ${
                  seasonFilter === opt.id
                    ? "bg-blue-600 text-white"
                    : "border border-white/10 bg-[#0f1014] text-slate-400 hover:text-white"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Method Filter */}
          {methods.length > 1 && (
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setMethodFilter("ALL")}
                className={`rounded-md px-2.5 py-1 text-[10px] font-bold tracking-wider uppercase transition-colors ${
                  methodFilter === "ALL"
                    ? "bg-blue-600 text-white"
                    : "border border-white/10 bg-[#0f1014] text-slate-400 hover:text-white"
                }`}
              >
                All Methods
              </button>
              {methods.map((method) => (
                <button
                  key={method}
                  type="button"
                  onClick={() => setMethodFilter(method)}
                  className={`rounded-md px-2.5 py-1 text-[10px] font-bold tracking-wider uppercase transition-colors ${
                    methodFilter === method
                      ? "bg-blue-600 text-white"
                      : "border border-white/10 bg-[#0f1014] text-slate-400 hover:text-white"
                  }`}
                >
                  {method}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {filteredLocations.length > 0 ? (
        <div className="flex flex-col overflow-hidden rounded-lg border border-white/10 bg-[#0f1014]">
          <div className="scrollbar-thin scrollbar-thumb-slate-800 max-h-[460px] overflow-x-auto overflow-y-auto">
            <div className="min-w-[560px]">
              {/* Header */}
              <div
                className={`sticky top-0 z-10 grid ${gridTemplate} border-b border-white/5 bg-[#16181d] p-2.5 text-[10px] font-bold tracking-wider text-slate-400 uppercase`}
              >
                <div className="text-center">Method</div>
                <div className="text-center">Region</div>
                <div className="text-center">Location</div>
                <div className="text-center">Season</div>
                <div className="text-center">Levels</div>
                <div className="text-center">Rarity</div>
              </div>

              {/* Rows */}
              {filteredLocations.map((loc) => {
                const seasonList = (loc.season || "Any")
                  .split(",")
                  .map((s) => s.trim())
                  .filter(Boolean);

                return (
                  <div
                    key={`${loc.region}-${loc.location}-${loc.type}-${loc.season}-${loc.rarityMorning ?? ""}`}
                    className={`grid ${gridTemplate} items-center border-b border-white/5 p-2 transition-colors last:border-b-0 hover:bg-white/10`}
                  >
                    <div className="flex flex-col items-center gap-0.5">
                      <span className="max-w-[76px] truncate rounded bg-white/10 px-1.5 py-0.5 text-center text-[10px]">
                        {loc.type || "-"}
                      </span>
                      {Boolean(loc.isHorde3x || loc.isHorde5x) && (
                        <span className="rounded bg-purple-500/20 px-1 text-[9px] font-bold text-purple-300">
                          {loc.isHorde5x ? "5x Horde" : "3x Horde"}
                        </span>
                      )}
                    </div>
                    <div className="text-center text-xs font-semibold">
                      {loc.region}
                    </div>
                    <div className="min-w-0 px-2 text-center">
                      <span className="block truncate text-sm font-medium">
                        {loc.location}
                      </span>
                    </div>
                    <div className="flex flex-wrap justify-center gap-1">
                      {seasonList.map((s) => (
                        <span
                          key={s}
                          className={`rounded border px-1.5 py-0.5 text-[9px] font-bold ${getSeasonBadgeClasses(s)}`}
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                    <div className="text-center font-mono text-xs font-semibold">
                      {formatLevels(loc.minLevel, loc.maxLevel)}
                    </div>
                    <div className="flex justify-center">
                      <RarityCell loc={loc} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <p className="p-5 text-center text-slate-400 italic">
          No wild locations found.
        </p>
      )}
    </div>
  );
};

export default PokemonLocations;
