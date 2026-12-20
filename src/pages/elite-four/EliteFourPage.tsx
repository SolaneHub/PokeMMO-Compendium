import { Crown } from "lucide-react";
import { useMemo, useState } from "react";

import PageLayout from "@/components/PageLayout";
import StrategyModal from "@/components/StrategyModal";
import TeamBuildModal from "@/components/TeamBuildModal";
import { usePokedexContext } from "@/context/PokedexContext";
import { useDataQuery } from "@/hooks/useDataQuery";
import { useStrategyNavigation } from "@/hooks/useStrategyNavigation";
import MemberSelection from "@/pages/elite-four/components/MemberSelection";
import PokemonSelection from "@/pages/elite-four/components/PokemonSelection";
import RegionSelection from "@/pages/elite-four/components/RegionSelection";
import TeamSelection from "@/pages/elite-four/components/TeamSelection";
import ViewTeamBuildButton from "@/pages/elite-four/components/ViewTeamBuildButton";
import {
  getTeamMemberQueryKey,
  getTeamMemberStrategies,
  getTeams,
  TEAMS_QUERY_KEY,
} from "@/services/teamsService";
import type { StrategyStep } from "@/types/strategy";
import type {
  MemberStrategyFile,
  TeamMember,
  TeamSummary,
} from "@/types/teams";
import { getMembersByRegion } from "@/utils/eliteFourMembers";
import { FEATURE_CONFIG } from "@/utils/featureConfig";
import { getPokemonBackgroundStyle } from "@/utils/pokemonColors";

function EliteFourPage() {
  const accentColor = FEATURE_CONFIG["elite-four"].color;
  const {
    data: approvedTeams = [],
    isLoading: loadingTeams,
    error: teamsError,
    refetch: refetchTeams,
  } = useDataQuery<TeamSummary[]>(TEAMS_QUERY_KEY, getTeams, {
    ttl: 1000 * 60 * 10, // 10 minuti di cache per l'indice dei team
  });
  const error = teamsError
    ? "Failed to load community strategies. Please try again later."
    : null;
  const [selectedTeamId, setSelectedTeamId] = useState<string | undefined>(
    undefined
  );
  const [selectedRegion, setSelectedRegion] = useState<string | null>(null);
  const [selectedMember, setSelectedMember] = useState<string | null>(null);
  const [selectedPokemon, setSelectedPokemon] = useState<string | null>(null);
  const [isPokemonDetailsVisible, setIsPokemonDetailsVisible] = useState(false);
  const [isTeamBuildVisible, setIsTeamBuildVisible] = useState(false);

  const { pokemonMap, isLoading: isLoadingPokedex } = usePokedexContext();
  const {
    currentStrategyView,
    strategyHistory,
    initializeStrategy,
    navigateToStep,
    navigateBack,
    resetStrategy,
  } = useStrategyNavigation();

  const currentTeamData = useMemo(
    () => approvedTeams.find((t) => t.id === selectedTeamId),
    [approvedTeams, selectedTeamId]
  );

  const hasMemberFile = Boolean(
    selectedTeamId &&
      selectedRegion &&
      selectedMember &&
      currentTeamData?.coverage?.[selectedRegion]?.includes(selectedMember)
  );

  const memberQueryTarget =
    hasMemberFile && selectedTeamId && selectedRegion && selectedMember
      ? {
          teamId: selectedTeamId,
          region: selectedRegion,
          member: selectedMember,
        }
      : null;

  const {
    data: memberStrategyData,
    isLoading: loadingMemberStrategies,
    error: memberStrategiesError,
    refetch: refetchMemberStrategies,
  } = useDataQuery<MemberStrategyFile | null>(
    memberQueryTarget
      ? getTeamMemberQueryKey(
          memberQueryTarget.teamId,
          memberQueryTarget.region,
          memberQueryTarget.member
        )
      : "teams:member:none",
    () =>
      memberQueryTarget
        ? getTeamMemberStrategies(
            memberQueryTarget.teamId,
            memberQueryTarget.region,
            memberQueryTarget.member
          )
        : Promise.resolve(null),
    {
      enabled: memberQueryTarget !== null,
      ttl: 1000 * 60 * 10,
    }
  );

  const currentTeamBuilds = useMemo(() => {
    if (!currentTeamData?.members) {
      return [];
    }
    return currentTeamData.members
      .filter((m): m is TeamMember => m !== null)
      .map((m) => ({
        name: m.name,
        item: m.item,
        ability: m.ability,
        nature: m.nature,
        evs: m.evs,
        ivs: m.ivs ?? "",
        moves: m.moves,
      }));
  }, [currentTeamData]);

  const filteredEliteFour = getMembersByRegion(selectedRegion);

  const pokemonNamesForSelectedTeam = useMemo(() => {
    if (!(hasMemberFile && memberStrategyData?.enemyPool)) {
      return [];
    }
    return [...memberStrategyData.enemyPool].sort((a, b) => a.localeCompare(b));
  }, [hasMemberFile, memberStrategyData]);

  const currentPokemonObject = selectedPokemon
    ? pokemonMap.get(selectedPokemon)
    : null;

  const detailsTitleBackground = currentPokemonObject
    ? getPokemonBackgroundStyle(currentPokemonObject.types || [])
    : "#333";

  const handleTeamClick = (teamId: string) => {
    setSelectedTeamId(teamId);
    setSelectedRegion(null);
    setSelectedMember(null);
    setSelectedPokemon(null);
    setIsPokemonDetailsVisible(false);
    setIsTeamBuildVisible(false);
    resetStrategy();
  };

  const handleRegionClick = (regionName: string) => {
    setSelectedRegion((prev) => (prev === regionName ? null : regionName));
    setSelectedMember(null);
    setSelectedPokemon(null);
    setIsPokemonDetailsVisible(false);
    resetStrategy();
  };

  const handleMemberClick = (memberName: string) => {
    setSelectedMember((prev) => (prev === memberName ? null : memberName));
    setSelectedPokemon(null);
    setIsPokemonDetailsVisible(false);
    resetStrategy();
  };

  const handlePokemonCardClick = (pokemonName: string) => {
    setSelectedPokemon(pokemonName);
    setIsPokemonDetailsVisible(true);

    if (!selectedMember) {
      return;
    }

    const strategy: StrategyStep[] =
      memberStrategyData?.strategies?.[pokemonName] || [];

    initializeStrategy(strategy);
  };

  if (isLoadingPokedex) {
    return (
      <div className="flex h-screen items-center justify-center text-white">
        <p>Loading Pokedex data...</p>
      </div>
    );
  }

  return (
    <PageLayout title="Elite Four">
      {/* Header */}
      <div className="mb-8 flex flex-col items-center space-y-2 text-center text-white">
        <h1 className="flex items-center gap-3 text-3xl font-bold">
          <Crown style={{ color: accentColor }} size={32} />
          Elite Four Strategy
        </h1>
        <p>Select a community strategy to begin.</p>
      </div>

      {/* Team Selection */}
      <div className="text-white">
        {(() => {
          if (loadingTeams) {
            return (
              <div className="text-center">Loading community teams...</div>
            );
          }
          if (error) {
            return (
              <div
                role="alert"
                className="mx-auto mt-6 flex max-w-xl flex-col items-center gap-4 rounded-xl border border-red-500/30 bg-red-950/30 px-6 py-6 text-center"
              >
                <p className="text-base font-medium text-red-200">{error}</p>
                <button
                  type="button"
                  onClick={() => {
                    refetchTeams().catch(() => {
                      // Error state is handled by useDataQuery
                    });
                  }}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
                >
                  Retry
                </button>
              </div>
            );
          }
          if (approvedTeams.length === 0) {
            return (
              <div className="text-center text-slate-400">
                No approved strategies available yet. Go to &quot;My Teams&quot;
                to create one!
              </div>
            );
          }
          return (
            <TeamSelection
              teams={approvedTeams}
              selectedTeamId={selectedTeamId}
              onTeamClick={handleTeamClick}
            />
          );
        })()}
      </div>

      {selectedTeamId && currentTeamBuilds.length > 0 && (
        <ViewTeamBuildButton
          selectedTeam={currentTeamData?.name}
          onOpen={() => setIsTeamBuildVisible(true)}
        />
      )}

      {Boolean(selectedTeamId) && (
        <RegionSelection
          selectedRegion={selectedRegion}
          onRegionClick={handleRegionClick}
        />
      )}

      {selectedRegion && filteredEliteFour.length > 0 && (
        <MemberSelection
          filteredEliteFour={filteredEliteFour}
          selectedMember={selectedMember}
          onMemberClick={handleMemberClick}
        />
      )}

      {Boolean(selectedMember && loadingMemberStrategies) && (
        <div className="mt-6 text-center text-slate-400">
          Loading strategies for {selectedMember}...
        </div>
      )}

      {Boolean(
        selectedMember && !loadingMemberStrategies && memberStrategiesError
      ) && (
        <div
          role="alert"
          className="mx-auto mt-6 flex max-w-xl flex-col items-center gap-4 rounded-xl border border-red-500/30 bg-red-950/30 px-6 py-6 text-center"
        >
          <p className="text-base font-medium text-red-200">
            Failed to load strategies for {selectedMember}. Please try again.
          </p>
          <button
            type="button"
            onClick={() => {
              refetchMemberStrategies().catch(() => {
                // Error state is handled by useDataQuery
              });
            }}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
          >
            Retry
          </button>
        </div>
      )}

      {Boolean(selectedMember) &&
        !loadingMemberStrategies &&
        !memberStrategiesError &&
        pokemonNamesForSelectedTeam.length > 0 && (
          <PokemonSelection
            pokemonNames={pokemonNamesForSelectedTeam}
            selectedPokemon={selectedPokemon}
            onPokemonClick={handlePokemonCardClick}
            pokemonMap={pokemonMap}
          />
        )}

      {Boolean(pokemonMap) && isTeamBuildVisible && (
        <TeamBuildModal
          teamName={currentTeamData?.name || "Team"}
          builds={currentTeamBuilds}
          onClose={() => setIsTeamBuildVisible(false)}
          pokemonMap={pokemonMap}
        />
      )}

      {/* Strategy Modal */}
      {isPokemonDetailsVisible && currentPokemonObject ? (
        <StrategyModal
          currentPokemonObject={currentPokemonObject}
          detailsTitleBackground={detailsTitleBackground}
          strategyHistory={strategyHistory}
          currentStrategyView={currentStrategyView}
          onClose={() => setIsPokemonDetailsVisible(false)}
          onBack={navigateBack}
          onStepClick={navigateToStep}
        />
      ) : null}
    </PageLayout>
  );
}

export default EliteFourPage;
