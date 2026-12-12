import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  clearQueryCache,
  fetchDataQuery,
  MAX_CACHE_ENTRIES,
  useDataQuery,
} from "./useDataQuery";

describe("useDataQuery", () => {
  beforeEach(() => {
    clearQueryCache();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    clearQueryCache();
  });

  it("fetches data and serves subsequent mounts from cache", async () => {
    const queryFn = vi.fn().mockResolvedValue({ id: 1, name: "Pikachu" });

    const { result: first } = renderHook(() =>
      useDataQuery("pokemon:1", queryFn)
    );
    expect(first.current.isLoading).toBe(true);
    await waitFor(() => expect(first.current.isLoading).toBe(false));
    expect(first.current.data).toEqual({ id: 1, name: "Pikachu" });

    const { result: second } = renderHook(() =>
      useDataQuery("pokemon:1", queryFn)
    );
    expect(second.current.isLoading).toBe(false);
    expect(second.current.data).toEqual({ id: 1, name: "Pikachu" });
    expect(queryFn).toHaveBeenCalledTimes(1);
  });

  it("deduplicates concurrent in-flight requests", async () => {
    let resolve!: (val: string) => void;
    const queryFn = vi.fn(
      () =>
        new Promise<string>((r) => {
          resolve = r;
        })
    );

    const p1 = fetchDataQuery("shared", queryFn);
    const p2 = fetchDataQuery("shared", queryFn);
    expect(queryFn).toHaveBeenCalledTimes(1);

    resolve("value");
    expect(await Promise.all([p1, p2])).toEqual(["value", "value"]);
  });

  it("does not fetch when enabled is false", () => {
    const queryFn = vi.fn().mockResolvedValue("data");
    const { result } = renderHook(() =>
      useDataQuery("disabled", queryFn, { enabled: false })
    );
    expect(result.current.isLoading).toBe(false);
    expect(result.current.data).toBeUndefined();
    expect(queryFn).not.toHaveBeenCalled();
  });

  it("exposes fetch errors", async () => {
    const err = new Error("Network timeout");
    const queryFn = vi.fn().mockRejectedValue(err);
    const { result } = renderHook(() => useDataQuery("error-key", queryFn));

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.error).toEqual(err);
    expect(result.current.data).toBeUndefined();
  });

  it("forces a fresh fetch on refetch() and clearQueryCache()", async () => {
    const queryFn = vi
      .fn()
      .mockResolvedValueOnce("v1")
      .mockResolvedValueOnce("v2")
      .mockResolvedValueOnce("v3");

    const { result } = renderHook(() => useDataQuery("refresh-key", queryFn));
    await waitFor(() => expect(result.current.data).toBe("v1"));

    await act(async () => {
      expect(await result.current.refetch()).toBe("v2");
    });
    expect(result.current.data).toBe("v2");

    clearQueryCache("refresh-key");
    const { result: next } = renderHook(() =>
      useDataQuery("refresh-key", queryFn)
    );
    await waitFor(() => expect(next.current.data).toBe("v3"));
    expect(queryFn).toHaveBeenCalledTimes(3);
  });

  it("ignores stale responses when queryKey changes", async () => {
    let resolveFirst!: (val: string) => void;
    const queryFn = vi.fn((key: string) =>
      key === "k1"
        ? new Promise<string>((r) => {
            resolveFirst = r;
          })
        : Promise.resolve("data-k2")
    );

    const { result, rerender } = renderHook(
      ({ key }: { key: string }) => useDataQuery(key, () => queryFn(key)),
      { initialProps: { key: "k1" } }
    );

    rerender({ key: "k2" });
    await waitFor(() => expect(result.current.data).toBe("data-k2"));

    await act(async () => {
      resolveFirst("stale-k1");
    });
    expect(result.current.data).toBe("data-k2");
    expect(result.current.isLoading).toBe(false);
  });

  it("evicts the least recently used entry when exceeding MAX_CACHE_ENTRIES", async () => {
    const queryFn = vi.fn((key: string) => Promise.resolve(`value:${key}`));

    for (let i = 0; i < MAX_CACHE_ENTRIES; i++) {
      await fetchDataQuery(`key:${i}`, () => queryFn(`key:${i}`));
    }
    expect(queryFn).toHaveBeenCalledTimes(MAX_CACHE_ENTRIES);

    // Inserting one more entry should evict key:0 (oldest)
    await fetchDataQuery("key:overflow", () => queryFn("key:overflow"));
    expect(queryFn).toHaveBeenCalledTimes(MAX_CACHE_ENTRIES + 1);

    // key:1 should still be cached
    expect(await fetchDataQuery("key:1", () => queryFn("key:1"))).toBe(
      "value:key:1"
    );
    expect(queryFn).toHaveBeenCalledTimes(MAX_CACHE_ENTRIES + 1);

    // key:0 was evicted and must be fetched again
    expect(await fetchDataQuery("key:0", () => queryFn("key:0"))).toBe(
      "value:key:0"
    );
    expect(queryFn).toHaveBeenCalledTimes(MAX_CACHE_ENTRIES + 2);
  });

  it("refreshes LRU order on valid cache hit", async () => {
    const queryFn = vi.fn((key: string) => Promise.resolve(`value:${key}`));

    for (let i = 0; i < MAX_CACHE_ENTRIES; i++) {
      await fetchDataQuery(`lru:${i}`, () => queryFn(`lru:${i}`));
    }

    // Touch lru:0 so it becomes the most recently used entry
    expect(await fetchDataQuery("lru:0", () => queryFn("lru:0"))).toBe(
      "value:lru:0"
    );
    expect(queryFn).toHaveBeenCalledTimes(MAX_CACHE_ENTRIES);

    // Overflowing should now evict lru:1 instead of lru:0
    await fetchDataQuery("lru:overflow", () => queryFn("lru:overflow"));
    expect(queryFn).toHaveBeenCalledTimes(MAX_CACHE_ENTRIES + 1);

    // lru:0 should still be a cache hit
    expect(await fetchDataQuery("lru:0", () => queryFn("lru:0"))).toBe(
      "value:lru:0"
    );
    expect(queryFn).toHaveBeenCalledTimes(MAX_CACHE_ENTRIES + 1);

    // lru:1 was evicted and must be refetched
    expect(await fetchDataQuery("lru:1", () => queryFn("lru:1"))).toBe(
      "value:lru:1"
    );
    expect(queryFn).toHaveBeenCalledTimes(MAX_CACHE_ENTRIES + 2);
  });
});
