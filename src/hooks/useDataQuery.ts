import { useCallback, useEffect, useRef, useState } from "react";

interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

interface DataQueryOptions {
  ttl?: number | undefined;
  enabled?: boolean | undefined;
}

interface UseDataQueryResult<T> {
  data: T | undefined;
  isLoading: boolean;
  error: Error | null;
  refetch: () => Promise<T>;
}

interface QueryState<T> {
  queryKey: string;
  enabled: boolean;
  data: T | undefined;
  isLoading: boolean;
  error: Error | null;
}

const MAX_CACHE_ENTRIES = 150;

const cache = new Map<string, CacheEntry<unknown>>();
const inflight = new Map<string, Promise<unknown>>();

function setCached(queryKey: string, entry: CacheEntry<unknown>) {
  if (cache.has(queryKey)) {
    cache.delete(queryKey);
  }
  cache.set(queryKey, entry);
  while (cache.size > MAX_CACHE_ENTRIES) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey === undefined) {
      break;
    }
    cache.delete(oldestKey);
  }
}

function getCached<T>(
  queryKey: string,
  ttl?: number
): CacheEntry<T> | undefined {
  const entry = cache.get(queryKey) as CacheEntry<T> | undefined;
  if (!entry) {
    return undefined;
  }
  if (ttl !== undefined && Date.now() - entry.timestamp >= ttl) {
    cache.delete(queryKey);
    return undefined;
  }
  cache.delete(queryKey);
  cache.set(queryKey, entry);
  return entry;
}

function fetchDataQuery<T>(
  queryKey: string,
  queryFn: () => Promise<T>,
  options: { ttl?: number } = {}
): Promise<T> {
  const cached = getCached<T>(queryKey, options.ttl);
  if (cached) {
    return Promise.resolve(cached.data);
  }

  const existing = inflight.get(queryKey) as Promise<T> | undefined;
  if (existing) {
    return existing;
  }

  const promise = queryFn()
    .then((result) => {
      setCached(queryKey, { data: result, timestamp: Date.now() });
      return result;
    })
    .finally(() => {
      inflight.delete(queryKey);
    });

  inflight.set(queryKey, promise);
  return promise;
}

function clearQueryCache(queryKey?: string) {
  if (queryKey) {
    cache.delete(queryKey);
    inflight.delete(queryKey);
  } else {
    cache.clear();
    inflight.clear();
  }
}

function getDerivedState<T>(
  queryKey: string,
  enabled: boolean,
  ttl?: number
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
  const cached = getCached<T>(queryKey, ttl);
  if (cached) {
    return {
      queryKey,
      enabled,
      data: cached.data,
      isLoading: false,
      error: null,
    };
  }
  return { queryKey, enabled, data: undefined, isLoading: true, error: null };
}

function useDataQuery<T>(
  queryKey: string,
  queryFn: () => Promise<T>,
  options: DataQueryOptions = {}
): UseDataQueryResult<T> {
  const { ttl, enabled = true } = options;
  const queryFnRef = useRef(queryFn);
  useEffect(() => {
    queryFnRef.current = queryFn;
  });

  const requestIdRef = useRef(0);
  const [state, setState] = useState<QueryState<T>>(() =>
    getDerivedState<T>(queryKey, enabled, ttl)
  );

  const currentState =
    state.queryKey === queryKey && state.enabled === enabled
      ? state
      : getDerivedState<T>(queryKey, enabled, ttl);

  const executeFetch = useCallback(
    async (forceFresh = false): Promise<T> => {
      requestIdRef.current += 1;
      const requestId = requestIdRef.current;

      if (forceFresh) {
        clearQueryCache(queryKey);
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
          ttl === undefined ? {} : { ttl }
        );
        if (requestId === requestIdRef.current) {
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
        if (requestId === requestIdRef.current) {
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
    if (enabled && !getCached<T>(queryKey, ttl)) {
      executeFetch(false).catch(() => {
        // Error state is handled in executeFetch
      });
    }
    return () => {
      requestIdRef.current += 1;
    };
  }, [queryKey, ttl, enabled, executeFetch]);

  const refetch = useCallback(() => executeFetch(true), [executeFetch]);

  return {
    data: currentState.data,
    isLoading: currentState.isLoading,
    error: currentState.error,
    refetch,
  };
}

export type { DataQueryOptions, UseDataQueryResult };
export { clearQueryCache, fetchDataQuery, MAX_CACHE_ENTRIES, useDataQuery };
