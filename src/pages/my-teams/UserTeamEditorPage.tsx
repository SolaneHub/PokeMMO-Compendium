import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import { useToast } from "@/context/ToastContext";
import AddEnemyPokemonModal from "@/pages/my-teams/components/AddEnemyPokemonModal";
import EditorSidebar from "@/pages/my-teams/components/Editor/EditorSidebar";
import StrategyEditor from "@/pages/my-teams/components/Editor/StrategyEditor";
import TeamEditorTopBar from "@/pages/my-teams/components/Editor/TeamEditorTopBar";
import TeamSettingsView from "@/pages/my-teams/components/Editor/TeamSettingsView";
import PokemonEditorView from "@/pages/my-teams/components/Editor/views/PokemonEditorView";
import { useTeamEditor } from "@/pages/my-teams/hooks/useTeamEditor";
import {
  addEnemyToTeamPool,
  getEnemyStrategies,
  REGIONS,
  removeEnemyFromTeamPool,
  type StrategyTarget,
  updateEnemyStrategies,
  updateTeamMemberAt,
} from "@/pages/my-teams/utils/teamEditorState";
import type { StrategyStep } from "@/types/strategy";
import type { TeamMember } from "@/types/teams";
import {
  type EliteFourMember,
  eliteFourMembers,
} from "@/utils/eliteFourMembers";

const UserTeamEditorPage = () => {
  const navigate = useNavigate();
  const showToast = useToast();
  const { team, setTeam, loading, saving, saveTeam } = useTeamEditor();
  const [activeView, setActiveView] = useState("settings");
  const [activeId, setActiveId] = useState<string | number | null>(null);
  const [activeContext, setActiveContext] = useState<StrategyTarget | null>(
    null
  );
  const [showAddEnemyModal, setShowAddEnemyModal] = useState(false);
  const [targetMemberForAdd, setTargetMemberForAdd] =
    useState<EliteFourMember | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const availableMembers = useMemo(() => eliteFourMembers, []);

  const handleNavigate = (
    view: string,
    id: string | number | null = null,
    context: StrategyTarget | null = null
  ) => {
    setActiveView(view);
    setActiveId(id);
    setActiveContext(context);
    setIsSidebarOpen(false);
  };

  const handleUpdateMember = (newMemberData: TeamMember) => {
    if (activeId === null || typeof activeId !== "number" || !team) {
      return;
    }
    setTeam(updateTeamMemberAt(team, activeId, newMemberData));
    showToast("Roster updated locally", "success");
  };

  const openAddEnemyModal = (member: EliteFourMember) => {
    setTargetMemberForAdd(member);
    setShowAddEnemyModal(true);
  };

  const handleRemoveEnemyPokemon = (
    region: string,
    memberName: string,
    pokemonName: string
  ) => {
    if (!team) {
      return;
    }
    const updated = removeEnemyFromTeamPool(
      team,
      region,
      memberName,
      pokemonName
    );
    if (!updated) {
      return;
    }
    setTeam(updated);
    if (
      activeView === "strategy" &&
      activeId === pokemonName &&
      activeContext?.region === region &&
      activeContext?.memberName === memberName
    ) {
      handleNavigate("settings");
    }
  };

  const handleAddEnemyPokemon = (pokemonName: string) => {
    if (!(targetMemberForAdd && team)) {
      return;
    }
    const { region, name: memberName } = targetMemberForAdd;
    const { team: updated, alreadyExists } = addEnemyToTeamPool(
      team,
      region,
      memberName,
      pokemonName
    );
    if (alreadyExists) {
      showToast("Pokemon already in list", "info");
      return;
    }
    setTeam(updated);
    handleNavigate("strategy", pokemonName, { region, memberName });
  };

  const handleUpdateStrategies = (newSteps: StrategyStep[]) => {
    const canUpdate =
      activeView === "strategy" &&
      activeContext !== null &&
      typeof activeId === "string" &&
      activeId.length > 0 &&
      team !== null;
    if (!(canUpdate && activeContext && team && typeof activeId === "string")) {
      return;
    }
    setTeam(updateEnemyStrategies(team, activeContext, activeId, newSteps));
  };

  const handleNameChange = (newName: string) => {
    if (!team) {
      return;
    }
    setTeam({ ...team, name: newName });
  };

  if (loading) {
    return (
      <div className="animate-fade-in flex h-screen items-center justify-center text-white">
        Loading Team Editor...
      </div>
    );
  }

  if (!team) {
    return null;
  }

  let mainContent: React.ReactNode = null;
  if (activeView === "settings") {
    mainContent = (
      <TeamSettingsView
        team={team}
        availableMembers={availableMembers}
        onNameChange={handleNameChange}
        onSelectSlot={(idx) => handleNavigate("roster", idx)}
      />
    );
  } else if (activeView === "roster") {
    const memberData =
      typeof activeId === "number" ? team.members[activeId] : null;
    mainContent = (
      <div className="animate-fade-in custom-scrollbar h-full overflow-y-auto p-4 lg:p-8">
        <PokemonEditorView
          key={activeId}
          data={memberData || null}
          onSave={handleUpdateMember}
        />
      </div>
    );
  } else if (activeView === "strategy") {
    mainContent = (
      <div className="animate-fade-in custom-scrollbar h-full overflow-y-auto p-4 lg:p-8">
        <StrategyEditor
          key={`${activeContext?.region ?? ""}-${activeContext?.memberName ?? ""}-${activeId}`}
          selectedEnemyPokemon={activeId as string}
          steps={getEnemyStrategies(
            team,
            activeContext?.region ?? null,
            activeContext?.memberName ?? null,
            activeId
          )}
          onUpdateSteps={handleUpdateStrategies}
        />
      </div>
    );
  }

  return (
    <div className="animate-fade-in flex h-full flex-1 overflow-hidden bg-[#1a1b20]">
      {Boolean(isSidebarOpen) && (
        <button
          type="button"
          aria-label="Close Sidebar"
          className="fixed inset-0 z-40 w-full cursor-default border-none bg-black/50 p-0 lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      <div
        className={`fixed inset-y-0 left-0 z-50 w-80 transform transition-transform duration-300 lg:static lg:h-full lg:translate-x-0 ${
          isSidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <EditorSidebar
          team={team}
          activeView={activeView}
          activeId={activeId}
          activeContext={activeContext}
          onNavigate={handleNavigate}
          regions={REGIONS}
          availableMembers={availableMembers}
          enemyPools={team.enemyPools || {}}
          onAddEnemy={openAddEnemyModal}
          onRemoveEnemy={handleRemoveEnemyPokemon}
          className="h-full w-full"
        />
      </div>

      <div className="relative flex flex-1 flex-col overflow-hidden bg-[#1a1b20]">
        <TeamEditorTopBar
          isAdminMode={false}
          saving={saving}
          onOpenSidebar={() => setIsSidebarOpen(true)}
          onBack={() => navigate("/my-teams")}
          onSave={() => saveTeam(team)}
        />
        <div className="relative flex-1 overflow-hidden">{mainContent}</div>
      </div>

      {Boolean(showAddEnemyModal) && (
        <AddEnemyPokemonModal
          isOpen={showAddEnemyModal}
          onClose={() => setShowAddEnemyModal(false)}
          onAdd={handleAddEnemyPokemon}
        />
      )}
    </div>
  );
};

export default UserTeamEditorPage;
