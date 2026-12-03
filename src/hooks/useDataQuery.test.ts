import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  clearQueryCache,
  clearQueryCacheByPrefix,
  fetchDataQuery,
  useDataQuery,
} from "./useDataQuery";

describe("useDataQuery", () => {
  beforeEach(() => {
    clearQueryCache();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    clearQueryCache();
    vi.useRealTimers();
  });

  it("performs initial fetch and populates data", async () => {
    const queryFn = vi.fn().mockResolvedValue({ id: 1, name: "Pikachu" });

    const { result } = renderHook(() => useDataQuery("pokemon:1", queryFn));

    expect(result.current.isLoading).toBe(true);
    expect(result.current.data).toBeUndefined();
    expect(result.current.error).toBeNull();

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.data).toEqual({ id: 1, name: "Pikachu" });
    expect(result.current.error).toBeNull();
    expect(queryFn).toHaveBeenCalledTimes(1);
  });

  it("serves from cache on subsequent calls within TTL", async () => {
    const queryFn = vi.fn().mockResolvedValue(["Thunderbolt", "Quick Attack"]);

    const { result: firstResult } = renderHook(() =>
      useDataQuery("moves:pikachu", queryFn, { ttl: 60000 })
    );

    await waitFor(() => {
      expect(firstResult.current.isLoading).toBe(false);
    });
    expect(queryFn).toHaveBeenCalledTimes(1);

    // Second render with the same query key within TTL
    const { result: secondResult } = renderHook(() =>
      useDataQuery("moves:pikachu", queryFn, { ttl: 60000 })
    );

    expect(secondResult.current.isLoading).toBe(false);
    expect(secondResult.current.data).toEqual(["Thunderbolt", "Quick Attack"]);
    expect(queryFn).toHaveBeenCalledTimes(1);
  });

  it("re-fetches when TTL has expired", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    let currentTime = 1000000;
    vi.spyOn(Date, "now").mockImplementation(() => currentTime);

    const queryFn = vi
      .fn()
      .mockResolvedValueOnce("first-data")
      .mockResolvedValueOnce("second-data");

    const { result: firstResult } = renderHook(() =>
      useDataQuery("expiring-key", queryFn, { ttl: 5000 })
    );

    await waitFor(() => {
      expect(firstResult.current.data).toBe("first-data");
    });
    expect(queryFn).toHaveBeenCalledTimes(1);

    // Advance time past TTL
    currentTime += 6000;

    // A subsequent mount of the hook with the same key should detect expired cache and re-fetch
    const { result: secondResult } = renderHook(() =>
      useDataQuery("expiring-key", queryFn, { ttl: 5000 })
    );

    await waitFor(() => {
      expect(secondResult.current.data).toBe("second-data");
    });
    expect(queryFn).toHaveBeenCalledTimes(2);
  });

  it("deduplicates simultaneous in-flight requests", async () => {
    let resolvePromise!: (val: string) => void;
    const queryFn = vi.fn().mockImplementation(
      () =>
        new Promise<string>((resolve) => {
          resolvePromise = resolve;
        })
    );

    // Launch two hooks simultaneously with the same key
    const { result: hook1 } = renderHook(() =>
      useDataQuery("concurrent-key", queryFn)
    );
    const { result: hook2 } = renderHook(() =>
      useDataQuery("concurrent-key", queryFn)
    );

    expect(queryFn).toHaveBeenCalledTimes(1);

    act(() => {
      resolvePromise("shared-value");
    });

    await waitFor(() => {
      expect(hook1.current.data).toBe("shared-value");
      expect(hook2.current.data).toBe("shared-value");
    });

    expect(queryFn).toHaveBeenCalledTimes(1);
  });

  it("deduplicates simultaneous in-flight promises via fetchDataQuery directly", async () => {
    let resolvePromise!: (val: string) => void;
    const queryFn = vi.fn().mockImplementation(
      () =>
        new Promise<string>((resolve) => {
          resolvePromise = resolve;
        })
    );

    const p1 = fetchDataQuery("direct-concurrent", queryFn);
    const p2 = fetchDataQuery("direct-concurrent", queryFn);

    expect(queryFn).toHaveBeenCalledTimes(1);

    resolvePromise("direct-result");

    const [res1, res2] = await Promise.all([p1, p2]);
    expect(res1).toBe("direct-result");
    expect(res2).toBe("direct-result");
    expect(queryFn).toHaveBeenCalledTimes(1);
  });

  it("forces a fresh fetch when refetch() is called", async () => {
    const queryFn = vi
      .fn()
      .mockResolvedValueOnce("initial-value")
      .mockResolvedValueOnce("refetched-value");

    const { result } = renderHook(() => useDataQuery("refetch-key", queryFn));

    await waitFor(() => {
      expect(result.current.data).toBe("initial-value");
    });
    expect(queryFn).toHaveBeenCalledTimes(1);

    await act(async () => {
      const refetched = await result.current.refetch();
      expect(refetched).toBe("refetched-value");
    });

    expect(result.current.data).toBe("refetched-value");
    expect(queryFn).toHaveBeenCalledTimes(2);
  });

  it("handles and exposes fetch errors", async () => {
    const networkError = new Error("Network timeout");
    const queryFn = vi.fn().mockRejectedValue(networkError);

    const { result } = renderHook(() => useDataQuery("error-key", queryFn));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.error).toEqual(networkError);
    expect(result.current.data).toBeUndefined();
  });

  it("does not fetch when enabled is false", async () => {
    const queryFn = vi.fn().mockResolvedValue("disabled-data");

    const { result } = renderHook(() =>
      useDataQuery("disabled-key", queryFn, { enabled: false })
    );

    expect(result.current.isLoading).toBe(false);
    expect(result.current.data).toBeUndefined();
    expect(queryFn).not.toHaveBeenCalled();
  });

  it("clears cache and allows refetching on clearQueryCache()", async () => {
    const queryFn = vi
      .fn()
      .mockResolvedValueOnce("cache-1")
      .mockResolvedValueOnce("cache-2");

    const { result: firstResult } = renderHook(() =>
      useDataQuery("clear-key", queryFn)
    );

    await waitFor(() => {
      expect(firstResult.current.data).toBe("cache-1");
    });
    expect(queryFn).toHaveBeenCalledTimes(1);

    // Invalidate specific cache key
    clearQueryCache("clear-key");

    const { result: secondResult } = renderHook(() =>
      useDataQuery("clear-key", queryFn)
    );

    await waitFor(() => {
      expect(secondResult.current.data).toBe("cache-2");
    });
    expect(queryFn).toHaveBeenCalledTimes(2);

    // Invalidate all cache
    clearQueryCache();
  });

  it("keeps active subscribers notified after clearQueryCache(key) and subsequent fetchDataQuery()", async () => {
    const initialQueryFn = vi.fn().mockResolvedValue("initial-value");

    const { result } = renderHook(() =>
      useDataQuery("persist-listener-key", initialQueryFn)
    );

    await waitFor(() => {
      expect(result.current.data).toBe("initial-value");
    });

    clearQueryCache("persist-listener-key");

    await act(async () => {
      await fetchDataQuery("persist-listener-key", async () => "updated-value");
    });

    expect(result.current.data).toBe("updated-value");
  });

  it("updates multiple hook instances with the same queryKey when one refetches", async () => {
    const queryFn = vi
      .fn()
      .mockResolvedValueOnce("initial-data")
      .mockResolvedValueOnce("updated-data");

    const { result: hookA } = renderHook(() =>
      useDataQuery("shared-key", queryFn)
    );
    const { result: hookB } = renderHook(() =>
      useDataQuery("shared-key", queryFn)
    );

    await waitFor(() => {
      expect(hookA.current.data).toBe("initial-data");
      expect(hookB.current.data).toBe("initial-data");
    });
    expect(queryFn).toHaveBeenCalledTimes(1);

    await act(async () => {
      await hookA.current.refetch();
    });

    expect(hookA.current.data).toBe("updated-data");
    expect(hookB.current.data).toBe("updated-data");
    expect(queryFn).toHaveBeenCalledTimes(2);
  });

  it("evicts oldest entries when cache size exceeds limit", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    let currentTime = 1000;
    vi.spyOn(Date, "now").mockImplementation(() => currentTime);

    // Populate 200 entries
    for (let i = 0; i < 200; i++) {
      currentTime += 10;
      await fetchDataQuery(`key-${i}`, async () => `val-${i}`);
    }

    // Key 0 was fetched at time 1010, Key 199 at 3000
    // Fetching 201st entry should evict key-0
    currentTime += 10;
    await fetchDataQuery("key-200", async () => "val-200");

    const reFetchKey0 = vi.fn().mockResolvedValue("new-val-0");
    await fetchDataQuery("key-0", reFetchKey0);
    // Since key-0 was evicted, reFetchKey0 should have been called
    expect(reFetchKey0).toHaveBeenCalledTimes(1);

    // key-200 should still be cached
    const reFetchKey200 = vi.fn().mockResolvedValue("new-val-200");
    const val200 = await fetchDataQuery("key-200", reFetchKey200);
    expect(val200).toBe("val-200");
    expect(reFetchKey200).not.toHaveBeenCalled();
  });

  it("refreshes LRU position when overwriting an existing key and evicts the next oldest entry", async () => {
    // Populate MAX_CACHE_SIZE (200) entries: key-0 .. key-199
    for (let i = 0; i < 200; i++) {
      await fetchDataQuery(`lru-key-${i}`, async () => `val-${i}`);
    }

    // Overwrite existing lru-key-0 (ttl: 0 forces a write through setCacheEntry)
    await fetchDataQuery("lru-key-0", async () => "updated-val-0", { ttl: 0 });

    // Insert 201st entry; lru-key-1 should be evicted while lru-key-0 stays cached
    await fetchDataQuery("lru-key-200", async () => "val-200");

    const reFetchKey0 = vi.fn().mockResolvedValue("refetched-0");
    const cachedKey0 = await fetchDataQuery("lru-key-0", reFetchKey0);
    expect(cachedKey0).toBe("updated-val-0");
    expect(reFetchKey0).not.toHaveBeenCalled();

    const reFetchKey1 = vi.fn().mockResolvedValue("refetched-1");
    const fetchedKey1 = await fetchDataQuery("lru-key-1", reFetchKey1);
    expect(fetchedKey1).toBe("refetched-1");
    expect(reFetchKey1).toHaveBeenCalledTimes(1);
  });

  it("handles dynamic queryKey changes cleanly for uncached and cached keys", async () => {
    const queryFn = vi.fn().mockImplementation(async (key: string) => {
      return `data-for-${key}`;
    });

    const { result, rerender } = renderHook(
      ({ key }: { key: string }) => useDataQuery(key, () => queryFn(key)),
      { initialProps: { key: "pokemon:1" } }
    );

    expect(result.current.isLoading).toBe(true);
    await waitFor(() => {
      expect(result.current.data).toBe("data-for-pokemon:1");
      expect(result.current.isLoading).toBe(false);
    });

    // Switch to a new uncached key
    rerender({ key: "pokemon:2" });
    expect(result.current.isLoading).toBe(true);
    expect(result.current.data).toBeUndefined();

    await waitFor(() => {
      expect(result.current.data).toBe("data-for-pokemon:2");
      expect(result.current.isLoading).toBe(false);
    });
    expect(queryFn).toHaveBeenCalledTimes(2);

    // Switch back to the already-cached first key
    rerender({ key: "pokemon:1" });
    expect(result.current.isLoading).toBe(false);
    expect(result.current.data).toBe("data-for-pokemon:1");
    expect(queryFn).toHaveBeenCalledTimes(2);
  });

  it("handles toggling enabled from false to true and back to false", async () => {
    const queryFn = vi.fn().mockResolvedValue("toggled-data");

    const { result, rerender } = renderHook(
      ({ enabled }: { enabled: boolean }) =>
        useDataQuery("toggle-key", queryFn, { enabled }),
      { initialProps: { enabled: false } }
    );

    expect(result.current.isLoading).toBe(false);
    expect(result.current.data).toBeUndefined();
    expect(queryFn).not.toHaveBeenCalled();

    // Enable the query
    rerender({ enabled: true });
    expect(result.current.isLoading).toBe(true);

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
      expect(result.current.data).toBe("toggled-data");
    });
    expect(queryFn).toHaveBeenCalledTimes(1);

    // Disable the query again
    rerender({ enabled: false });
    expect(result.current.isLoading).toBe(false);
    expect(result.current.data).toBeUndefined();
  });

  it("does not update state when unmounted during refetch()", async () => {
    let resolveRefetch!: (val: string) => void;
    const queryFn = vi
      .fn<() => Promise<string>>()
      .mockResolvedValueOnce("initial")
      .mockImplementationOnce(
        () =>
          new Promise<string>((resolve) => {
            resolveRefetch = resolve;
          })
      );

    const consoleErrorSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);

    const { result, unmount } = renderHook(() =>
      useDataQuery("unmount-refetch-key", queryFn)
    );

    await waitFor(() => {
      expect(result.current.data).toBe("initial");
    });

    let refetchPromise!: Promise<string>;
    act(() => {
      refetchPromise = result.current.refetch();
    });

    // Unmount before refetch resolves
    unmount();

    resolveRefetch("resolved-after-unmount");
    await expect(refetchPromise).resolves.toBe("resolved-after-unmount");
    expect(consoleErrorSpy).not.toHaveBeenCalled();
  });

  it("ignores stale in-flight refetch() response after queryKey changes", async () => {
    let resolveStaleRefetch!: (val: string) => void;
    let firstKeyCalls = 0;

    const queryFn = vi
      .fn<(key: string) => Promise<string>>()
      .mockImplementation((key: string) => {
        if (key === "pokemon:1") {
          firstKeyCalls += 1;
          if (firstKeyCalls === 1) {
            return Promise.resolve("initial-pokemon-1");
          }
          return new Promise<string>((resolve) => {
            resolveStaleRefetch = resolve;
          });
        }
        return Promise.resolve("data-pokemon-2");
      });

    const { result, rerender } = renderHook(
      ({ key }: { key: string }) => useDataQuery(key, () => queryFn(key)),
      { initialProps: { key: "pokemon:1" } }
    );

    await waitFor(() => {
      expect(result.current.data).toBe("initial-pokemon-1");
      expect(result.current.isLoading).toBe(false);
    });

    // Start an in-flight refetch on pokemon:1
    let refetchPromise!: Promise<string>;
    act(() => {
      refetchPromise = result.current.refetch();
    });

    // Switch queryKey before refetch resolves
    rerender({ key: "pokemon:2" });

    await waitFor(() => {
      expect(result.current.data).toBe("data-pokemon-2");
      expect(result.current.isLoading).toBe(false);
    });

    // Resolve the stale refetch from pokemon:1
    await act(async () => {
      resolveStaleRefetch("stale-refetch-pokemon-1");
      await expect(refetchPromise).resolves.toBe("stale-refetch-pokemon-1");
    });

    // State must remain the data for pokemon:2
    expect(result.current.data).toBe("data-pokemon-2");
    expect(result.current.isLoading).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it("invalidates only matching keys on clearQueryCacheByPrefix()", async () => {
    await fetchDataQuery("pokemon:1", async () => "bulbasaur");
    await fetchDataQuery("pokemon:2", async () => "ivysaur");
    await fetchDataQuery("moves:1", async () => "tackle");

    clearQueryCacheByPrefix("pokemon:");

    const refetchPokemon1 = vi.fn().mockResolvedValue("bulbasaur-fresh");
    const refetchPokemon2 = vi.fn().mockResolvedValue("ivysaur-fresh");
    const refetchMoves1 = vi.fn().mockResolvedValue("tackle-fresh");

    await expect(fetchDataQuery("pokemon:1", refetchPokemon1)).resolves.toBe(
      "bulbasaur-fresh"
    );
    await expect(fetchDataQuery("pokemon:2", refetchPokemon2)).resolves.toBe(
      "ivysaur-fresh"
    );
    await expect(fetchDataQuery("moves:1", refetchMoves1)).resolves.toBe(
      "tackle"
    );

    expect(refetchPokemon1).toHaveBeenCalledTimes(1);
    expect(refetchPokemon2).toHaveBeenCalledTimes(1);
    expect(refetchMoves1).not.toHaveBeenCalled();
  });
});
