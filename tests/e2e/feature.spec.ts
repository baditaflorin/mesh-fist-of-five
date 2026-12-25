import { expect, test, type Page } from "@playwright/test";
import { openTwoPeers } from "@baditaflorin/mesh-common/testing";
import { readFileSync } from "node:fs";

const pkg = JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8")) as {
  name: string;
};
const storagePrefix = pkg.name;

const count = (page: Page, value: number) =>
  page
    .locator(".fistoffive-bar-col")
    .nth(value - 1)
    .locator(".fistoffive-bar-count");
const vote = (page: Page, value: number) =>
  page
    .locator(".fistoffive-cell")
    .nth(value - 1)
    .click();

async function connectBoth(a: Page, b: Page): Promise<void> {
  await a.getByRole("button", { name: /connect/i }).click();
  await b.getByRole("button", { name: /connect/i }).click();
  await expect(a.getByText("0 / 2 voted")).toBeVisible();
  await expect(b.getByText("0 / 2 voted")).toBeVisible();
}

/**
 * The advertised core action: "Everyone shows 1–5 at the same time."
 *
 * Votes live in a shared `Y.Map<peerId, {value, ts}>` named "votes". While one
 * of the two phones has not voted, neither page may show a vote, only how many
 * have voted. The last vote opens the chart on both.
 */
test("votes stay hidden until both peers have voted, then appear on both", async ({
  browser,
  baseURL,
}) => {
  const { a, b, cleanup } = await openTwoPeers(browser, baseURL ?? "", { storagePrefix });
  try {
    await connectBoth(a, b);

    await vote(a, 4);
    await expect(a.locator(".fistoffive-cell-mine")).toHaveText("4");
    await expect(b.getByText("1 / 2 voted")).toBeVisible();
    await expect(a.locator(".fistoffive-chart")).toHaveCount(0);
    await expect(b.locator(".fistoffive-chart")).toHaveCount(0);

    await vote(b, 2);
    for (const page of [a, b]) {
      for (const value of [1, 2, 3, 4, 5]) {
        await expect(count(page, value)).toHaveText(value === 2 || value === 4 ? "1" : "0");
      }
    }
  } finally {
    await cleanup();
  }
});

/** Somebody who does not vote must not block the room: anyone can tap Show. */
test("Show opens the votes on both peers before everyone has voted", async ({
  browser,
  baseURL,
}) => {
  const { a, b, cleanup } = await openTwoPeers(browser, baseURL ?? "", { storagePrefix });
  try {
    await connectBoth(a, b);
    await expect(b.getByRole("button", { name: "Show" })).toBeDisabled();
    await vote(a, 5);
    await b.getByRole("button", { name: "Show" }).click();
    await expect(count(a, 5)).toHaveText("1");
    await expect(count(b, 5)).toHaveText("1");
  } finally {
    await cleanup();
  }
});

/**
 * "Reset round" is permissive — anyone in the room can press it and the shared
 * map is cleared for EVERYONE. Fails if Reset only changed local state.
 */
test("Reset round pressed by peer B starts a new hidden round on peer A", async ({
  browser,
  baseURL,
}) => {
  const { a, b, cleanup } = await openTwoPeers(browser, baseURL ?? "", { storagePrefix });
  try {
    await connectBoth(a, b);
    await vote(a, 5);
    await vote(b, 3);
    await expect(count(a, 5)).toHaveText("1");
    await expect(count(a, 3)).toHaveText("1");

    await b.getByRole("button", { name: /reset round/i }).click();
    await expect(a.getByText("0 / 2 voted")).toBeVisible();
    await expect(a.locator(".fistoffive-chart")).toHaveCount(0);
    await expect(a.locator(".fistoffive-cell-mine")).toHaveCount(0);
  } finally {
    await cleanup();
  }
});
