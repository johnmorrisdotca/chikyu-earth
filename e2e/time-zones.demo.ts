// The time zones and the launch sites on the demo's globe.
import { expect, test, type Page } from "@playwright/test";

const open = async (page: Page, query: string): Promise<string[]> => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(`/chikyu-earth/?${query}`);
  await page.waitForFunction(() => Reflect.get(globalThis, "chikyuMarkers"));
  return errors;
};
const names = (page: Page) => page.locator("chikyu-earth").locator(".cm-label:not([hidden])");

test("time zones put the time on the cities, tell the time where the globe is pressed, and go away again", async ({ page }) => {
  const errors = await open(page, "center=139.7,36&hide=Stadiums");
  const button = page.locator("#zones");
  await expect(button).toHaveAttribute("aria-pressed", "false");
  await button.click();
  await expect(button).toHaveAttribute("aria-pressed", "true");
  await expect.poll(() => page.evaluate(() => new URLSearchParams(location.search).get("zones"))).toBe("1");
  const time = await page.evaluate(() => new Intl.DateTimeFormat("en", { timeZone: "Asia/Tokyo", hour: "numeric", minute: "2-digit" }).format(new Date()));
  await expect(names(page).filter({ hasText: "Tokyo" })).toHaveText(new RegExp(`^Tokyo ${time.slice(0, time.indexOf(":"))}:\\d\\d [AP]M$`));
  await expect(page.locator("chikyu-earth .ca-canvas")).toHaveCount(1);
  // a press in the north of the globe, gives a time and an offset and marks the place
  await page.locator("#globe").scrollIntoViewIfNeeded();
  const box = (await page.locator("chikyu-earth").boundingBox())!;
  await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.25);
  await expect(page.locator("#picked")).toHaveText(/\d:\d\d [AP]M \(UTC([+−]\d+(:\d\d)?)?\)\. (.+ (ahead of|behind) you|The same time as yours)\.$/);
  await expect.poll(() => page.evaluate(() => (Reflect.get(globalThis, "chikyuMarkers") as { get(id: string): unknown }).get("pressed") !== undefined)).toBe(true);
  await button.click();
  await expect(page.locator("chikyu-earth .ca-canvas")).toHaveCount(0);
  await expect(names(page).filter({ hasText: "Tokyo" })).toHaveText("Tokyo");
  expect(errors).toEqual([]);
});

test("time zones in the address open in Japanese", async ({ page }) => {
  await open(page, "center=139.7,36&hide=Stadiums&zones=1&lang=ja");
  await expect(page.locator("#zones")).toContainText("タイムゾーン");
  await expect(names(page).filter({ hasText: "Tokyo" })).toHaveText(/^Tokyo \d+:\d\d$/);
});

test("launch sites are off until asked for, the busiest first, with their launches and their credit", async ({ page }) => {
  const errors = await open(page, "center=-75,25&hide=Cities,Stadiums");
  await page.locator('#places [data-group="Launches"]').click();
  await expect(names(page).filter({ hasText: "Cape Canaveral" })).toHaveAttribute("aria-label", /\(\d{4} orbital launches, 1957 to \d{4}\)$/);
  await expect(names(page).filter({ hasText: "Kennedy" }), "beside a busier one").toHaveCount(0);
  await expect(page.locator("#ports-credit")).toContainText("Data from GCAT");
  await expect.poll(() => page.evaluate(() => new URLSearchParams(location.search).get("show"))).toBe("Launches");
  expect(errors).toEqual([]);
});
