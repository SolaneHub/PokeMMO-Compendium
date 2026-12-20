import { Edit, Map as MapIcon, Trash2 } from "lucide-react";

import Button from "@/components/ui/Button";
import type { TeamSummary } from "@/types/teams";
import {
  getSpriteUrlById,
  getSpriteUrlByName,
} from "@/utils/pokemonImageHelper";

interface TeamCardProps {
  team: TeamSummary;
  onClick?: () => void;
  onDelete: (teamId: string) => void;
}

const TeamCard = ({ team, onClick, onDelete }: TeamCardProps) => {
  return (
    <div className="animate-fade-in group relative overflow-hidden rounded-2xl border border-white/5 bg-[#1a1b20] p-5 text-left text-white transition-all duration-300 hover:-translate-y-1 hover:border-white/10 hover:shadow-xl">
      {/* Main Clickable Area (Overlay) */}
      {Boolean(onClick) && (
        <button
          type="button"
          onClick={onClick}
          className="absolute inset-0 z-0 cursor-pointer bg-transparent"
          aria-label={`Edit strategies for ${team.name}`}
        />
      )}

      {/* Hover Gradient Background */}
      <div className="pointer-events-none absolute inset-0 bg-linear-to-br from-blue-500/10 to-cyan-500/10 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

      <div className="pointer-events-none relative z-10 flex h-full flex-col">
        <div className="mb-4 flex items-start justify-between">
          <div className="flex-1 overflow-hidden">
            <h3 className="truncate text-xl font-bold transition-colors group-hover:text-blue-400">
              {team.name}
            </h3>
            <div className="mt-1 flex items-center gap-2 text-sm text-slate-400">
              <div className="flex items-center gap-1">
                <MapIcon size={14} /> <span>Elite Four Team</span>
              </div>
            </div>
          </div>
          <div className="pointer-events-auto">
            <Button
              variant="ghost"
              size="xs"
              onClick={(e) => {
                e.stopPropagation();
                if (team.id) {
                  onDelete(team.id);
                }
              }}
              className="text-slate-500 hover:text-red-500"
              icon={Trash2}
            >
              {""}
            </Button>
          </div>
        </div>

        <div className="mt-auto flex justify-between gap-1 overflow-hidden rounded-lg bg-[#0f1014] p-2">
          {Array.from(
            { length: 6 },
            (_, idx) => team.members?.[idx] ?? null
          ).map((member, idx) => (
            <div
              key={
                member?.name
                  ? `member-${team.id}-${member.name}-${idx}`
                  : `empty-${team.id}-${idx}`
              }
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/5"
            >
              {member?.name ? (
                <img
                  src={
                    getSpriteUrlByName(member.name) ??
                    (member.dexId && Number(member.dexId) > 0
                      ? getSpriteUrlById(Number(member.dexId))
                      : undefined)
                  }
                  alt={member.name}
                  className="h-full w-full object-contain p-0.5"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    const numericDexId = member.dexId
                      ? Number(member.dexId)
                      : 0;
                    const fallbackUrl =
                      numericDexId > 0 ? getSpriteUrlById(numericDexId) : null;
                    if (fallbackUrl && !target.src.endsWith(fallbackUrl)) {
                      target.src = fallbackUrl;
                    } else {
                      target.style.display = "none";
                    }
                  }}
                />
              ) : (
                <span className="text-xs text-slate-600">?</span>
              )}
            </div>
          ))}
          {Array.from(
            {
              length: Math.max(0, 6 - (team.members?.length || 0)),
            },
            (_, i) => `slot-${(team.members?.length || 0) + i + 1}`
          ).map((slotKey) => (
            <div
              key={`empty-${team.id}-${slotKey}`}
              className="h-11 w-11 shrink-0 rounded-full border border-dashed border-white/10 bg-white/5 opacity-30"
            />
          ))}
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-white/5 pt-4">
          <span className="flex items-center gap-1 text-sm font-medium text-blue-400 transition-colors group-hover:text-blue-300">
            <Edit size={14} /> Edit Strategies
          </span>
        </div>
      </div>
    </div>
  );
};

export default TeamCard;
