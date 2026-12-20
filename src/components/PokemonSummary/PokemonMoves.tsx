import { useMemo, useState } from "react";

import { useMoves } from "@/context/MovesContext";
import type { MoveLearnMethod, PokemonMove } from "@/types/pokemon";
import { type PokemonType, typeBackgrounds } from "@/utils/pokemonColors";

interface PokemonMovesProps {
  moves: PokemonMove[];
}

type LearnFilter = "ALL" | "level" | "TM" | "EGG" | "TUTOR" | "OTHER";

const FILTER_OPTIONS: { id: LearnFilter; label: string }[] = [
  { id: "ALL", label: "All" },
  { id: "level", label: "Level Up" },
  { id: "TM", label: "TM" },
  { id: "EGG", label: "Egg" },
  { id: "TUTOR", label: "Tutor" },
  { id: "OTHER", label: "Other" },
];

const OTHER_METHODS = new Set<MoveLearnMethod>([
  "EVOLVE",
  "PREVO",
  "SPECIAL",
  "EGG & ITEM",
]);

const getCategoryStyles = (cat: string) => {
  if (cat === "Physical") {
    return "bg-orange-500 text-white";
  }
  if (cat === "Special") {
    return "bg-sky-500 text-white";
  }
  return "bg-slate-600 text-slate-200";
};

const formatLearnBadge = (move: PokemonMove): string => {
  if (move.learnMethod === "level") {
    return move.level === null || move.level === undefined
      ? "Lv.1"
      : `Lv.${move.level}`;
  }
  return move.learnMethod;
};

const PokemonMoves = ({ moves }: PokemonMovesProps) => {
  const { movesById, movesByName } = useMoves();
  const [moveSearch, setMoveSearch] = useState("");
  const [methodFilter, setMethodFilter] = useState<LearnFilter>("ALL");

  const filteredMoves = useMemo(() => {
    if (!moves) {
      return [];
    }

    const byMethod = moves.filter((m) => {
      if (methodFilter === "ALL") {
        return true;
      }
      if (methodFilter === "OTHER") {
        return OTHER_METHODS.has(m.learnMethod);
      }
      return m.learnMethod === methodFilter;
    });

    const searched = moveSearch
      ? byMethod.filter((m) =>
          m.name.toLowerCase().includes(moveSearch.toLowerCase())
        )
      : byMethod;

    return [...searched].sort((a, b) => {
      if (a.learnMethod === "level" && b.learnMethod === "level") {
        return (a.level ?? 0) - (b.level ?? 0) || a.name.localeCompare(b.name);
      }
      if (a.learnMethod === "level") {
        return -1;
      }
      if (b.learnMethod === "level") {
        return 1;
      }
      return (
        a.learnMethod.localeCompare(b.learnMethod) ||
        a.name.localeCompare(b.name)
      );
    });
  }, [moves, moveSearch, methodFilter]);

  const formatPositiveMetric = (
    value: number | undefined,
    fallback: string
  ): string | number => (value !== undefined && value > 0 ? value : fallback);

  const gridTemplate = "grid-cols-[75px_1fr_80px_60px_65px_45px_50px]";
  const minTableWidth = "min-w-[460px]";

  return (
    <div className="flex flex-col gap-2.5 text-white">
      <div className="mb-1 flex flex-col justify-between gap-2 border-b border-white/5 pb-2 sm:flex-row sm:items-center">
        <h4 className="m-0 border-none p-0 text-[10px] font-bold tracking-widest text-slate-500 uppercase">
          Moves ({filteredMoves.length})
        </h4>
        <input
          type="text"
          className="w-full rounded-md border border-white/10 bg-[#0f1014] px-3 py-1.5 text-xs text-white transition-all outline-none placeholder:text-slate-600 placeholder:italic focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 sm:w-44"
          placeholder="Search move..."
          value={moveSearch}
          onChange={(e) => setMoveSearch(e.target.value)}
        />
      </div>

      {/* Learn Method Filters */}
      <div className="flex flex-wrap gap-1.5">
        {FILTER_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => setMethodFilter(opt.id)}
            className={`rounded-md px-2.5 py-1 text-[10px] font-bold tracking-wider uppercase transition-colors ${
              methodFilter === opt.id
                ? "bg-blue-600 text-white"
                : "border border-white/10 bg-[#0f1014] text-slate-400 hover:text-white"
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Horizontal Scroll Container for Mobile */}
      <div className="flex flex-col overflow-hidden rounded-lg border border-white/10 bg-[#0f1014]">
        <div className="scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent max-h-[460px] overflow-x-auto overflow-y-auto">
          <div className={minTableWidth}>
            {/* Header */}
            <div
              className={`sticky top-0 z-20 grid ${gridTemplate} items-center justify-items-center border-b border-white/10 bg-[#16181d] px-3 py-2 text-[9px] font-black tracking-wider text-slate-400 uppercase`}
            >
              <div>LEARN</div>
              <div>MOVE</div>
              <div>TYPE</div>
              <div>CAT</div>
              <div>PWR</div>
              <div>PP</div>
              <div>ACC</div>
            </div>

            {/* Rows */}
            <div className="flex flex-col">
              {filteredMoves.length > 0 ? (
                filteredMoves.map((move) => {
                  const master =
                    movesById.get(move.id) ??
                    movesByName.get(move.name.toLowerCase());
                  const moveType = (master?.type || "") as PokemonType;
                  const typeBg =
                    typeBackgrounds[moveType] || typeBackgrounds[""];
                  const moveCat = master?.category || "";
                  const movePwr = formatPositiveMetric(master?.power, "---");
                  const moveAcc = formatPositiveMetric(master?.accuracy, "---");
                  const movePp = formatPositiveMetric(master?.pp, "-");

                  return (
                    <div
                      key={`${move.id}-${move.learnMethod}-${move.level ?? ""}`}
                      className={`grid ${gridTemplate} items-center justify-items-center border-b border-white/5 px-3 py-2 transition-colors last:border-b-0 hover:bg-white/5`}
                    >
                      {/* LEARN */}
                      <div className="font-mono text-[10px] font-bold text-slate-400 uppercase">
                        {formatLearnBadge(move)}
                      </div>

                      {/* MOVE */}
                      <div className="w-full min-w-0 px-2 text-center">
                        <span className="block truncate text-sm font-bold text-slate-100">
                          {move.name}
                        </span>
                      </div>

                      {/* TYPE */}
                      <div>
                        <span
                          className="inline-block w-16 rounded-sm py-0.5 text-center text-[8px] font-black text-white uppercase shadow-sm"
                          style={{ background: typeBg }}
                        >
                          {moveType || "-"}
                        </span>
                      </div>

                      {/* CAT */}
                      <div>
                        <span
                          className={`inline-block w-10 rounded-sm py-0.5 text-center text-[8px] font-black uppercase ${getCategoryStyles(moveCat)}`}
                        >
                          {moveCat.slice(0, 4) || "-"}
                        </span>
                      </div>

                      {/* PWR */}
                      <div className="text-center font-mono text-xs whitespace-nowrap text-slate-300">
                        {movePwr}
                      </div>

                      {/* PP */}
                      <div className="text-center font-mono text-xs text-slate-300">
                        {movePp}
                      </div>

                      {/* ACC */}
                      <div className="text-center font-mono text-xs text-slate-300">
                        {moveAcc}
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="p-10 text-center text-sm text-slate-500 italic">
                  No moves found.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PokemonMoves;
