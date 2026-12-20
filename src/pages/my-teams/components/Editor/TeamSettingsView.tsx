import { useId } from "react";

import CoverageCard from "@/pages/my-teams/components/CoverageCard";
import RosterSlotCard from "@/pages/my-teams/components/RosterSlotCard";
import {
  calculateRegionCoveragePercent,
  REGIONS,
} from "@/pages/my-teams/utils/teamEditorState";
import type { Team } from "@/types/teams";
import type { EliteFourMember } from "@/utils/eliteFourMembers";

interface TeamSettingsViewProps {
  team: Team;
  availableMembers: EliteFourMember[];
  onNameChange: (name: string) => void;
  onSelectSlot: (slotIndex: number) => void;
}

const TeamSettingsView = ({
  team,
  availableMembers,
  onNameChange,
  onSelectSlot,
}: TeamSettingsViewProps) => {
  const teamNameInputId = useId();
  const slotCounts = new Map<string, number>();

  return (
    <div className="animate-fade-in custom-scrollbar flex h-full flex-col overflow-y-auto bg-linear-to-br from-[#1a1b20] to-[#25262b] p-4 text-white lg:p-8">
      <div className="mx-auto w-full max-w-6xl space-y-10">
        {/* Header Section */}
        <section className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="space-y-2">
            <label
              htmlFor={teamNameInputId}
              className="text-xs font-bold tracking-wider text-blue-400 uppercase"
            >
              Team Name
            </label>
            <input
              id={teamNameInputId}
              type="text"
              className="w-full min-w-75 border-b-2 border-white/5 bg-transparent px-0 py-2 text-4xl font-black text-white transition-colors focus:border-blue-400 focus:outline-none"
              value={team.name}
              onChange={(e) => onNameChange(e.target.value)}
              placeholder="Untitled Team"
            />
          </div>
          <div className="flex items-center gap-4 text-sm text-slate-400">
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)]" />
              <span>Editor Active</span>
            </div>
            <span>•</span>
            <span>
              {(team.members || []).filter((m) => m?.name).length}/6 Members
            </span>
          </div>
        </section>

        {/* Roster Grid */}
        <section>
          <h3 className="mb-4 flex items-center gap-2 text-lg font-bold">
            <span className="h-6 w-1 rounded-full bg-blue-600" /> Active Roster
          </h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {team.members.map((member, idx) => {
              const baseKey = member?.name || "empty";
              const count = (slotCounts.get(baseKey) ?? 0) + 1;
              slotCounts.set(baseKey, count);
              return (
                <RosterSlotCard
                  key={`roster-slot-${baseKey}-${count}`}
                  idx={idx}
                  member={member}
                  onClick={() => onSelectSlot(idx)}
                />
              );
            })}
          </div>
        </section>

        {/* Strategy Coverage Overview */}
        <section>
          <h3 className="mb-4 flex items-center gap-2 text-lg font-bold">
            <span className="h-6 w-1 rounded-full bg-purple-600" /> Strategy
            Coverage
          </h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {REGIONS.map((region) => (
              <CoverageCard
                key={region}
                region={region}
                percent={calculateRegionCoveragePercent(
                  region,
                  availableMembers,
                  team.strategies
                )}
              />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};

export default TeamSettingsView;
