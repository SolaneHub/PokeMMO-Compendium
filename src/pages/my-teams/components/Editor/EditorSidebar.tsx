import { Settings, Users } from "lucide-react";

import BattlePlansSection from "@/pages/my-teams/components/Editor/BattlePlansSection";
import {
  SidebarItem,
  SidebarSection,
} from "@/pages/my-teams/components/Editor/SidebarPrimitives";
import type { StrategyTarget } from "@/pages/my-teams/utils/teamEditorState";
import type { Team, TeamMember } from "@/types/teams";
import type { EliteFourMember } from "@/utils/eliteFourMembers";
import { getSpriteUrlByName } from "@/utils/pokemonImageHelper";

type NavigationId = string | number | null;

interface EditorSidebarProps {
  team: Team;
  activeView: string;
  activeId: NavigationId;
  activeContext: StrategyTarget | null;
  onNavigate: (
    view: string,
    id?: NavigationId,
    context?: StrategyTarget | null
  ) => void;
  regions: string[];
  availableMembers: EliteFourMember[];
  enemyPools: Record<string, Record<string, string[]>>;
  onAddEnemy: (member: EliteFourMember) => void;
  onRemoveEnemy: (
    region: string,
    memberName: string,
    pokemonName: string
  ) => void;
  className?: string;
}

const EditorSidebar = ({
  team,
  activeView,
  activeId,
  activeContext,
  onNavigate,
  regions,
  availableMembers,
  enemyPools,
  onAddEnemy,
  onRemoveEnemy,
  className = "",
}: EditorSidebarProps) => (
  <aside
    className={`animate-fade-in flex h-full w-full flex-col border-r border-white/5 bg-[#1a1b20] ${className}`}
  >
    {/* Team Header Summary */}
    <div className="border-b border-white/5 p-4 text-white">
      <h2 className="truncate text-lg font-bold"> {team.name} </h2>
      <p className="text-xs text-slate-500">
        {team.members.filter((m: TeamMember | null) => m?.name).length} / 6
        Members
      </p>
    </div>

    <nav
      aria-label="Team editor navigation"
      className="custom-scrollbar flex-1 overflow-y-auto p-3"
    >
      {/* Navigation: Team Settings */}
      <SidebarItem
        active={activeView === "settings"}
        onClick={() => onNavigate("settings")}
        icon={Settings}
      >
        Team Settings
      </SidebarItem>

      <div className="h-4" />

      {/* Section: Roster */}
      <SidebarSection title="My Team" icon={Users}>
        {team.members.map((member: TeamMember | null, idx: number) => {
          const spriteSrc = member?.name
            ? getSpriteUrlByName(member.name)
            : null;
          return (
            <SidebarItem
              key={member?.name || idx}
              active={activeView === "roster" && activeId === idx}
              onClick={() => onNavigate("roster", idx)}
            >
              <div className="flex items-center gap-3 overflow-hidden">
                {member?.name && spriteSrc ? (
                  <img
                    src={spriteSrc}
                    alt=""
                    width={16}
                    height={16}
                    className="h-4 w-4 shrink-0"
                    onError={(e) => {
                      e.currentTarget.src = `${import.meta.env.BASE_URL}assets/placeholder-pokemon.png`;
                    }}
                  />
                ) : (
                  <div className="flex h-4 w-4 items-center justify-center">
                    <Users
                      size={14}
                      aria-hidden="true"
                      className="text-slate-600"
                    />
                  </div>
                )}
                <span
                  className={`truncate ${member?.name ? "" : "text-slate-500 italic"}`}
                >
                  {member?.name || "Empty Slot"}
                </span>
              </div>
            </SidebarItem>
          );
        })}
      </SidebarSection>

      <div className="h-4" />

      {/* Section: Strategies */}
      <BattlePlansSection
        regions={regions}
        availableMembers={availableMembers}
        enemyPools={enemyPools}
        activeView={activeView}
        activeId={activeId}
        activeContext={activeContext}
        onNavigate={onNavigate}
        onAddEnemy={onAddEnemy}
        onRemoveEnemy={onRemoveEnemy}
      />
    </nav>
  </aside>
);

export default EditorSidebar;
