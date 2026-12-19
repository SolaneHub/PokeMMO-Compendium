import fc from "fast-check";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  clearQueryCache,
  fetchDataQuery,
  MAX_CACHE_ENTRIES,
} from "@/hooks/useDataQuery";

interface Deferred<T> {
  promise: Promise<T>;
  resolve: (value: T) => void;
  reject: (reason: Error) => void;
}

function createDeferred<T>(): Deferred<T> {
  let resolve!: (value: T) => void;
  let reject!: (reason: Error) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = (reason: Error) => rej(reason);
  });
  return { promise, resolve, reject };
}

type CacheCommand =
  | { type: "FETCH_OK"; keyIdx: number; value: number }
  | { type: "FETCH_ERR"; keyIdx: number; errId: number }
  | { type: "FETCH_PARALLEL"; keyIdx: number; value: number; count: number }
  | { type: "CLEAR_KEY"; keyIdx: number }
  | { type: "CLEAR_ALL" }
  | { type: "ADVANCE_TIME"; ms: number };

const KEY_POOL_SIZE = MAX_CACHE_ENTRIES + 40;

const cacheCommandArb: fc.Arbitrary<CacheCommand> = fc.oneof(
  {
    weight: 5,
    arbitrary: fc.record({
      type: fc.constant("FETCH_OK" as const),
      keyIdx: fc.integer({ min: 0, max: KEY_POOL_SIZE - 1 }),
      value: fc.integer(),
    }),
  },
  {
    weight: 2,
    arbitrary: fc.record({
      type: fc.constant("FETCH_ERR" as const),
      keyIdx: fc.integer({ min: 0, max: KEY_POOL_SIZE - 1 }),
      errId: fc.nat(1000),
    }),
  },
  {
    weight: 2,
    arbitrary: fc.record({
      type: fc.constant("FETCH_PARALLEL" as const),
      keyIdx: fc.integer({ min: 0, max: KEY_POOL_SIZE - 1 }),
      value: fc.integer(),
      count: fc.integer({ min: 2, max: 6 }),
    }),
  },
  {
    weight: 1,
    arbitrary: fc.record({
      type: fc.constant("CLEAR_KEY" as const),
      keyIdx: fc.integer({ min: 0, max: KEY_POOL_SIZE - 1 }),
    }),
  },
  {
    weight: 1,
    arbitrary: fc.constant({ type: "CLEAR_ALL" as const }),
  },
  {
    weight: 1,
    arbitrary: fc.record({
      type: fc.constant("ADVANCE_TIME" as const),
      ms: fc.integer({ min: 0, max: 1500 }),
    }),
  }
);

describe("useDataQuery Cache & In-Flight Fuzzer", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00.000Z"));
    clearQueryCache();
  });

  afterEach(() => {
    clearQueryCache();
    vi.useRealTimers();
  });

  it("deduplicates N concurrent in-flight calls on the same key (both resolve and reject)", async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.string({ minLength: 1, maxLength: 24 }),
        fc.integer({ min: 2, max: 15 }),
        fc.integer(),
        fc.boolean(),
        async (key, concurrency, payload, shouldReject) => {
          clearQueryCache();

          const deferred = createDeferred<number>();
          let invocations = 0;
          const queryFn = () => {
            invocations += 1;
            return deferred.promise;
          };

          const promises = Array.from({ length: concurrency }, () =>
            fetchDataQuery(key, queryFn)
          );

          // All concurrent callers must reuse the single in-flight request
          expect(invocations).toBe(1);

          if (shouldReject) {
            const expectedError = new Error(`boom-${payload}`);
            deferred.reject(expectedError);

            const results = await Promise.allSettled(promises);
            for (const result of results) {
              expect(result.status).toBe("rejected");
              if (result.status === "rejected") {
                expect(result.reason).toBe(expectedError);
              }
            }

            // Rejected promise must NOT remain stuck in inflight or cache
            const retryValue = payload + 1;
            const retried = await fetchDataQuery(key, async () => {
              invocations += 1;
              return retryValue;
            });
            expect(invocations).toBe(2);
            expect(retried).toBe(retryValue);
          } else {
            deferred.resolve(payload);

            const results = await Promise.all(promises);
            for (const value of results) {
              expect(value).toBe(payload);
            }

            // Subsequent call must hit cache without re-invoking queryFn
            const cached = await fetchDataQuery(key, async () => {
              invocations += 1;
              return payload + 999;
            });
            expect(invocations).toBe(1);
            expect(cached).toBe(payload);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  it("enforces MAX_CACHE_ENTRIES LRU capacity and refreshes recency on cache hits", async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 1, max: 35 }),
        fc.uniqueArray(fc.integer({ min: 0, max: MAX_CACHE_ENTRIES - 1 }), {
          minLength: 1,
          maxLength: 25,
        }),
        async (overflowCount, rawRefreshIndices) => {
          clearQueryCache();

          const model = new Map<string, number>();
          const touchModel = (key: string): number | undefined => {
            const val = model.get(key);
            if (val === undefined) return undefined;
            model.delete(key);
            model.set(key, val);
            return val;
          };
          const setModel = (key: string, val: number) => {
            if (model.has(key)) model.delete(key);
            model.set(key, val);
            while (model.size > MAX_CACHE_ENTRIES) {
              const oldest = model.keys().next().value;
              if (oldest === undefined) break;
              model.delete(oldest);
            }
          };

          // 1. Fill cache to exact capacity
          for (let i = 0; i < MAX_CACHE_ENTRIES; i++) {
            const key = `k-${i}`;
            const val = await fetchDataQuery(key, async () => i);
            expect(val).toBe(i);
            setModel(key, i);
          }
          expect(model.size).toBe(MAX_CACHE_ENTRIES);

          // 2. Access a random subset of keys (hits must refresh LRU recency)
          for (const idx of rawRefreshIndices) {
            const key = `k-${idx}`;
            let called = false;
            const val = await fetchDataQuery(key, async () => {
              called = true;
              return -1;
            });
            expect(called).toBe(false);
            expect(val).toBe(idx);
            touchModel(key);
          }

          // 3. Insert overflowCount new keys to trigger LRU eviction
          const totalKeys = MAX_CACHE_ENTRIES + overflowCount;
          for (let i = MAX_CACHE_ENTRIES; i < totalKeys; i++) {
            const key = `k-${i}`;
            const val = await fetchDataQuery(key, async () => i);
            expect(val).toBe(i);
            setModel(key, i);
          }
          expect(model.size).toBe(MAX_CACHE_ENTRIES);

          // 4. Every key predicted alive by the LRU model must be a cache HIT
          //    (checking hits first never causes additional evictions)
          for (const [key, expectedVal] of [...model.entries()]) {
            let called = false;
            const actual = await fetchDataQuery(key, async () => {
              called = true;
              return -999;
            });
            expect(called).toBe(false);
            expect(actual).toBe(expectedVal);
          }

          // 5. Every key predicted evicted by the LRU model must be a cache MISS
          const evictedKeys: string[] = [];
          for (let i = 0; i < totalKeys; i++) {
            const key = `k-${i}`;
            if (!model.has(key)) evictedKeys.push(key);
          }
          expect(evictedKeys.length).toBe(overflowCount);

          for (const key of evictedKeys) {
            let called = false;
            await fetchDataQuery(key, async () => {
              called = true;
              return 42;
            });
            expect(called).toBe(true);
          }
        }
      ),
      { numRuns: 30 }
    );
  });

  it("matches reference LRU + TTL + error-cleanup model across random concurrent command sequences", async () => {
    const TTL = 1000;

    await fc.assert(
      fc.asyncProperty(
        fc.array(cacheCommandArb, { minLength: 10, maxLength: 60 }),
        async (commands) => {
          clearQueryCache();
          vi.setSystemTime(new Date("2026-01-01T00:00:00.000Z"));

          const model = new Map<string, { data: number; timestamp: number }>();

          const modelGet = (key: string) => {
            const entry = model.get(key);
            if (!entry) return undefined;
            if (Date.now() - entry.timestamp >= TTL) {
              model.delete(key);
              return undefined;
            }
            model.delete(key);
            model.set(key, entry);
            return entry;
          };

          const modelSet = (key: string, data: number) => {
            if (model.has(key)) model.delete(key);
            model.set(key, { data, timestamp: Date.now() });
            while (model.size > MAX_CACHE_ENTRIES) {
              const oldest = model.keys().next().value;
              if (oldest === undefined) break;
              model.delete(oldest);
            }
          };

          for (const cmd of commands) {
            switch (cmd.type) {
              case "ADVANCE_TIME": {
                vi.advanceTimersByTime(cmd.ms);
                break;
              }
              case "CLEAR_ALL": {
                clearQueryCache();
                model.clear();
                break;
              }
              case "CLEAR_KEY": {
                const key = `key-${cmd.keyIdx}`;
                clearQueryCache(key);
                model.delete(key);
                break;
              }
              case "FETCH_OK": {
                const key = `key-${cmd.keyIdx}`;
                const expected = modelGet(key);
                let invocations = 0;

                const result = await fetchDataQuery(
                  key,
                  async () => {
                    invocations += 1;
                    return cmd.value;
                  },
                  { ttl: TTL }
                );

                if (expected) {
                  expect(invocations).toBe(0);
                  expect(result).toBe(expected.data);
                } else {
                  expect(invocations).toBe(1);
                  expect(result).toBe(cmd.value);
                  modelSet(key, cmd.value);
                }
                break;
              }
              case "FETCH_ERR": {
                const key = `key-${cmd.keyIdx}`;
                const expected = modelGet(key);
                let invocations = 0;
                const err = new Error(`err-${cmd.errId}`);

                if (expected) {
                  const result = await fetchDataQuery(
                    key,
                    async () => {
                      invocations += 1;
                      throw err;
                    },
                    { ttl: TTL }
                  );
                  expect(invocations).toBe(0);
                  expect(result).toBe(expected.data);
                } else {
                  await expect(
                    fetchDataQuery(
                      key,
                      async () => {
                        invocations += 1;
                        throw err;
                      },
                      { ttl: TTL }
                    )
                  ).rejects.toBe(err);
                  expect(invocations).toBe(1);
                  // After rejection, retry must invoke queryFn again (not stuck in inflight/cache)
                  let retryInvocations = 0;
                  const recoveryVal = await fetchDataQuery(
                    key,
                    async () => {
                      retryInvocations += 1;
                      return cmd.errId;
                    },
                    { ttl: TTL }
                  );
                  expect(retryInvocations).toBe(1);
                  expect(recoveryVal).toBe(cmd.errId);
                  modelSet(key, cmd.errId);
                }
                break;
              }
              case "FETCH_PARALLEL": {
                const key = `key-${cmd.keyIdx}`;
                const expected = modelGet(key);
                const deferred = createDeferred<number>();
                let invocations = 0;

                const calls = Array.from({ length: cmd.count }, () =>
                  fetchDataQuery(
                    key,
                    () => {
                      invocations += 1;
                      return deferred.promise;
                    },
                    { ttl: TTL }
                  )
                );

                if (expected) {
                  const results = await Promise.all(calls);
                  expect(invocations).toBe(0);
                  for (const value of results) {
                    expect(value).toBe(expected.data);
                  }
                } else {
                  expect(invocations).toBe(1);
                  deferred.resolve(cmd.value);
                  const results = await Promise.all(calls);
                  for (const value of results) {
                    expect(value).toBe(cmd.value);
                  }
                  modelSet(key, cmd.value);
                }
                break;
              }
            }

            // Capacity invariant always holds
            expect(model.size).toBeLessThanOrEqual(MAX_CACHE_ENTRIES);
          }
        }
      ),
      { numRuns: 60 }
    );
  });

  it("expires cached entries strictly when elapsed time >= ttl", async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.string({ minLength: 1, maxLength: 16 }),
        fc.integer({ min: 1, max: 10_000 }),
        fc.integer({ min: 0, max: 20_000 }),
        fc.integer(),
        fc.integer(),
        async (key, ttl, elapsedMs, firstValue, secondValue) => {
          clearQueryCache();
          vi.setSystemTime(new Date("2026-01-01T00:00:00.000Z"));

          let calls = 0;
          const v1 = await fetchDataQuery(
            key,
            async () => {
              calls += 1;
              return firstValue;
            },
            { ttl }
          );
          expect(calls).toBe(1);
          expect(v1).toBe(firstValue);

          vi.advanceTimersByTime(elapsedMs);

          const v2 = await fetchDataQuery(
            key,
            async () => {
              calls += 1;
              return secondValue;
            },
            { ttl }
          );

          if (elapsedMs >= ttl) {
            expect(calls).toBe(2);
            expect(v2).toBe(secondValue);
          } else {
            expect(calls).toBe(1);
            expect(v2).toBe(firstValue);
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});
