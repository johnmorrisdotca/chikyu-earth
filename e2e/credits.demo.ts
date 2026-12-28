// The credits: every page of the demo shows where its pictures and numbers come from, and a link to every credit, without opening a menu. The family pages carry them in the footer, the bare pages made for an iframe
// in the top corner (the globe) or under the list (the passes). On a phone none of it runs off the side or sits on a control.
import { expect, test, type Page } from "@playwright/test";

const NOTICE = "https://github.com/johnmorrisdotca/chikyu-earth/blob/main/NOTICE.md";
const PAGES = ["", "kids.html", "passes.html"];
const FLAT_FRAMES = ["embed.html", "embed.html?look=thick&graticule=1&center=10,30", "passes-embed.html", "passes-embed.html?lat=51.5&lon=-0.12&sat=all"];

/** The link's box is on the page, and the page is no wider than the screen. */
async function fits(page: Page, selector: string): Promise<void> {
  const box = (await page.locator(selector).first().boundingBox())!;
  const size = page.viewportSize()!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(size.width + 1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(size.width + 1);
}

/** The globe frame has no button, field or other link for the corner credit to sit on, and the passes frame's credit comes after its list, never on top of it. */
async function coversNothing(page: Page, path: string): Promise<void> {
  if (path.startsWith("embed")) {
    expect(await page.locator("button, input, select, a:not([data-testid=frame-credit])").count()).toBe(0);
    return;
  }
  const credit = (await page.getByTestId("frame-credit").boundingBox())!;
  const list = (await page.locator("chikyu-passes").boundingBox())!;
  expect(credit.y).toBeGreaterThanOrEqual(list.y + list.height - 1);
}

for (const lang of ["en", "ja"] as const) {
  test(`the home page in ${lang} offers all four audience links below the globe controls`, async ({ page }) => {
    await page.goto(`/chikyu-earth/?lang=${lang}`);
    await expect(page.locator("kazoku-view-controls .bar")).toBeVisible();
    const nav = page.getByRole("navigation", { name: lang === "ja" ? "地球儀でできること" : "Explore Chikyu Earth" });
    const link = (name: string) => nav.getByRole("link", { name, exact: true });
    const readers = lang === "ja"
      ? ["印刷用シートで昼と夜を学ぶ", "今いる場所で次にISSが見える時刻を調べる", "太陽の位置と軌道計算の精度を確かめる", "ウェブコンポーネントで地球儀を作る"]
      : ["Teach day and night with printable sheets", "Find the next ISS pass over your place", "Check the accuracy of the Sun and orbit models", "Build a globe with the web component"];
    const docs = lang === "ja" ? "docs/ja/guides" : "docs/guides";
    const destinations = ["kids.html?kind=daynight", "passes.html", `${docs}/accuracy.html`, `${docs}/getting-started.html`];
    await expect(nav.getByRole("link")).toHaveCount(4);
    for (const [index, name] of readers.entries()) {
      await expect(link(name)).toHaveAttribute("href", destinations[index]!);
      await link(name).scrollIntoViewIfNeeded();
      await expect(link(name)).toBeInViewport();
    }
    const links = (await nav.boundingBox())!;
    const controls = (await page.locator("kazoku-view-controls").boundingBox())!;
    expect(links.y).toBeGreaterThanOrEqual(controls.y + controls.height);
  });

  for (const path of PAGES) {
    test(`${path || "the home page"} in ${lang} shows its sources and a link to every credit in the footer`, async ({ page }) => {
      await page.goto(`/chikyu-earth/${path}${path.includes("?") ? "&" : "?"}lang=${lang}`);
      const footer = page.locator("footer.fam-foot");
      await expect(footer.locator('[data-say="foot"]')).toContainText(lang === "ja" ? "Natural Earth、地球の画像はNASA" : "country outlines from Natural Earth, Earth pictures from NASA");
      await expect(footer).toContainText(lang === "ja" ? "投影: d3-geo" : "Projection: d3-geo");
      const all = footer.locator(`a[href="${NOTICE}"]`);
      await expect(all).toBeVisible();
      await expect(all).toContainText(lang === "ja" ? "クレジット" : "credits");
      await all.scrollIntoViewIfNeeded();
      await fits(page, `footer a[href="${NOTICE}"]`);
    });
  }
  for (const path of FLAT_FRAMES) {
    test(`${path} in ${lang} names its sources and links every credit`, async ({ page }) => {
      await page.goto(`/chikyu-earth/${path}${path.includes("?") ? "&" : "?"}lang=${lang}`);
      // the page is ready when the globe is drawn or the list of passes is made: only then is the credit where it will stay
      await expect(page.locator("body[data-ready=true]")).toHaveCount(1);
      const credit = page.getByTestId("frame-credit");
      await expect(credit).toBeVisible();
      await expect(credit).toHaveAttribute("href", NOTICE);
      if (path.startsWith("embed")) await expect(credit).toContainText(lang === "ja" ? "輪郭：Natural Earth" : "Outlines: Natural Earth");
      else await expect(credit).toContainText(lang === "ja" ? "出典" : "Every credit");
      if (path.startsWith("passes")) {
        await expect(page.locator("p").filter({ hasText: "d3-geo", visible: true })).toHaveCount(1);
        await expect(page.locator(`a[href="${NOTICE}"]`).filter({ visible: true })).toHaveCount(1);
      }
      await fits(page, '[data-testid="frame-credit"]');
      await coversNothing(page, path);
    });
  }
}

for (const lang of ["en", "ja"] as const) {
  for (const path of ["", "kids.html", "passes.html", "flat.html", "track.html", "builder.html", "fullscreen.html"]) {
    test(`${path || "the home page"} in ${lang} writes its credits once, with a link to every credit`, async ({ page }) => {
      await page.goto(`/chikyu-earth/${path}?lang=${lang}`);
      // the family's footer has them; the full screen, which has no footer, has its own line
      await expect(page.locator("p").filter({ hasText: "d3-geo", visible: true })).toHaveCount(1);
      const link = page.locator(path === "fullscreen.html" ? "kazoku-page-credits a" : `a[href="${NOTICE}"]`).filter({ visible: true });
      await expect(link).toHaveCount(1);
      await expect(link).toHaveAttribute("href", NOTICE);
    });
  }
}

// MODULES-1827: a quick double tap on a button zooms an iPhone's page unless the page asks for presses only; the page frame (kazoku-ui 0.54.5) sets `touch-action: manipulation` on the document.
for (const path of PAGES) {
  test(`the ${path || "globe"} page asks for presses, not zooms, on a double tap`, async ({ page }) => {
    await page.goto(`/chikyu-earth/${path}`);
    await expect(page.locator("footer.fam-foot")).toBeVisible();
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).touchAction)).toBe("manipulation");
  });
}
