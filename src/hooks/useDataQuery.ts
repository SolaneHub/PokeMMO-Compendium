import { useCallback, useEffect, useRef, useState } from "react";

interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

const MAX_CACHE_SIZE = 200;
const cache = new Map<string, CacheEntry<unknown>>();
const inflight = new Map<string, Promise<unknown>>();
const listeners = new Map<string, Set<(data: unknown) => void>>();

function notifyListeners(queryKey: string, data: unknown) {
  const keyListeners = listeners.get(queryKey);
  if (keyListeners) {
    keyListeners.forEach((listener) => {
      try {
        listener(data);
      } catch (err) {
        console.error(
          `Error in useDataQuery listener for key "${queryKey}":`,
          err
        );
      }
    });
  }
}

function setCacheEntry<T>(queryKey: string, data: T): void {
  // If cache exceeds limit, remove oldest entries based on timestamp
  if (cache.size >= MAX_CACHE_SIZE && !cache.has(queryKey)) {
    let oldestKey: string | null = null;
    let oldestTimestamp = Infinity;
    for (const [key, entry] of cache.entries()) {
      if (entry.timestamp < oldestTimestamp) {
        oldestTimestamp = entry.timestamp;
        oldestKey = key;
      }
    }
    if (oldestKey) {
      cache.delete(oldestKey);
    }
  }

  cache.set(queryKey, { data, timestamp: Date.now() });
  notifyListeners(queryKey, data);
}

export interface DataQueryOptions {
  ttl?: number | undefined;
  enabled?: boolean | undefined;
}

export interface UseDataQueryResult<T> {
  data: T | undefined;
  isLoading: boolean;
  error: Error | null;
  refetch: () => Promise<T>;
}

export const DEFAULT_QUERY_TTL = 1000 * 60 * 5; // 5 minutes

/**
 * Direct fetch helper using the query cache and inflight promise deduplication.
 */
export async function fetchDataQuery<T>(
  queryKey: string,
  queryFn: () => Promise<T>,
  options: { ttl?: number } = {}
): Promise<T> {
  const ttl = options.ttl ?? DEFAULT_QUERY_TTL;
  const now = Date.now();
  const cached = cache.get(queryKey) as CacheEntry<T> | undefined;

  if (cached && now - cached.timestamp < ttl) {
    return cached.data;
  }

  const existingPromise = inflight.get(queryKey) as Promise<T> | undefined;
  if (existingPromise) {
    return existingPromise;
  }

  const promise = queryFn()
    .then((result) => {
      setCacheEntry(queryKey, result);
      return result;
    })
    .finally(() => {
      inflight.delete(queryKey);
    });

  inflight.set(queryKey, promise);
  return promise;
}

/**
 * Resets or invalidates query cache (useful in tests or forced refetches).
 */
export function clearQueryCache(queryKey?: string) {
  if (queryKey) {
    cache.delete(queryKey);
    inflight.delete(queryKey);
    listeners.delete(queryKey);
  } else {
    cache.clear();
    inflight.clear();
    listeners.clear();
  }
}

interface QueryState<T> {
  queryKey: string;
  enabled: boolean;
  data: T | undefined;
  isLoading: boolean;
  error: Error | null;
}

function readCachedEntry<T>(
  queryKey: string,
  ttl: number
): CacheEntry<T> | undefined {
  const cached = cache.get(queryKey) as CacheEntry<T> | undefined;
  if (cached && Date.now() - cached.timestamp < ttl) {
    return cached;
  }
  return undefined;
}

function getDerivedQueryState<T>(
  queryKey: string,
  enabled: boolean,
  ttl: number
): QueryState<T> {
  if (!enabled) {
    return {
      queryKey,
      enabled,
      data: undefined,
      isLoading: false,
      error: null,
    };
  }
  const cached = readCachedEntry<T>(queryKey, ttl);
  if (cached) {
    return {
      queryKey,
      enabled,
      data: cached.data,
      isLoading: false,
      error: null,
    };
  }
  return {
    queryKey,
    enabled,
    data: undefined,
    isLoading: true,
    error: null,
  };
}

/**
 * Lightweight in-memory cached query hook replacing TanStack Query.
 */
export function useDataQuery<T>(
  queryKey: string,
  queryFn: () => Promise<T>,
  options: DataQueryOptions = {}
): UseDataQueryResult<T> {
  const { ttl = DEFAULT_QUERY_TTL, enabled = true } = options;

  const queryFnRef = useRef(queryFn);
  useEffect(() => {
    queryFnRef.current = queryFn;
  });

  const isMountedRef = useRef(true);
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const [state, setState] = useState<QueryState<T>>(() =>
    getDerivedQueryState<T>(queryKey, enabled, ttl)
  );

  // Synchronously derive state when queryKey or enabled changes without setState during render
  const currentState =
    state.queryKey === queryKey && state.enabled === enabled
      ? state
      : getDerivedQueryState<T>(queryKey, enabled, ttl);

  const executeFetch = useCallback(
    async (forceFresh = false): Promise<T> => {
      if (forceFresh) {
        cache.delete(queryKey);
        inflight.delete(queryKey);
      }
      if (isMountedRef.current) {
        setState((prev) => ({
          ...prev,
          queryKey,
          enabled,
          isLoading: true,
          error: null,
        }));
      }
      try {
        const result = await fetchDataQuery(
          queryKey,
          () => queryFnRef.current(),
          { ttl }
        );
        if (isMountedRef.current) {
          setState({
            queryKey,
            enabled,
            data: result,
            isLoading: false,
            error: null,
          });
        }
        return result;
      } catch (err) {
        const error = err instanceof Error ? err : new Error(String(err));
        if (isMountedRef.current) {
          setState((prev) => ({
            ...prev,
            queryKey,
            enabled,
            isLoading: false,
            error,
          }));
        }
        throw error;
      }
    },
    [queryKey, enabled, ttl]
  );

  useEffect(() => {
    if (!enabled) {
      return;
    }

    let keyListeners = listeners.get(queryKey);
    if (!keyListeners) {
      keyListeners = new Set();
      listeners.set(queryKey, keyListeners);
    }

    const onDataUpdated = (newData: unknown) => {
      if (isMountedRef.current) {
        setState({
          queryKey,
          enabled,
          data: newData as T,
          isLoading: false,
          error: null,
        });
      }
    };

    keyListeners.add(onDataUpdated);

    return () => {
      keyListeners?.delete(onDataUpdated);
      if (keyListeners && keyListeners.size === 0) {
        listeners.delete(queryKey);
      }
    };
  }, [queryKey, enabled]);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    const cached = readCachedEntry<T>(queryKey, ttl);
    if (cached) {
      return;
    }

    let isActive = true;

    fetchDataQuery(queryKey, () => queryFnRef.current(), { ttl })
      .then((result) => {
        if (isActive && isMountedRef.current) {
          setState({
            queryKey,
            enabled,
            data: result,
            isLoading: false,
            error: null,
          });
        }
      })
      .catch((err) => {
        if (isActive && isMountedRef.current) {
          const error = err instanceof Error ? err : new Error(String(err));
          setState((prev) => ({
            ...prev,
            queryKey,
            enabled,
            isLoading: false,
            error,
          }));
        }
      });

    return () => {
      isActive = false;
    };
  }, [queryKey, ttl, enabled]);

  const refetch = useCallback(() => executeFetch(true), [executeFetch]);

  return {
    data: currentState.data,
    isLoading: currentState.isLoading,
    error: currentState.error,
    refetch,
  };
}

interface PokemmoCacheDevtools {
  getCache: () => Map<string, CacheEntry<unknown>>;
  getInflight: () => Map<string, Promise<unknown>>;
  clear: () => void;
  getStats: () => {
    cachedQueries: number;
    keys: string[];
    inflightCount: number;
  };
}

declare global {
  interface Window {
    __POKEMMO_CACHE__?: PokemmoCacheDevtools;
  }
}

if (import.meta.env.DEV && typeof window !== "undefined") {
  window.__POKEMMO_CACHE__ = {
    getCache: () => cache,
    getInflight: () => inflight,
    clear: clearQueryCache,
    getStats: () => ({
      cachedQueries: cache.size,
      keys: Array.from(cache.keys()),
      inflightCount: inflight.size,
    }),
  };
}
