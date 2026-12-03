import { type RenderResult, render } from "@testing-library/react";
import {
  mockApprovedTeams,
  mockBossFightsList,
  mockMovesList,
  mockPickupRegionsList,
  mockPokemonList,
  mockRaidsList,
  mockSuperTrainersList,
  mockTrainerRerunData,
} from "@tests/harness/factories";
import * as firebaseAuth from "firebase/auth";
import * as firestoreLite from "firebase/firestore/lite";
import { createElement, type ReactElement } from "react";
import {
  createMemoryRouter,
  MemoryRouter,
  type RouteObject,
  RouterProvider,
} from "react-router-dom";
import { vi } from "vitest";
import { AppProviders } from "@/app/Providers";
import { auth } from "@/firebase/config";
import type { AppUser } from "@/types/auth";
import type { MoveMaster, Pokemon } from "@/types/pokemon";
import { type Team, TeamSchema } from "@/types/teams";

export {
  mockApprovedTeams,
  mockBossFightsList,
  mockMovesList,
  mockPickupRegionsList,
  mockPokemonList,
  mockRaidsList,
  mockSuperTrainersList,
  mockTrainerRerunData,
};

export interface MockDatabaseState {
  pokemon: Map<string, Pokemon>;
  teams: Map<string, Team>;
  moves: Map<string, MoveMaster>;
  rawCollections: Map<string, Map<string, unknown>>;
}

const databaseState: MockDatabaseState = {
  pokemon: new Map(),
  teams: new Map(),
  moves: new Map(),
  rawCollections: new Map(),
};

export function resetMockDatabase(): void {
  databaseState.pokemon.clear();
  databaseState.teams.clear();
  databaseState.moves.clear();
  databaseState.rawCollections.clear();
}

function getOrCreateCollection(name: string): Map<string, unknown> {
  let coll = databaseState.rawCollections.get(name);
  if (!coll) {
    coll = new Map<string, unknown>();
    databaseState.rawCollections.set(name, coll);
  }
  return coll;
}

function seedRawCollection<T>(
  collectionName: string,
  items: readonly T[],
  getId: (item: T) => string | undefined
): void {
  const coll = new Map<string, unknown>();
  for (const item of items) {
    const id = getId(item);
    if (id) {
      coll.set(id, structuredClone(item));
    }
  }
  databaseState.rawCollections.set(collectionName, coll);
}

export function setupMockDatabase(): MockDatabaseState {
  resetMockDatabase();

  for (const p of mockPokemonList) {
    databaseState.pokemon.set(String(p.id ?? p.name), structuredClone(p));
    databaseState.pokemon.set(p.name, structuredClone(p));
  }
  for (const m of mockMovesList) {
    databaseState.moves.set(String(m.id), structuredClone(m));
    databaseState.moves.set(m.name, structuredClone(m));
  }
  for (const t of mockApprovedTeams) {
    if (t.id) {
      databaseState.teams.set(t.id, structuredClone(t));
    }
  }

  seedRawCollection("pokedex", mockPokemonList, (p) =>
    String(p.id).padStart(3, "0")
  );
  seedRawCollection("moves", mockMovesList, (m) => String(m.id));
  seedRawCollection("elite_four_teams", mockApprovedTeams, (t) => t.id);
  seedRawCollection("boss_fights", mockBossFightsList, (b) =>
    b.name.toLowerCase()
  );
  seedRawCollection("super_trainers", mockSuperTrainersList, (s) =>
    s.name.toLowerCase()
  );
  seedRawCollection("raids", mockRaidsList, (r) => r.name.toLowerCase());
  seedRawCollection("pickup", mockPickupRegionsList, (r) => r.id);
  seedRawCollection("trainer_rerun", [mockTrainerRerunData], () => "main");

  return databaseState;
}

export function getMockDatabaseState(): Readonly<MockDatabaseState> {
  return databaseState;
}

export function seedMockTeam(team: Team): Team {
  const parsed = TeamSchema.parse(team);
  const id = parsed.id || `team-${Date.now()}`;
  const stored: Team = { ...structuredClone(parsed), id };
  databaseState.teams.set(id, stored);
  getOrCreateCollection("elite_four_teams").set(id, structuredClone(stored));
  return stored;
}

interface MockConstraint {
  type: "where" | "orderBy" | "limit" | "startAfter";
  field?: string;
  direction?: "asc" | "desc";
  op?: string;
  value?: unknown;
  values?: unknown[];
}

interface MockQueryLike {
  _query?: { path?: { segments?: string[] }; collectionGroup?: string };
  _constraints?: MockConstraint[];
  id?: string;
  segments?: string[];
  isCollectionGroup?: boolean;
}

interface MockDocRefLike {
  id?: string;
  path?: string;
  segments?: string[];
  parent?: { id?: string; parent?: { id?: string } };
}

function getUserIdFromRecord(data: unknown): string | undefined {
  return data && typeof data === "object" && "userId" in data
    ? (data as { userId?: string }).userId
    : undefined;
}

function buildMockDocSnapshot(
  collectionName: string,
  id: string,
  data: unknown
) {
  const userId = getUserIdFromRecord(data) || "mock-user-id";
  return {
    id,
    data: () => structuredClone(data),
    ref: {
      id,
      parent: { id: collectionName, parent: { id: userId } },
    },
  };
}

function getEntrySortValue(
  collectionName: string,
  id: string,
  data: unknown,
  field: string
): unknown {
  if (field === "__name__") {
    const userId = getUserIdFromRecord(data);
    return userId ? `users/${userId}/${collectionName}/${id}` : id;
  }
  return (data as Record<string, unknown> | null)?.[field];
}

function compareValues(a: unknown, b: unknown): number {
  if (a === b) return 0;
  if (a === undefined || a === null) return 1;
  if (b === undefined || b === null) return -1;
  if (typeof a === "number" && typeof b === "number") return a - b;
  if (typeof a === "boolean" && typeof b === "boolean") {
    return Number(a) - Number(b);
  }
  return String(a).localeCompare(String(b));
}

export function createFirestoreQuerySnapshotFromMock(
  collectionName: string,
  options?: {
    userIdFilter?: string | undefined;
    constraints?: MockConstraint[] | undefined;
  }
) {
  const coll = databaseState.rawCollections.get(collectionName);
  let entries = coll ? Array.from(coll.entries()) : [];
  const constraints = options?.constraints ?? [];

  if (options?.userIdFilter) {
    entries = entries.filter(
      ([, data]) => getUserIdFromRecord(data) === options.userIdFilter
    );
  }

  for (const c of constraints) {
    if (c.type === "where" && c.field && c.op === "==") {
      const { field, value } = c;
      entries = entries.filter(
        ([, data]) =>
          (data as Record<string, unknown> | null)?.[field] === value
      );
    }
  }

  const orderByConstraints = constraints.filter(
    (c): c is MockConstraint & { field: string } =>
      c.type === "orderBy" && Boolean(c.field)
  );

  if (orderByConstraints.length > 0) {
    entries.sort(([idA, dataA], [idB, dataB]) => {
      for (const order of orderByConstraints) {
        const cmp = compareValues(
          getEntrySortValue(collectionName, idA, dataA, order.field),
          getEntrySortValue(collectionName, idB, dataB, order.field)
        );
        if (cmp !== 0) return order.direction === "desc" ? -cmp : cmp;
      }
      return 0;
    });
  }

  for (const c of constraints) {
    if (c.type !== "startAfter") continue;
    const cursorValues = c.values ?? (c.value !== undefined ? [c.value] : []);
    if (cursorValues.length === 0) continue;

    const firstCursor = cursorValues[0];
    if (
      cursorValues.length === 1 &&
      typeof firstCursor === "object" &&
      firstCursor !== null &&
      "id" in firstCursor
    ) {
      const cursorId = (firstCursor as { id: string }).id;
      const idx = entries.findIndex(([id]) => id === cursorId);
      if (idx >= 0) entries = entries.slice(idx + 1);
      continue;
    }

    if (orderByConstraints.length > 0) {
      entries = entries.filter(([id, data]) => {
        for (let i = 0; i < cursorValues.length; i++) {
          const order = orderByConstraints[i];
          if (!order) break;
          const val = getEntrySortValue(collectionName, id, data, order.field);
          const cmp = compareValues(val, cursorValues[i]);
          const directed = order.direction === "desc" ? -cmp : cmp;
          if (directed !== 0) return directed > 0;
        }
        return false;
      });
    } else if (cursorValues.length === 1) {
      const cursorKey = String(firstCursor);
      const idx = entries.findIndex(
        ([id, data]) =>
          id === cursorKey ||
          getEntrySortValue(collectionName, id, data, "__name__") === cursorKey
      );
      if (idx >= 0) entries = entries.slice(idx + 1);
    }
  }

  const limitConstraint = constraints.find((c) => c.type === "limit");
  if (limitConstraint && typeof limitConstraint.value === "number") {
    entries = entries.slice(0, limitConstraint.value);
  }

  const docsList = entries.map(([id, data]) =>
    buildMockDocSnapshot(collectionName, id, data)
  );

  return {
    empty: docsList.length === 0,
    docs: docsList,
    forEach: (callback: (doc: (typeof docsList)[number]) => void) => {
      docsList.forEach(callback);
    },
  };
}

type FirestoreMockTarget = Partial<
  Record<
    | "collection"
    | "collectionGroup"
    | "doc"
    | "query"
    | "where"
    | "orderBy"
    | "limit"
    | "startAfter"
    | "getDocs"
    | "getDoc"
    | "addDoc"
    | "setDoc"
    | "updateDoc"
    | "deleteDoc",
    ReturnType<typeof vi.fn>
  >
>;

let generatedDocCounter = 0;

function syncTeamState(
  collectionName: string,
  docId: string,
  data: Record<string, unknown>
): void {
  if (collectionName !== "elite_four_teams") return;
  const parsed = TeamSchema.safeParse(data);
  if (parsed.success) {
    databaseState.teams.set(docId, parsed.data);
  }
}

export function wireMockDatabaseToFirestore(
  firestoreMock: FirestoreMockTarget = firestoreLite as unknown as FirestoreMockTarget
) {
  firestoreMock.collection?.mockImplementation(
    (_db: unknown, ...segments: string[]) => ({
      id: segments.at(-1) || "mock-collection",
      path: segments.join("/"),
      segments,
      _query: { path: { segments } },
    })
  );

  firestoreMock.collectionGroup?.mockImplementation(
    (_db: unknown, collectionId: string) => ({
      id: collectionId,
      isCollectionGroup: true,
      _query: {
        path: { segments: [collectionId] },
        collectionGroup: collectionId,
      },
    })
  );

  firestoreMock.doc?.mockImplementation(
    (_db: unknown, ...segments: string[]) => {
      const docId = segments.at(-1) || `mock-doc-${++generatedDocCounter}`;
      const collectionId = segments.at(-2) || "pokedex";
      const parentUserId = segments.length >= 4 ? segments[1] : undefined;
      return {
        id: docId,
        path: segments.join("/"),
        segments,
        parent: {
          id: collectionId,
          parent: parentUserId ? { id: parentUserId } : undefined,
        },
      };
    }
  );

  firestoreMock.where?.mockImplementation(
    (field: string, op: string, value: unknown): MockConstraint => ({
      type: "where",
      field,
      op,
      value,
    })
  );

  firestoreMock.orderBy?.mockImplementation(
    (field: string, direction: "asc" | "desc" = "asc"): MockConstraint => ({
      type: "orderBy",
      field,
      direction,
    })
  );

  firestoreMock.limit?.mockImplementation(
    (value: number): MockConstraint => ({ type: "limit", value })
  );

  firestoreMock.startAfter?.mockImplementation(
    (...values: unknown[]): MockConstraint => ({ type: "startAfter", values })
  );

  firestoreMock.query?.mockImplementation(
    (target: MockQueryLike, ...constraints: MockConstraint[]) => ({
      ...target,
      _query: target?._query,
      _constraints: [
        ...(target?._constraints ?? []),
        ...constraints.filter(Boolean),
      ],
    })
  );

  firestoreMock.getDocs?.mockImplementation(async (q: unknown) => {
    const queryObj = q as MockQueryLike;
    const segments =
      queryObj?._query?.path?.segments || queryObj?.segments || [];
    const collectionName =
      queryObj?._query?.collectionGroup ||
      segments.at(-1) ||
      queryObj?.id ||
      "elite_four_teams";
    const userIdFilter =
      !queryObj?.isCollectionGroup &&
      segments.length === 3 &&
      segments[0] === "users"
        ? segments[1]
        : undefined;

    return createFirestoreQuerySnapshotFromMock(collectionName, {
      userIdFilter,
      constraints: queryObj?._constraints,
    });
  });

  firestoreMock.getDoc?.mockImplementation(async (docRef: unknown) => {
    const ref = docRef as MockDocRefLike;
    const docId = ref?.id || "";
    const collectionName = ref?.parent?.id || "pokedex";
    let data =
      databaseState.rawCollections.get(collectionName)?.get(docId) ?? null;

    if (data && ref?.segments?.length === 4 && ref.segments[0] === "users") {
      const userId = getUserIdFromRecord(data);
      if (userId && userId !== ref.segments[1]) {
        data = null;
      }
    }

    return {
      exists: () => data !== null,
      data: () => structuredClone(data),
      id: docId,
      ref,
    };
  });

  firestoreMock.addDoc?.mockImplementation(
    async (collRef: unknown, data: Record<string, unknown>) => {
      const ref = collRef as MockQueryLike;
      const segments = ref?._query?.path?.segments || ref?.segments || [];
      const collectionName = segments.at(-1) || ref?.id || "elite_four_teams";
      const userId =
        segments.length === 3 && segments[0] === "users"
          ? segments[1]
          : undefined;
      const newId = `mock-doc-${++generatedDocCounter}`;
      const stored = {
        ...structuredClone(data),
        id: newId,
        ...(userId ? { userId } : {}),
      };
      getOrCreateCollection(collectionName).set(newId, stored);
      syncTeamState(collectionName, newId, stored);
      return { id: newId };
    }
  );

  firestoreMock.setDoc?.mockImplementation(
    async (docRef: unknown, data: Record<string, unknown>) => {
      const ref = docRef as MockDocRefLike;
      const docId = ref?.id || `mock-doc-${++generatedDocCounter}`;
      const collectionName = ref?.parent?.id || "pokedex";
      getOrCreateCollection(collectionName).set(docId, structuredClone(data));
    }
  );

  firestoreMock.updateDoc?.mockImplementation(
    async (docRef: unknown, updates: Record<string, unknown>) => {
      const ref = docRef as MockDocRefLike;
      const docId = ref?.id || "";
      const collectionName = ref?.parent?.id || "elite_four_teams";
      const coll = databaseState.rawCollections.get(collectionName);
      const existing = coll?.get(docId);
      if (coll && existing && typeof existing === "object") {
        const merged = {
          ...(existing as Record<string, unknown>),
          ...structuredClone(updates),
        };
        coll.set(docId, merged);
        syncTeamState(collectionName, docId, merged);
      }
    }
  );

  firestoreMock.deleteDoc?.mockImplementation(async (docRef: unknown) => {
    const ref = docRef as MockDocRefLike;
    const docId = ref?.id || "";
    const collectionName = ref?.parent?.id || "elite_four_teams";
    databaseState.rawCollections.get(collectionName)?.delete(docId);
    if (collectionName === "elite_four_teams") {
      databaseState.teams.delete(docId);
    }
  });
}

export function setMockAuthUser(user: AppUser | null, isAdmin = false): void {
  const mockFirebaseUser = user
    ? {
        uid: user.uid,
        email: user.email ?? null,
        displayName: user.displayName ?? null,
        getIdTokenResult: async () => ({
          claims: { admin: isAdmin },
        }),
      }
    : null;

  (auth as unknown as { currentUser: unknown }).currentUser = mockFirebaseUser;

  vi.mocked(firebaseAuth.onAuthStateChanged).mockImplementation(
    (_auth, nextOrObserver) => {
      const callback =
        typeof nextOrObserver === "function"
          ? nextOrObserver
          : nextOrObserver.next.bind(nextOrObserver);
      queueMicrotask(() => {
        callback(mockFirebaseUser as unknown as firebaseAuth.User | null);
      });
      return () => {
        /* noop */
      };
    }
  );
}

export interface RenderWithAppProvidersOptions {
  route?: string;
  user?: AppUser | null;
  isAdmin?: boolean;
  routes?: RouteObject[];
  skipFirestoreWire?: boolean;
}

export function renderWithAppProviders(
  ui: ReactElement | null,
  options: RenderWithAppProvidersOptions = {}
): RenderResult {
  const {
    route = "/",
    user = null,
    isAdmin = false,
    routes,
    skipFirestoreWire = false,
  } = options;

  setMockAuthUser(user, isAdmin);
  if (!skipFirestoreWire) {
    wireMockDatabaseToFirestore();
  }

  const routerNode = routes
    ? createElement(RouterProvider, {
        router: createMemoryRouter(routes, { initialEntries: [route] }),
      })
    : createElement(MemoryRouter, { initialEntries: [route] }, ui);

  return render(createElement(AppProviders, null, routerNode));
}
