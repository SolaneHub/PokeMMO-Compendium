import type { MemberStrategyFile, Team, TeamSummary } from "@/types/teams";
import { getMemberStrategyRelativePath } from "@/utils/teamDataPaths";

const BASE = import.meta.env.BASE_URL || "/";

const TEAMS_QUERY_KEY = "teams:index";

function getTeamMemberQueryKey(
  teamId: string,
  region: string,
  member: string
): string {
  return `teams:${teamId}:${region}:${member}`;
}

async function fetchTeamsIndex(): Promise<TeamSummary[]> {
  const response = await fetch(`${BASE}data/teams/index.json`, {
    cache: import.meta.env.DEV ? "no-store" : "default",
  });
  if (!response.ok) {
    throw new Error(`Failed to load teams: ${response.status}`);
  }
  const rawList: unknown = await response.json();
  if (!Array.isArray(rawList)) {
    console.warn("[teamsService] Expected array for teams index payload");
    return [];
  }
  return [...(rawList as TeamSummary[])].sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { sensitivity: "base" })
  );
}

async function getTeamMemberStrategies(
  teamId: string,
  region: string,
  member: string
): Promise<MemberStrategyFile | null> {
  const relPath = getMemberStrategyRelativePath(teamId, region, member);
  const response = await fetch(`${BASE}data/${relPath}`, {
    cache: import.meta.env.DEV ? "no-store" : "default",
  });
  if (response.status === 404) {
    return null;
  }
  if (!response.ok) {
    throw new Error(
      `Failed to load strategies for ${teamId} (${region} - ${member}): ${response.status}`
    );
  }
  const raw: unknown = await response.json();
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return null;
  }
  return raw as MemberStrategyFile;
}

type LocalTeamsApiPayload =
  | { action: "upsert"; team: Team }
  | { action: "delete"; teamId: string }
  | {
      action: "upsert-member";
      teamId: string;
      region: string;
      member: string;
      data: MemberStrategyFile;
    };

async function sendLocalTeamsRequest(
  payload: LocalTeamsApiPayload
): Promise<void> {
  if (!import.meta.env.DEV) {
    throw new Error("Team persistence is only available in development mode.");
  }
  const response = await fetch("/__local-api/teams", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new Error(`Failed to save teams to disk: ${response.status}`);
  }
}

function getTeams(): Promise<TeamSummary[]> {
  return fetchTeamsIndex();
}

async function getUserTeam(teamId: string): Promise<Team | null> {
  const teams = await getTeams();
  const summary = teams.find((t) => t.id === teamId);
  if (!summary) {
    return null;
  }

  const enemyPools: NonNullable<Team["enemyPools"]> = {};
  const strategies: NonNullable<Team["strategies"]> = {};
  const tasks: Promise<void>[] = [];

  for (const [region, members] of Object.entries(summary.coverage ?? {})) {
    for (const member of members) {
      tasks.push(
        getTeamMemberStrategies(teamId, region, member).then((file) => {
          if (!file) {
            return;
          }
          enemyPools[region] ??= {};
          strategies[region] ??= {};
          enemyPools[region][member] = file.enemyPool;
          strategies[region][member] = file.strategies;
        })
      );
    }
  }

  await Promise.all(tasks);

  const paddedMembers: Team["members"] = Array.from(
    { length: Math.max(6, summary.members.length) },
    (_, idx) => summary.members[idx] ?? null
  );

  return {
    ...summary,
    members: paddedMembers,
    enemyPools,
    strategies,
  };
}

async function createUserTeam(
  teamData: Omit<Team, "id"> & { id?: string }
): Promise<string> {
  if (!import.meta.env.DEV) {
    throw new Error("Team persistence is only available in development mode.");
  }
  const { TeamSchema } = await import("@/types/teams");
  const id = teamData.id || crypto.randomUUID();
  const now = new Date().toISOString();
  const validatedData = TeamSchema.parse({
    ...teamData,
    id,
    createdAt: teamData.createdAt ?? now,
    updatedAt: now,
  });
  await sendLocalTeamsRequest({ action: "upsert", team: validatedData });
  return id;
}

async function updateUserTeam(
  teamId: string,
  updates: Partial<Team>
): Promise<void> {
  if (!import.meta.env.DEV) {
    throw new Error("Team persistence is only available in development mode.");
  }
  const { TeamSchema } = await import("@/types/teams");
  const existing = await getUserTeam(teamId);
  if (!existing) {
    throw new Error(`Team not found: ${teamId}`);
  }
  const merged = TeamSchema.parse({
    ...existing,
    ...updates,
    id: teamId,
    updatedAt: new Date().toISOString(),
  });
  await sendLocalTeamsRequest({ action: "upsert", team: merged });
}

async function saveTeamMemberStrategies(
  teamId: string,
  region: string,
  member: string,
  data: MemberStrategyFile
): Promise<void> {
  if (!import.meta.env.DEV) {
    throw new Error("Team persistence is only available in development mode.");
  }
  const { MemberStrategyFileSchema } = await import("@/types/teams");
  const validated = MemberStrategyFileSchema.parse(data);
  await sendLocalTeamsRequest({
    action: "upsert-member",
    teamId,
    region,
    member,
    data: validated,
  });
}

async function deleteUserTeam(teamId: string): Promise<void> {
  await sendLocalTeamsRequest({ action: "delete", teamId });
}

export {
  createUserTeam,
  deleteUserTeam,
  getTeamMemberQueryKey,
  getTeamMemberStrategies,
  getTeams,
  getUserTeam,
  saveTeamMemberStrategies,
  TEAMS_QUERY_KEY,
  updateUserTeam,
};
