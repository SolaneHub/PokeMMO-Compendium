import "@testing-library/jest-dom/vitest";

import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

import { clearQueryCache } from "@/hooks/useDataQuery";

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}

// Mock HTMLDialogElement methods for JSDOM
if (typeof HTMLDialogElement !== "undefined") {
  HTMLDialogElement.prototype.showModal = vi.fn(function (
    this: HTMLDialogElement
  ) {
    this.open = true;
  });
  HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
    this.open = false;
  });
}

if (typeof window !== "undefined") {
  class MockIntersectionObserver implements IntersectionObserver {
    readonly root: Element | Document | null = null;
    readonly rootMargin: string = "";
    readonly thresholds: readonly number[] = [];
    observe = vi.fn();
    unobserve = vi.fn();
    disconnect = vi.fn();
    takeRecords = vi.fn(() => []);
  }
  window.IntersectionObserver = MockIntersectionObserver;
  globalThis.IntersectionObserver = MockIntersectionObserver;
  window.scrollTo = vi.fn();
}

// Automatically cleanup after each test
afterEach(() => {
  cleanup();
  clearQueryCache();
});

// Set environment for React act()
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

// Global Firebase Mocks
vi.mock("firebase/app", () => ({
  initializeApp: vi.fn(() => ({})),
}));

vi.mock("firebase/auth", () => ({
  getAuth: vi.fn(() => ({
    currentUser: null,
  })),
  onAuthStateChanged: vi.fn((_auth, callback) => {
    callback(null);
    return () => {
      /* noop */
    };
  }),
  setPersistence: vi.fn(() => Promise.resolve()),
  browserLocalPersistence: {},
  GoogleAuthProvider: class {
    setCustomParameters = vi.fn();
  },
  signOut: vi.fn(() => Promise.resolve()),
  signInWithPopup: vi.fn(() => Promise.resolve()),
}));

// Better Firestore Mock with internal state
let mockDocs: unknown[] = [];
export const setMockDocs = (docs: unknown[]) => {
  mockDocs = docs;
};

const mapMockDoc = (doc: unknown) => {
  const d = (doc && typeof doc === "object" ? doc : {}) as {
    id?: string;
    userId?: string;
  };
  const docId = d.id || "1";
  const userId = d.userId || "mock-user-id";
  const stringDocId = String(docId);
  return {
    id: stringDocId,
    data: () => doc,
    ref: {
      id: stringDocId,
      parent: {
        id: "teams",
        parent: {
          id: userId,
        },
      },
    },
  };
};

const firestoreMock = {
  initializeFirestore: vi.fn(() => ({})),
  getFirestore: vi.fn(() => ({})),
  collection: vi.fn(() => ({ id: "mock-collection" })),
  doc: vi.fn((_db, _coll, id) => ({ id: id || "mock-doc" })),
  getDoc: vi.fn(async () => ({
    exists: () => mockDocs.length > 0,
    data: () => (mockDocs.length > 0 ? mockDocs[0] : null),
  })),
  getDocs: vi.fn(async () => ({
    empty: mockDocs.length === 0,
    docs: mockDocs.map(mapMockDoc),
    forEach: (callback: (doc: { id: string; data: () => unknown }) => void) => {
      mockDocs.forEach((doc: unknown) => {
        callback(mapMockDoc(doc));
      });
    },
  })),
  query: vi.fn(),
  where: vi.fn(),
  orderBy: vi.fn(),
  limit: vi.fn(),
  startAfter: vi.fn(),
  addDoc: vi.fn(),
  setDoc: vi.fn(),
  updateDoc: vi.fn(),
  deleteDoc: vi.fn(),
  writeBatch: vi.fn(() => ({
    set: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    commit: vi.fn(() => Promise.resolve()),
  })),
  collectionGroup: vi.fn(),
  persistentLocalCache: vi.fn(),
  persistentMultipleTabManager: vi.fn(),
  Timestamp: {
    now: vi.fn(() => ({ toDate: () => new Date() })),
    fromDate: vi.fn((date: Date) => ({ toDate: () => date })),
  },
  FieldValue: {
    serverTimestamp: vi.fn(),
  },
};

vi.mock("firebase/firestore/lite", () => firestoreMock);
vi.mock("firebase/firestore", () => firestoreMock);
