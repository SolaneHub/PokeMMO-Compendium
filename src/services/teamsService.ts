import { type Team, TeamSchema } from "@/types/teams";

const BASE = import.meta.env.BASE_URL || "/";
const LOCAL_STORAGE_KEY = "pokemmo_compendium_teams";

async function fetchStaticTeams(): Promise<Team[]> {
  const response = await fetch(`${BASE}data/eliteFourTeams.json`, {
    cache: import.meta.env.DEV ? "no-store" : "default",
  });
  if (!response.ok) {
    throw new Error(`Failed to load teams: ${response.status}`);
  }
  const rawList = (await response.json()) as unknown[];
  const teams: Team[] = [];
  for (const item of rawList) {
    const parsed = TeamSchema.safeParse(item);
    if (parsed.success) {
      teams.push(parsed.data);
    } else {
      console.warn("[Zod Validation] Invalid Team data", parsed.error);
    }
  }
  return teams;
}

async function persistTeams(teams: Team[]): Promise<void> {
  if (import.meta.env.DEV) {
    const response = await fetch("/__local-api/teams", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ teams }),
    });
    if (!response.ok) {
      throw new Error(`Failed to save teams to disk: ${response.status}`);
    }
    return;
  }
  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(teams));
}

export async function getAllApprovedTeams(): Promise<Team[]> {
  return fetchStaticTeams();
}

export async function getUserTeams(): Promise<Team[]> {
  if (!import.meta.env.DEV) {
    const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as unknown[];
        return parsed
          .map((t) => TeamSchema.safeParse(t))
          .filter((r) => r.success)
          .map((r) => r.data);
      } catch {
        // Fallback to static teams
      }
    }
  }
  return fetchStaticTeams();
}

export async function getUserTeam(teamId: string): Promise<Team | null> {
  const teams = await getUserTeams();
  return teams.find((t) => t.id === teamId) ?? null;
}

export async function createUserTeam(teamData: Partial<Team>): Promise<string> {
  const validatedData = TeamSchema.parse(teamData);
  const teams = await getUserTeams();
  const id = validatedData.id || crypto.randomUUID();
  const now = new Date().toISOString();
  const newTeam: Team = {
    ...validatedData,
    id,
    status: "approved",
    isPublic: true,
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
  const validatedUpdates = TeamSchema.partial().parse(updates);
  const teams = await getUserTeams();
  const updatedTeams: Team[] = teams.map((t) => {
    if (t.id !== teamId) return t;
    return {
      ...t,
      ...validatedUpdates,
      updatedAt: new Date().toISOString(),
    } as Team;
  });
  await persistTeams(updatedTeams);
}

export async function deleteUserTeam(teamId: string): Promise<void> {
  const teams = await getUserTeams();
  const filtered = teams.filter((t) => t.id !== teamId);
  await persistTeams(filtered);
}
