// The plates' edges, the volcanoes and the bridges on the demo's globe.
import { expect, test, type Page } from "@playwright/test";

const open = async (page: Page, query: string): Promise<string[]> => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(`/chikyu-earth/?${query}`);
  await page.waitForFunction(() => Reflect.get(globalThis, "chikyuMarkers"));
  return errors;
};
const names = (page: Page) => page.locator("chikyu-earth").locator(".cm-label:not([hidden])");
/** Presses the middle of the globe, which `center` in the address puts over a place. */
const pressMiddle = async (page: Page): Promise<void> => {
  await page.locator("#globe").scrollIntoViewIfNeeded();
  const box = (await page.locator("chikyu-earth").boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
};

test("plate edges tell which plate goes under where a line is pressed, with their credit, and go away again", async ({ page }) => {
  // over the trench off Peru
  const errors = await open(page, "center=-81.4,-8&hide=Cities,Stadiums");
  const button = page.locator("#plates");
  await expect(page.locator("#plates-credit")).toBeHidden();
  await button.click();
  await expect(button).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("chikyu-earth .ca-canvas")).toHaveCount(1);
  await expect(page.locator("#plates-credit")).toContainText("Hugo Ahlenius, Nordpil (ODC-By 1.0)");
  await expect.poll(() => page.evaluate(() => new URLSearchParams(location.search).get("plates"))).toBe("1");
  await pressMiddle(page);
  await expect(page.locator("#picked")).toHaveText("The Nazca Plate goes under the South American Plate here.");
  await button.click();
  await expect(page.locator("chikyu-earth .ca-canvas")).toHaveCount(0);
  await expect(page.locator("#plates-credit")).toBeHidden();
  expect(errors).toEqual([]);
});

test("with the time zones on too, a press tells the time once and the plates stay on top", async ({ page }) => {
  await open(page, "center=-81.4,-8&hide=Cities,Stadiums&plates=1&zones=1");
  await expect(page.locator("chikyu-earth .ca-canvas")).toHaveCount(2);
  await pressMiddle(page);
  await expect(page.locator("#picked")).toHaveText(/\(UTC−5\)/);
});

test("plate edges in the address open in Japanese", async ({ page }) => {
  await open(page, "center=-81.4,-8&hide=Cities,Stadiums&plates=1&lang=ja");
  await expect(page.locator("#plates-credit")).toContainText("プレートの境界: Peter Bird");
  await pressMiddle(page);
  await expect(page.locator("#picked")).toHaveText("ここでは、ナスカプレートが南アメリカプレートの下に沈み込んでいます。");
});

test("volcanoes and bridges are off until asked for, the best known first, with their figures and credit", async ({ page }) => {
  const errors = await open(page, "center=138,36&hide=Cities,Stadiums");
  await page.locator('#places [data-group="Volcanoes"]').click();
  await expect(names(page).filter({ hasText: "Mount Fuji" })).toHaveAttribute("aria-label", "Mount Fuji (volcano, 3,777 m)");
  await expect(page.locator("#ports-credit")).toHaveText("Volcanoes: Wikidata (CC0).");
  await page.locator('#places [data-group="Volcanoes"]').click();
  await page.locator('#places [data-group="Bridges"]').click();
  await expect(names(page).filter({ hasText: "Akashi" })).toHaveAttribute("aria-label", "Akashi Kaikyō Bridge (longest span 1,991 m, 3,911 m long)");
  await expect(names(page).filter({ hasText: "Mount Fuji" })).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => new URLSearchParams(location.search).get("show"))).toBe("Bridges");
  expect(errors).toEqual([]);
});
