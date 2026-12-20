import type { Team } from "@/types/teams";

const BASE = import.meta.env.BASE_URL || "/";

async function fetchStaticTeams(): Promise<Team[]> {
  const response = await fetch(`${BASE}data/eliteFourTeams.json`, {
    cache: import.meta.env.DEV ? "no-store" : "default",
  });
  if (!response.ok) {
    throw new Error(`Failed to load teams: ${response.status}`);
  }
  const rawList: unknown = await response.json();
  if (!Array.isArray(rawList)) {
    console.warn("[teamsService] Expected array for teams payload");
    return [];
  }
  return rawList as Team[];
}

async function persistTeams(teams: Team[]): Promise<void> {
  if (!import.meta.env.DEV) {
    throw new Error("Team persistence is only available in development mode.");
  }
  const response = await fetch("/__local-api/teams", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ teams }),
  });
  if (!response.ok) {
    throw new Error(`Failed to save teams to disk: ${response.status}`);
  }
}

export const TEAMS_QUERY_KEY = "teams:all";

export function getTeams(): Promise<Team[]> {
  return fetchStaticTeams();
}

export async function getUserTeam(teamId: string): Promise<Team | null> {
  const teams = await getTeams();
  return teams.find((t) => t.id === teamId) ?? null;
}

export async function createUserTeam(teamData: Partial<Team>): Promise<string> {
  if (!import.meta.env.DEV) {
    throw new Error("Team persistence is only available in development mode.");
  }
  const { TeamSchema } = await import("@/types/teams");
  const validatedData = TeamSchema.parse(teamData);
  const teams = await getTeams();
  const id = validatedData.id || crypto.randomUUID();
  const now = new Date().toISOString();
  const newTeam: Team = {
    ...validatedData,
    id,
    createdAt: now,
    updatedAt: now,
  };
  await persistTeams([...teams, newTeam]);
  return id;
}

export async function updateUserTeam(
  teamId: string,
  updates: Partial<Team>
): Promise<void> {
  if (!import.meta.env.DEV) {
    throw new Error("Team persistence is only available in development mode.");
  }
  const { TeamSchema } = await import("@/types/teams");
  const validatedUpdates = TeamSchema.partial().parse(updates);
  const teams = await getTeams();
  const updatedTeams: Team[] = teams.map((t) => {
    if (t.id !== teamId) {
      return t;
    }
    return {
      ...t,
      ...validatedUpdates,
      updatedAt: new Date().toISOString(),
    } as Team;
  });
  await persistTeams(updatedTeams);
}

export async function deleteUserTeam(teamId: string): Promise<void> {
  const teams = await getTeams();
  const filtered = teams.filter((t) => t.id !== teamId);
  await persistTeams(filtered);
}
