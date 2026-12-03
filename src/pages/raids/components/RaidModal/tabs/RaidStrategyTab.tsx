import type { Raid } from "@/pages/raids/hooks/useRaidsData";
import type { RaidStrategy } from "@/types/raids";

interface RaidStrategyTabProps {
  currentRaid: Raid;
  selectedStrategyIndex: number;
  setSelectedStrategyIndex: (index: number) => void;
  setSelectedRole: (role: string | null) => void;
  setSelectedTurnIndex: (index: number | ((prev: number) => number)) => void;
  setSelectedBuildGroup: (group: string | null) => void;
  rolesSource: Record<string, string[]> | null;
  roleOptions: string[];
  effectiveSelectedRole: string;
  handleRoleChange: (roleKey: string) => void;
  movesForSelectedRole: string[];
  selectedTurnIndex: number;
}

const RaidStrategyTab = ({
  currentRaid,
  selectedStrategyIndex,
  setSelectedStrategyIndex,
  setSelectedRole,
  setSelectedTurnIndex,
  setSelectedBuildGroup,
  rolesSource,
  roleOptions,
  effectiveSelectedRole,
  handleRoleChange,
  movesForSelectedRole,
  selectedTurnIndex,
}: RaidStrategyTabProps) => {
  return (
    <div className="flex flex-col gap-5 text-white">
      {currentRaid.teamStrategies && currentRaid.teamStrategies.length > 1 && (
        <section className="rounded-lg bg-white/5 p-3">
          <h3 className="mb-2 text-[10px] font-bold tracking-widest text-slate-400 uppercase">
            Select Strategy
          </h3>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(80px,1fr))] gap-2">
            {currentRaid.teamStrategies.map(
              (strategy: RaidStrategy, idx: number) => (
                <button
                  type="button"
                  key={strategy.id || idx}
                  className={`cursor-pointer rounded-md border border-white/5 bg-[#0f1014] p-2 text-sm font-semibold transition-all hover:bg-white/10 ${
                    selectedStrategyIndex === idx
                      ? "border-blue-500/50 bg-blue-600/20 text-blue-400 shadow-[0_0_0_1px_rgba(59,130,246,0.1)]"
                      : ""
                  } `}
                  onClick={() => {
                    setSelectedStrategyIndex(idx);
                    setSelectedRole(null);
                    setSelectedTurnIndex(0);
                    setSelectedBuildGroup(null);
                  }}
                >
                  {strategy.label || `Version ${idx + 1}`}
                </button>
              )
            )}
          </div>
        </section>
      )}

      <section className="rounded-lg bg-white/5 p-3">
        {rolesSource && roleOptions.length > 0 ? (
          <div className="flex flex-col">
            <h3 className="mb-3 text-[10px] font-bold tracking-widest text-slate-400 uppercase">
              Player Roles
            </h3>
            <div className="mb-3 flex flex-wrap gap-2">
              {roleOptions.map((roleKey) => (
                <button
                  type="button"
                  key={roleKey}
                  className={`min-w-20 flex-1 cursor-pointer rounded-md border border-white/5 bg-[#0f1014] px-1.5 py-2.5 text-sm font-semibold transition-all hover:bg-white/10 ${
                    effectiveSelectedRole === roleKey
                      ? "border-blue-500/50 bg-blue-600/20 text-blue-400 shadow-[0_0_0_1px_rgba(59,130,246,0.1)]"
                      : ""
                  } `}
                  onClick={() => handleRoleChange(roleKey)}
                >
                  {roleKey.replace(/player(\d+)/i, "Player $1")}
                </button>
              ))}
            </div>

            {movesForSelectedRole.length > 0 && (
              <>
                <div className="flex items-center justify-between rounded-t-lg border border-b-0 border-white/5 bg-white/5 p-2">
                  <button
                    type="button"
                    className="flex h-8 w-8 items-center justify-center rounded-md border border-white/10 bg-[#0f1014] transition-all hover:border-blue-500 hover:bg-blue-600 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-white/10 disabled:hover:bg-[#0f1014]"
                    disabled={selectedTurnIndex === 0}
                    aria-label="Previous turn"
                    onClick={() =>
                      setSelectedTurnIndex((prev) =>
                        Math.max(
                          0,
                          (typeof prev === "number"
                            ? prev
                            : selectedTurnIndex) - 1
                        )
                      )
                    }
                  >
                    ❮
                  </button>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-[10px] font-bold text-slate-500 uppercase">
                      Turn
                    </span>
                    <span className="font-mono text-lg font-bold">
                      {selectedTurnIndex + 1}
                    </span>
                    <span className="text-sm font-medium text-slate-500">
                      / {movesForSelectedRole.length}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="flex h-8 w-8 items-center justify-center rounded-md border border-white/10 bg-[#0f1014] transition-all hover:border-blue-500 hover:bg-blue-600 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-white/10 disabled:hover:bg-[#0f1014]"
                    disabled={
                      selectedTurnIndex >= movesForSelectedRole.length - 1
                    }
                    aria-label="Next turn"
                    onClick={() =>
                      setSelectedTurnIndex((prev) =>
                        Math.min(
                          movesForSelectedRole.length - 1,
                          (typeof prev === "number"
                            ? prev
                            : selectedTurnIndex) + 1
                        )
                      )
                    }
                  >
                    ❯
                  </button>
                </div>
                <ul className="mt-0 flex list-none flex-col gap-1 rounded-b-lg border border-white/5 bg-[#0f1014] p-2.5">
                  {(() => {
                    const moveCounts = new Map<string, number>();
                    return movesForSelectedRole.map((item, idx) => {
                      const count = (moveCounts.get(item) ?? 0) + 1;
                      moveCounts.set(item, count);
                      return (
                        <li key={`${item}-${count}`}>
                          <button
                            type="button"
                            className={`relative flex w-full cursor-pointer items-center rounded-md px-3 py-2 text-left text-sm transition-colors ${
                              idx === selectedTurnIndex
                                ? "border border-blue-500/30 bg-blue-600/10"
                                : "hover:bg-white/5"
                            } `}
                            onClick={() => setSelectedTurnIndex(idx)}
                          >
                            <span
                              className={`mr-3 min-w-6.25 font-mono text-[10px] ${
                                idx === selectedTurnIndex
                                  ? "font-bold text-blue-400"
                                  : "text-slate-500"
                              }`}
                            >
                              T{idx + 1}:
                            </span>
                            <span className="flex-1">{item}</span>
                          </button>
                        </li>
                      );
                    });
                  })()}
                </ul>
              </>
            )}
          </div>
        ) : (
          <p className="p-4 text-center text-slate-500 italic">
            No strategy data available.
          </p>
        )}
      </section>
    </div>
  );
};

export default RaidStrategyTab;
