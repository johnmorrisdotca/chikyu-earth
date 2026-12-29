import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { EARTH, NOON, statsOf } from "./gl.ts";

const base = "/chikyu-earth/";
const passesAt = "2026-11-10T00:00Z";
const globe = { name: "line globe", path: "?center=10,20", ready: "#globe chikyu-earth svg" };
const realistic = { name: "realistic Earth", path: `?look=realistic&time=${NOON}&center=10,20`, ready: `${EARTH}[data-state=live] canvas` };
const passes = { name: "satellite passes", path: `passes.html?at=${passesAt}`, ready: "chikyu-passes .dome svg [data-mark='highest']" };
const sheets = { name: "printable sheets", path: "kids.html?kind=globe&view=americas", ready: "#paper-inner .kazoku-body svg" };

const pages = [
  globe,
  realistic,
  passes,
  sheets,
  { name: "code builder", path: "builder.html", ready: '#embed-panel [part="code"]' },
  { name: "flat satellite map", path: "flat.html", ready: "chikyu-flat canvas" },
  { name: "terrain and clouds", path: "surface.html", ready: "body[data-ready=true] #map" },
  { name: "embed", path: "embed.html", ready: "chikyu-earth svg", creditOnly: true },
  { name: "documentation", path: "docs/index.html", ready: "h1" },
];

test.use({ colorScheme: "light", timezoneId: "UTC" });

for (const view of pages) {
  for (const lang of ["en", "ja"]) {
    test(`${view.name} has no new axe violations in ${lang}`, async ({ page }, info) => {
      test.skip(info.project.name !== "chromium-desk", "Axe uses Chromium desktop; browser and viewport coverage is in the interaction suite.");
      await page.clock.setFixedTime(new Date(passesAt));
      const path = view.name === "documentation" && lang === "ja" ? "docs/ja/index.html" : view.path;
      await page.goto(`${base}${path}${path.includes("?") ? "&" : "?"}lang=${lang}`);
      await expect(page.locator(view.ready).first()).toBeVisible();
      if ("creditOnly" in view) await expect(page.getByTestId("frame-credit")).toHaveAttribute("lang", lang);
      else await expect(page.locator("html")).toHaveAttribute("lang", lang);
      await page.evaluate(() => document.fonts.ready);

      const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
      const findings = violations.flatMap(({ id, nodes }) => nodes.flatMap(({ target, failureSummary }) => {
        // KAZOKU-UI-180: the family light palette's muted text measures 4.46:1.
        if (id === "color-contrast" && failureSummary?.includes("foreground color: #6b6f68, background color: #f4efe4,")) return [];
        // KAZOKU-UI-183: the shared pace buttons spell out units from the visible label.
        const shadow = target[0];
        if (id === "label-content-name-mismatch" && Array.isArray(shadow) && shadow[0] === "#view-controls" && shadow[1] === ".pace") return [];
        return [{ id, target, failureSummary }];
      }));
      expect(findings).toEqual([]);
    });
  }
}

for (const [view, target, filename] of [
  [globe, "#globe", "line-globe.png"],
  [realistic, "#globe", "realistic-earth.png"],
  [passes, "chikyu-passes .dome svg", "satellite-passes.png"],
  [sheets, "#paper-inner", "printable-globe.png"],
] as const) {
  test(`${view.name} matches its screenshot`, async ({ page }, info) => {
    test.skip(process.platform !== "linux" || info.project.name !== "chromium-desk", "Baselines use the Linux Playwright image and Chromium desktop.");
    await page.clock.setFixedTime(new Date(passesAt));
    await page.goto(`${base}${view.path}${view.path.includes("?") ? "&" : "?"}lang=en`);
    await expect(page.locator(view.ready).first()).toBeVisible();
    if (view === realistic) await expect.poll(async () => (await statsOf(page)).tiers.day).toBeGreaterThan(0);
    await page.evaluate(() => document.fonts.ready);
    // The sheet prints the package version. The visual baseline should survive a version-only release.
    const mask = view === sheets ? [page.locator("#paper-inner .kazoku-meta")] : [];
    // The software GL drawing of the lit globe moves by about a hundredth of its pixels between CI machines; the 2D pictures do not.
    const tolerance = view === realistic ? { maxDiffPixelRatio: 0.02 } : {};
    await expect(page.locator(target)).toHaveScreenshot(filename, { animations: "disabled", caret: "hide", mask, maskColor: "white", ...tolerance });
  });
}
