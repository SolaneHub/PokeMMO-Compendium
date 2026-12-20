import "@testing-library/jest-dom/vitest";

import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach, vi } from "vitest";

import { clearQueryCache } from "@/hooks/useDataQuery";

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}

let originalConsoleError: typeof console.error | null = null;
let unexpectedConsoleErrors: unknown[][] = [];
let isSuppressingConsoleError = false;

function formatConsoleArg(arg: unknown): string {
  if (arg instanceof Error) {
    return arg.stack ?? arg.message;
  }
  if (typeof arg === "string") {
    return arg;
  }
  try {
    return JSON.stringify(arg);
  } catch {
    return String(arg);
  }
}

function suppressExpectedConsoleError(): void {
  isSuppressingConsoleError = true;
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

if (typeof globalThis.window !== "undefined") {
  class MockIntersectionObserver implements IntersectionObserver {
    readonly root: Element | Document | null = null;
    readonly rootMargin: string = "";
    readonly thresholds: readonly number[] = [];
    observe = vi.fn();
    unobserve = vi.fn();
    disconnect = vi.fn();
    takeRecords = vi.fn(() => []);
  }
  globalThis.window.IntersectionObserver = MockIntersectionObserver;
  globalThis.IntersectionObserver = MockIntersectionObserver;
  globalThis.window.scrollTo = vi.fn();
}

beforeEach(() => {
  unexpectedConsoleErrors = [];
  isSuppressingConsoleError = false;
  originalConsoleError = console.error;
  console.error = (...args: unknown[]) => {
    if (isSuppressingConsoleError) {
      return;
    }
    unexpectedConsoleErrors.push(args);
    originalConsoleError?.apply(console, args);
  };
});

// Automatically cleanup after each test
afterEach(() => {
  cleanup();
  clearQueryCache();

  if (originalConsoleError) {
    console.error = originalConsoleError;
    originalConsoleError = null;
  }

  const errors = unexpectedConsoleErrors;
  const suppressed = isSuppressingConsoleError;
  unexpectedConsoleErrors = [];
  isSuppressingConsoleError = false;

  if (!suppressed && errors.length > 0) {
    const formatted = errors
      .map((args) => args.map(formatConsoleArg).join(" "))
      .join("\n");
    throw new Error(
      `Unexpected console.error called ${errors.length} time(s):\n${formatted}`
    );
  }
});

// Set environment for React act()
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

export { suppressExpectedConsoleError };
