import { expect, type Page } from "@playwright/test";

const pageErrorsMap = new WeakMap<Page, string[]>();
const consoleErrorsMap = new WeakMap<Page, string[]>();

export function attachErrorListeners(page: Page) {
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  pageErrorsMap.set(page, pageErrors);
  consoleErrorsMap.set(page, consoleErrors);

  page.on("pageerror", (err) => {
    pageErrors.push(err.message);
  });

  page.on("console", (msg) => {
    if (msg.type() === "error") {
      consoleErrors.push(msg.text());
    }
  });
}

export async function stubNetworkError(
  page: Page,
  urlPattern = "**/data/pokedex-summary.json",
  status = 500
) {
  await page.route(urlPattern, async (route) => {
    await route.fulfill({
      status,
      body: status === 500 ? "Internal Server Error" : "Network Error",
    });
  });
}

export function getPageErrors(page: Page): string[] {
  return pageErrorsMap.get(page) ?? [];
}

export function getConsoleErrors(page: Page): string[] {
  return consoleErrorsMap.get(page) ?? [];
}

export function assertNoRuntimeErrors(
  page: Page,
  options: { allowConsoleErrors?: RegExp[] } = {}
) {
  expect(getPageErrors(page)).toEqual([]);
  const allow = options.allowConsoleErrors ?? [];
  const unexpectedConsoleErrors = getConsoleErrors(page).filter(
    (msg) => !allow.some((pattern) => pattern.test(msg))
  );
  expect(unexpectedConsoleErrors).toEqual([]);
}

export async function assertNoHorizontalOverflow(page: Page) {
  const hasOverflow = await page.evaluate(() => {
    return (
      document.documentElement.scrollWidth >
      document.documentElement.clientWidth
    );
  });
  expect(hasOverflow).toBe(false);
}
