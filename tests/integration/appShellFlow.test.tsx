import {
  act,
  render,
  renderHook,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  getFetchCallCount,
  resetMockDatabase,
  setupMockDatabase,
} from "@tests/harness/offlineMockHarness";
import { suppressExpectedConsoleError } from "@tests/harness/setup";
import { useState } from "react";
import {
  createMemoryRouter,
  type RouteObject,
  RouterProvider,
} from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { routes } from "@/app/router";
import ErrorBoundary from "@/components/ui/ErrorBoundary";
import { ToastProvider, useToast } from "@/context/ToastContext";
import { clearQueryCache, useDataQuery } from "@/hooks/useDataQuery";
import { usePersistentState } from "@/hooks/usePersistentState";

function createDeferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe("App Shell Integration Flows", () => {
  beforeEach(() => {
    resetMockDatabase();
    setupMockDatabase();
    localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
    resetMockDatabase();
    localStorage.clear();
  });

  describe("RouterProvider", () => {
    it("renders / without fetching pokedex-summary.json or moves.json", async () => {
      const memoryRouter = createMemoryRouter(routes, {
        initialEntries: ["/"],
      });

      render(<RouterProvider router={memoryRouter} />);

      expect(
        await screen.findByRole("heading", { name: /welcome, trainer\./iu })
      ).toBeInTheDocument();
      expect(getFetchCallCount("pokedex-summary.json")).toBe(0);
      expect(getFetchCallCount("moves.json")).toBe(0);
    });

    it("redirects unknown routes to /", async () => {
      const memoryRouter = createMemoryRouter(routes, {
        initialEntries: ["/this-route-does-not-exist"],
      });

      render(<RouterProvider router={memoryRouter} />);

      expect(
        await screen.findByRole("heading", { name: /welcome, trainer\./iu })
      ).toBeInTheDocument();
      expect(memoryRouter.state.location.pathname).toBe("/");
    });

    it("renders errorElement on route loader failure and navigates to BASE_URL on Back to Home", async () => {
      suppressExpectedConsoleError();
      const user = userEvent.setup();
      const originalLocation = globalThis.window.location;
      const assignMock = vi.fn();
      Object.defineProperty(globalThis.window, "location", {
        configurable: true,
        value: { ...originalLocation, assign: assignMock },
      });

      try {
        const [rootRoute] = routes;
        if (!rootRoute) {
          throw new Error("Expected root route to be defined");
        }
        const errorRoutes: RouteObject[] = [
          {
            element: rootRoute.element,
            errorElement: rootRoute.errorElement,
            ...(rootRoute.HydrateFallback
              ? { HydrateFallback: rootRoute.HydrateFallback }
              : {}),
            children: [
              {
                path: "/boom",
                loader: () => {
                  throw new Error("Route loader failure");
                },
                element: <div>Never rendered</div>,
              },
            ],
          },
        ];

        const memoryRouter = createMemoryRouter(errorRoutes, {
          initialEntries: ["/boom"],
        });

        render(<RouterProvider router={memoryRouter} />);

        expect(
          await screen.findByRole("heading", { name: /something went wrong/iu })
        ).toBeInTheDocument();
        expect(
          screen.getByText(/unable to load the requested page/iu)
        ).toBeInTheDocument();

        await user.click(
          screen.getByRole("button", { name: /back to home/iu })
        );
        expect(assignMock).toHaveBeenCalledWith(import.meta.env.BASE_URL);
      } finally {
        Object.defineProperty(globalThis.window, "location", {
          configurable: true,
          value: originalLocation,
        });
      }
    });
  });

  describe("ErrorBoundary", () => {
    it("displays fallback on runtime exception and recovers when Try Again is clicked", async () => {
      suppressExpectedConsoleError();
      const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {
        // Suppress expected ErrorBoundary warnings during test
      });
      const user = userEvent.setup();

      const FlakyChild = ({ shouldThrow }: { shouldThrow: boolean }) => {
        if (shouldThrow) {
          throw new Error("Boom during render");
        }
        return <div>Recovered content</div>;
      };

      const Wrapper = () => {
        const [shouldThrow, setShouldThrow] = useState(true);
        return (
          <div>
            <button type="button" onClick={() => setShouldThrow(false)}>
              Fix child
            </button>
            <ErrorBoundary>
              <FlakyChild shouldThrow={shouldThrow} />
            </ErrorBoundary>
          </div>
        );
      };

      render(<Wrapper />);

      expect(
        screen.getByRole("heading", { name: /something went wrong/iu })
      ).toBeInTheDocument();
      expect(screen.getByText(/boom during render/iu)).toBeInTheDocument();

      await user.click(screen.getByRole("button", { name: /fix child/iu }));
      await user.click(screen.getByRole("button", { name: /try again/iu }));

      expect(screen.getByText("Recovered content")).toBeInTheDocument();
      expect(
        screen.queryByRole("heading", { name: /something went wrong/iu })
      ).not.toBeInTheDocument();

      warnSpy.mockRestore();
    });
  });

  describe("ToastProvider", () => {
    it("shows a notification and removes it after duration expires", () => {
      vi.useFakeTimers();

      const Trigger = () => {
        const showToast = useToast();
        return (
          <button
            type="button"
            onClick={() => showToast("Team saved!", "success", 2000)}
          >
            Notify
          </button>
        );
      };

      render(
        <ToastProvider>
          <Trigger />
        </ToastProvider>
      );

      act(() => {
        screen.getByRole("button", { name: /notify/iu }).click();
      });

      expect(screen.getByText("Team saved!")).toBeInTheDocument();

      act(() => {
        vi.advanceTimersByTime(1999);
      });
      expect(screen.getByText("Team saved!")).toBeInTheDocument();

      act(() => {
        vi.advanceTimersByTime(1);
      });
      expect(screen.queryByText("Team saved!")).not.toBeInTheDocument();
    });
  });

  describe("useDataQuery", () => {
    beforeEach(() => {
      clearQueryCache();
    });

    it("ignores stale responses when queryKey changes", async () => {
      const firstDeferred = createDeferred<string>();
      const secondDeferred = createDeferred<string>();

      const queryFn = vi.fn((key: string) =>
        key === "key-a" ? firstDeferred.promise : secondDeferred.promise
      );

      const { result, rerender } = renderHook(
        ({ key }: { key: string }) => useDataQuery(key, () => queryFn(key)),
        { initialProps: { key: "key-a" } }
      );

      expect(result.current.isLoading).toBe(true);

      rerender({ key: "key-b" });

      await act(async () => {
        secondDeferred.resolve("fresh-data");
        await secondDeferred.promise;
      });

      expect(result.current.data).toBe("fresh-data");
      expect(result.current.isLoading).toBe(false);

      // Resolving the stale request for key-a must not overwrite key-b's state
      await act(async () => {
        firstDeferred.resolve("stale-data");
        await firstDeferred.promise;
      });

      expect(result.current.data).toBe("fresh-data");
    });

    it("supports enabled: false and manual refetch()", async () => {
      let counter = 0;
      const queryFn = vi.fn(() => {
        counter += 1;
        return Promise.resolve(`value-${counter}`);
      });

      const { result, rerender } = renderHook(
        ({ enabled }: { enabled: boolean }) =>
          useDataQuery("refetch-key", queryFn, { enabled }),
        { initialProps: { enabled: false } }
      );

      expect(result.current.isLoading).toBe(false);
      expect(result.current.data).toBeUndefined();
      expect(queryFn).not.toHaveBeenCalled();

      rerender({ enabled: true });

      await waitFor(() => {
        expect(result.current.data).toBe("value-1");
      });
      expect(queryFn).toHaveBeenCalledTimes(1);

      await act(async () => {
        await result.current.refetch();
      });

      expect(result.current.data).toBe("value-2");
      expect(queryFn).toHaveBeenCalledTimes(2);
    });
  });

  describe("usePersistentState", () => {
    it("recovers with initialValue when localStorage contains corrupted JSON and persists updates", () => {
      const storageKey = "test-persistent-key";
      localStorage.setItem(storageKey, "{not-valid-json");

      const { result, unmount } = renderHook(() =>
        usePersistentState(storageKey, { count: 0 })
      );

      expect(result.current[0]).toEqual({ count: 0 });

      act(() => {
        result.current[1]({ count: 42 });
      });

      expect(result.current[0]).toEqual({ count: 42 });
      expect(localStorage.getItem(storageKey)).toBe(
        JSON.stringify({ count: 42 })
      );

      unmount();

      // Re-mount should hydrate the persisted value
      const { result: remounted } = renderHook(() =>
        usePersistentState(storageKey, { count: 0 })
      );
      expect(remounted.current[0]).toEqual({ count: 42 });
    });
  });
});
