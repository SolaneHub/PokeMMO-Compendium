import type { Team } from "@/types/teams";

import TeamCard from "./TeamCard";

interface TeamListProps {
  teams: Team[];
  onTeamClick: (teamId: string) => void;
  onDeleteTeam: (teamId: string) => void;
}

const TeamList = ({ teams, onTeamClick, onDeleteTeam }: TeamListProps) => {
  return (
    <div className="animate-fade-in grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
      {teams.map((team) => {
        const teamId = team.id;

        return (
          <TeamCard
            key={teamId}
            team={team}
            {...(teamId ? { onClick: () => onTeamClick(teamId) } : {})}
            onDelete={onDeleteTeam}
          />
        );
      })}
    </div>
  );
};

export default TeamList;
