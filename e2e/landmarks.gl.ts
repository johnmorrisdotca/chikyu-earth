// The demo's landmarks: they load on a press, stand on the realistic Earth, are flown to from the list, and go away again.
import { expect, test, type Page } from "@playwright/test";
import { alive, counts, drawsAtRest, EARTH, NOON, openEarth, payForDrawing, statsOf, untilStill } from "./gl.ts";

test.describe.configure({ mode: "serial", timeout: 120_000 });

test.afterEach(async ({ page }) => {
  if (!page.isClosed()) await payForDrawing(page);
});

const standing = (page: Page): Promise<string[]> => page.locator(EARTH).evaluate((el) => (Reflect.get(el, "standing") as { state: { spots: { id: string }[] } }).state.spots.map((one) => one.id));

test("the landmarks stand up on a press, one is flown to from the list, and all go away", async ({ page }) => {
  await openEarth(page, `time=${NOON}&center=10,45`);
  await page.locator("#landmarks").click();
  await expect.poll(() => standing(page), { timeout: 60_000 }).toContain("eiffel-tower");
  expect(await standing(page), "one on the far side is not drawn").not.toContain("oriental-pearl-tower");
  await page.locator("#landmark-go").selectOption("tokyo-tower");
  await expect(page.locator("#picked")).toContainText("Tokyo Tower");
  await expect.poll(() => standing(page), { timeout: 60_000 }).toContain("tokyo-tower");
  await untilStill(page);
  const rest = await drawsAtRest(page, EARTH);
  await page.waitForTimeout(600);
  expect((await statsOf(page)).draws, "nothing is drawn once they stand still").toBe(rest);
  await page.locator(EARTH).screenshot({ path: "test-results/landmarks.png" });
  await expect(page).toHaveURL(/landmarks=1/);
  const away = async (): Promise<number> => {
    await page.locator("#landmarks").click();
    await expect.poll(() => standing(page)).toEqual([]);
    await drawsAtRest(page, EARTH);
    return alive(await counts(page), "Buffer");
  };
  const first = await away();
  await expect(page.locator("#landmark-go")).toBeHidden();
  await page.locator("#landmarks").click();
  await expect.poll(() => standing(page), { timeout: 60_000 }).toContain("tokyo-skytree");
  expect(await away(), "shown and taken away again, they leave nothing on the graphics processor").toBeLessThanOrEqual(first);
});
