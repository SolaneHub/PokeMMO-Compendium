import { ChevronDown } from "lucide-react";
import { useState } from "react";

import Dropdown from "@/components/ui/Dropdown";

interface IVsDropdownProps {
  readonly ivStats: string[];
  readonly selectedIvCount: number;
  readonly selectedIvStats: string[];
  readonly setSelectedIvStats: (stats: string[]) => void;
}

function IVsDropdown({
  ivStats,
  selectedIvCount,
  selectedIvStats,
  setSelectedIvStats,
}: IVsDropdownProps) {
  const [openDropdownIndex, setOpenDropdownIndex] = useState<number | null>(
    null
  );

  const handleSelect = (index: number, newStat: string) => {
    const newSelectedIvStats = [...selectedIvStats];
    const conflictIndex = newSelectedIvStats.indexOf(newStat);
    if (conflictIndex === -1) {
      newSelectedIvStats[index] = newStat;
    } else {
      const oldStat = selectedIvStats[index];
      newSelectedIvStats[index] = newStat;
      if (oldStat !== undefined) {
        newSelectedIvStats[conflictIndex] = oldStat;
      }
    }
    setSelectedIvStats(newSelectedIvStats);
    setOpenDropdownIndex(null);
  };

  return (
    <div className="space-y-3">
      <span className="ml-1 block text-sm font-medium text-white">
        Stat Configuration
      </span>
      <div className="grid grid-cols-2 gap-3">
        {Array.from({ length: selectedIvCount }, (_, index) => {
          const slotKey = `iv-slot-${selectedIvCount}-${index + 1}`;
          return (
            <Dropdown
              key={slotKey}
              isOpen={openDropdownIndex === index}
              onOpenChange={(open) => setOpenDropdownIndex(open ? index : null)}
              className="z-20"
              contentClassName="w-full"
              trigger={
                <div
                  className={`flex w-full items-center justify-between rounded-lg border px-3 py-2.5 text-sm font-semibold text-white transition-all ${
                    openDropdownIndex === index
                      ? "border-blue-500 bg-[#25272e] shadow-lg ring-1 ring-blue-500/20"
                      : "border-white/5 bg-[#25272e] hover:border-white/20"
                  } `}
                >
                  <span className="truncate">
                    {selectedIvStats[index] || "Select"}
                  </span>
                  <ChevronDown
                    size={14}
                    className={`transition-transform duration-200 ${openDropdownIndex === index ? "rotate-180 text-blue-400" : "text-slate-500"}`}
                  />
                </div>
              }
            >
              <div className="overflow-hidden rounded-lg border border-white/10 bg-[#1a1b20] py-1 text-white shadow-2xl">
                {ivStats.map((stat) => {
                  const isSelected = selectedIvStats[index] === stat;
                  const isUsed = selectedIvStats.includes(stat) && !isSelected;
                  return (
                    <button
                      type="button"
                      key={stat}
                      onClick={() => handleSelect(index, stat)}
                      className={`flex w-full items-center justify-between px-3 py-2 text-left text-sm ${
                        isSelected
                          ? "bg-blue-600/10 text-blue-400"
                          : "hover:bg-white/5"
                      } ${isUsed ? "opacity-50" : "cursor-pointer"} `}
                    >
                      {stat}
                      {isSelected && (
                        <div className="h-1.5 w-1.5 rounded-full bg-blue-400" />
                      )}
                      {isUsed && !isSelected && (
                        <div className="rounded border border-white/10 px-1.5 py-0.5 text-[10px] font-bold text-slate-500 uppercase">
                          Swap
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </Dropdown>
          );
        })}
      </div>
    </div>
  );
}

export default IVsDropdown;
