import {
  ChevronDown,
  ChevronRight,
  Map as MapIcon,
  Shield,
  Swords,
  Trash2,
} from "lucide-react";
import { useState } from "react";

import Button from "@/components/ui/Button";
import { useConfirm } from "@/context/ConfirmationContext";
import {
  SidebarItem,
  SidebarSection,
} from "@/pages/my-teams/components/Editor/SidebarPrimitives";
import type { StrategyTarget } from "@/pages/my-teams/utils/teamEditorState";
import type { EliteFourMember } from "@/utils/eliteFourMembers";

type NavigationId = string | number | null;

interface EnemyItemProps {
  enemy: string;
  region: string;
  memberName: string;
  activeView: string;
  activeId: NavigationId;
  activeContext: StrategyTarget | null;
  onNavigate: (
    view: string,
    id?: NavigationId,
    context?: StrategyTarget | null
  ) => void;
  onRemoveEnemy: (region: string, member: string, enemy: string) => void;
}

const EnemyItem = ({
  enemy,
  region,
  memberName,
  activeView,
  activeId,
  activeContext,
  onNavigate,
  onRemoveEnemy,
}: EnemyItemProps) => {
  const confirm = useConfirm();

  const handleRemove = async () => {
    const confirmed = await confirm({
      title: "Remove Enemy",
      message: `Remove ${enemy} from ${memberName} (${region})'s plan?`,
      confirmText: "Remove",
      cancelText: "Cancel",
    });
    if (confirmed) {
      onRemoveEnemy(region, memberName, enemy);
    }
  };

  const isActive =
    activeView === "strategy" &&
    activeId === enemy &&
    activeContext?.region === region &&
    activeContext?.memberName === memberName;

  return (
    <SidebarItem
      active={isActive}
      onClick={() => onNavigate("strategy", enemy, { region, memberName })}
      actions={
        <Button
          variant="ghost"
          size="xs"
          className="text-slate-500 hover:text-red-400"
          onClick={handleRemove}
          icon={Trash2}
        >
          {""}
        </Button>
      }
    >
      {enemy}
    </SidebarItem>
  );
};

interface BattlePlansSectionProps {
  regions: string[];
  availableMembers: EliteFourMember[];
  enemyPools: Record<string, Record<string, string[]>>;
  activeView: string;
  activeId: NavigationId;
  activeContext: StrategyTarget | null;
  onNavigate: (
    view: string,
    id?: NavigationId,
    context?: StrategyTarget | null
  ) => void;
  onAddEnemy: (member: EliteFourMember) => void;
  onRemoveEnemy: (
    region: string,
    memberName: string,
    pokemonName: string
  ) => void;
}

const BattlePlansSection = ({
  regions,
  availableMembers,
  enemyPools,
  activeView,
  activeId,
  activeContext,
  onNavigate,
  onAddEnemy,
  onRemoveEnemy,
}: BattlePlansSectionProps) => {
  const [expandedRegions, setExpandedRegions] = useState<
    Record<string, boolean>
  >({});
  const [expandedMembers, setExpandedMembers] = useState<
    Record<string, boolean>
  >({});

  const toggleRegion = (region: string) =>
    setExpandedRegions((prev) => ({ ...prev, [region]: !prev[region] }));
  const toggleMember = (region: string, memberName: string) => {
    const key = `${region}:${memberName}`;
    setExpandedMembers((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  return (
    <SidebarSection title="Battle Plans" icon={Swords}>
      {regions.map((region) => (
        <div key={region} className="mb-1 text-white">
          <button
            type="button"
            aria-expanded={Boolean(expandedRegions[region])}
            className="flex w-full cursor-pointer items-center gap-2 rounded bg-transparent px-2 py-1 text-left text-sm hover:bg-white/5"
            onClick={() => toggleRegion(region)}
          >
            {expandedRegions[region] ? (
              <ChevronDown size={14} />
            ) : (
              <ChevronRight size={14} />
            )}
            <MapIcon size={14} className="text-slate-500" /> {region}
          </button>
          {Boolean(expandedRegions[region]) && (
            <div className="ml-4 border-l border-white/5 pl-2">
              {availableMembers
                .filter((m) => m.region === region)
                .map((member) => {
                  const memberKey = `${region}:${member.name}`;
                  return (
                    <div key={memberKey} className="mb-1">
                      <button
                        type="button"
                        aria-expanded={Boolean(expandedMembers[memberKey])}
                        className="flex w-full cursor-pointer items-center gap-2 rounded bg-transparent py-1 text-left text-sm hover:bg-white/5"
                        onClick={() => toggleMember(region, member.name)}
                      >
                        {expandedMembers[memberKey] ? (
                          <ChevronDown size={14} />
                        ) : (
                          <ChevronRight size={14} />
                        )}
                        <Shield size={14} className="text-slate-500" />
                        {member.name}
                      </button>
                      {Boolean(expandedMembers[memberKey]) && (
                        <div className="ml-4 border-l border-white/5 pl-2">
                          <button
                            type="button"
                            onClick={() => onAddEnemy(member)}
                            className="mb-1 flex w-full items-center gap-2 rounded px-2 py-1 text-xs text-slate-500 hover:bg-white/5 hover:text-blue-400"
                          >
                            + Add Enemy
                          </button>
                          {(enemyPools[region]?.[member.name] || []).map(
                            (enemy) => (
                              <EnemyItem
                                key={enemy}
                                enemy={enemy}
                                region={region}
                                memberName={member.name}
                                activeView={activeView}
                                activeId={activeId}
                                activeContext={activeContext}
                                onNavigate={onNavigate}
                                onRemoveEnemy={onRemoveEnemy}
                              />
                            )
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      ))}
    </SidebarSection>
  );
};

export default BattlePlansSection;
