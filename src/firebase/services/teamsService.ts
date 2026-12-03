import {
  addDoc,
  collection,
  collectionGroup,
  deleteDoc,
  doc,
  limit as firestoreLimit,
  startAfter as firestoreStartAfter,
  getDoc,
  getDocs,
  orderBy,
  type Query,
  query,
  updateDoc,
  where,
} from "firebase/firestore/lite";

import { db } from "@/firebase/config";
import {
  fetchQueryDocuments,
  TEAMS_COLLECTION,
  USERS_COLLECTION,
} from "@/firebase/services/common";
import { type Team, TeamSchema, type TeamStatus } from "@/types/teams";

const getUserTeamsRef = (userId: string) => {
  return collection(db, USERS_COLLECTION, userId, TEAMS_COLLECTION);
};

export async function getUserTeam(
  userId: string,
  teamId: string
): Promise<Team | null> {
  const teamRef = doc(db, USERS_COLLECTION, userId, TEAMS_COLLECTION, teamId);
  const snap = await getDoc(teamRef);
  if (!snap.exists()) return null;
  const parsed = TeamSchema.safeParse({ id: snap.id, ...snap.data() });
  return parsed.success ? parsed.data : null;
}

export async function createUserTeam(userId: string, teamData: Partial<Team>) {
  const validatedData = TeamSchema.parse(teamData);
  const teamsRef = getUserTeamsRef(userId);
  const docRef = await addDoc(teamsRef, {
    ...validatedData,
    status: "draft",
    isPublic: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
  return docRef.id;
}

export async function getUserTeams(userId: string): Promise<Team[]> {
  const teamsRef = getUserTeamsRef(userId);
  const q = query(teamsRef);
  return fetchQueryDocuments(q, TeamSchema);
}

export async function updateUserTeam(
  userId: string,
  teamId: string,
  updates: Partial<Team>
) {
  const validatedData = TeamSchema.partial().parse(updates);
  const teamRef = doc(db, USERS_COLLECTION, userId, TEAMS_COLLECTION, teamId);
  await updateDoc(teamRef, {
    ...validatedData,
    updatedAt: new Date(),
  });
}

export async function deleteUserTeam(userId: string, teamId: string) {
  const teamRef = doc(db, USERS_COLLECTION, userId, TEAMS_COLLECTION, teamId);
  await deleteDoc(teamRef);
}

interface PaginationOptions {
  limit?: number;
  startAfter?: { userId: string; teamId: string };
}

interface PageToken {
  userId: string;
  teamId: string;
}

async function fetchPaginatedCollectionGroupTeams(
  baseQuery: Query,
  limit?: number
): Promise<{ teams: Team[]; nextPageToken: PageToken | null }> {
  const paginatedQuery = limit
    ? query(baseQuery, firestoreLimit(limit + 1))
    : baseQuery;
  const querySnapshot = await getDocs(paginatedQuery);
  const rawDocs = querySnapshot.docs;
  const hasMore = Boolean(limit && rawDocs.length > limit);
  const pageDocs = hasMore && limit ? rawDocs.slice(0, limit) : rawDocs;

  let nextPageToken: PageToken | null = null;
  if (hasMore) {
    const lastDoc = pageDocs.at(-1);
    nextPageToken = {
      userId: lastDoc?.ref.parent.parent?.id ?? "unknown",
      teamId: lastDoc?.id ?? "unknown",
    };
  }

  const teams: Team[] = [];
  for (const docSnap of pageDocs) {
    const rawData = {
      id: docSnap.id,
      userId: docSnap.ref.parent.parent?.id ?? "unknown",
      ...docSnap.data(),
    };
    const parsed = TeamSchema.safeParse(rawData);
    if (parsed.success) {
      teams.push(parsed.data);
    } else {
      console.warn(
        `[Zod Validation] Invalid document ID: ${docSnap.id}`,
        parsed.error
      );
    }
  }

  return { teams, nextPageToken };
}

export async function getTeamsByStatus(
  status: TeamStatus,
  options: PaginationOptions = {}
) {
  const { limit = 50, startAfter } = options;
  let teamsQuery = query(
    collectionGroup(db, TEAMS_COLLECTION),
    where("status", "==", status),
    orderBy("status"),
    orderBy("__name__")
  );
  if (startAfter) {
    const startDocRef = doc(
      db,
      USERS_COLLECTION,
      startAfter.userId,
      TEAMS_COLLECTION,
      startAfter.teamId
    );
    teamsQuery = query(
      teamsQuery,
      firestoreStartAfter(status, startDocRef.path)
    );
  }
  return fetchPaginatedCollectionGroupTeams(teamsQuery, limit);
}

export async function getAllUserTeams(options: PaginationOptions = {}) {
  const { limit = 50, startAfter } = options;
  let teamsQuery = query(
    collectionGroup(db, TEAMS_COLLECTION),
    orderBy("__name__")
  );
  if (startAfter) {
    const startDocRef = doc(
      db,
      USERS_COLLECTION,
      startAfter.userId,
      TEAMS_COLLECTION,
      startAfter.teamId
    );
    teamsQuery = query(teamsQuery, firestoreStartAfter(startDocRef.path));
  }
  return fetchPaginatedCollectionGroupTeams(teamsQuery, limit);
}

export async function getAllPendingTeams() {
  return getTeamsByStatus("pending");
}

export async function updateTeamStatus(
  userId: string,
  teamId: string,
  status: TeamStatus
) {
  const isPublic = status === "approved";
  return updateUserTeam(userId, teamId, { status, isPublic });
}

export async function getPublicApprovedTeams(options: PaginationOptions = {}) {
  const { limit, startAfter } = options;
  let teamsQuery = query(
    collectionGroup(db, TEAMS_COLLECTION),
    where("status", "==", "approved"),
    where("isPublic", "==", true),
    orderBy("status"),
    orderBy("isPublic"),
    orderBy("__name__")
  );
  if (startAfter) {
    const startDocRef = doc(
      db,
      USERS_COLLECTION,
      startAfter.userId,
      TEAMS_COLLECTION,
      startAfter.teamId
    );
    teamsQuery = query(
      teamsQuery,
      firestoreStartAfter("approved", true, startDocRef.path)
    );
  }
  return fetchPaginatedCollectionGroupTeams(teamsQuery, limit);
}

export async function getAllApprovedTeams(): Promise<Team[]> {
  const result = await getPublicApprovedTeams();
  return result.teams;
}
