import { expect, test, type Locator, type Page } from "@playwright/test";
import { AURORA_URL, FORECAST_PAGE, KP_URL, type AuroraStatus } from "../src/aurora/forecast.ts";
import { COUNT_SCRIPT, untilStill } from "./gl.ts";

const WHEN = "2026-03-21T00:20:00Z";
const DAY = "2026-03-21T12:20:00Z";
const cells: [number, number, number][] = [];
for (const hemisphere of [-1, 1]) {
  for (let lat = 61; lat <= 69; lat += 1) {
    for (let lon = -14; lon <= 14; lon += 1) cells.push([lon, hemisphere * lat, 95]);
  }
}
const oval = { "Observation Time": "2026-03-20T23:40:00Z", "Forecast Time": WHEN, coordinates: cells };
const kp = [{ time_tag: "2026-03-21T00:00:00", Kp: 3.67 }];

async function mockNOAA(page: Page): Promise<{ oval: number; kp: number; fail: boolean; slow: boolean }> {
  const calls = { oval: 0, kp: 0, fail: false, slow: false };
  await page.route("https://services.swpc.noaa.gov/**", async (route) => {
    const url = route.request().url();
    if (url === AURORA_URL) {
      calls.oval += 1;
      if (calls.slow) {
        await new Promise<void>((resolve) => setTimeout(resolve, 2700));
        await route.fulfill({ json: oval }).catch(() => undefined);
      } else {
        await route.fulfill({ json: oval });
      }
    } else if (url === KP_URL) {
      calls.kp += 1;
      if (calls.fail) await route.fulfill({ status: 503 });
      else await route.fulfill({ json: kp });
    } else {
      await route.abort();
    }
  });
  return calls;
}

async function open(page: Page, look: "realistic" | "space", lat: number, extra = ""): Promise<Locator> {
  await page.addInitScript(COUNT_SCRIPT);
  await page.goto(`/chikyu-earth/?look=${look}&time=${WHEN}&speed=0&camera=ground&center=0,${lat}&${extra}`);
  const earth = page.locator(look === "realistic" ? "chikyu-earth-realistic" : "chikyu-space");
  await expect(earth).toHaveAttribute("data-state", "live", { timeout: 60_000 });
  await page.locator("kazoku-view-controls").evaluate((el) => (el as unknown as { pause(): void }).pause());
  return earth;
}

const state = (earth: Locator): Promise<AuroraStatus> =>
  earth.evaluate((el) => (Reflect.get(el, "stats") as { aurora: AuroraStatus }).aurora);

async function greenPixels(page: Page, earth: Locator): Promise<number> {
  const png = (await earth.screenshot()).toString("base64");
  return page.evaluate(async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(image, 0, 0);
    // The forecast's test band is over the centre. The attribution below it changes independently of the picture.
    const pixels = ctx.getImageData(
      Math.floor(canvas.width / 5), Math.floor(canvas.height / 5),
      Math.floor(canvas.width * 3 / 5), Math.floor(canvas.height * 3 / 5),
    ).data;
    let green = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      const [r, g, b] = [pixels[i]!, pixels[i + 1]!, pixels[i + 2]!];
      if (g > 90 && g > r + 30 && g > b + 15) green += 1;
    }
    return green;
  }, png);
}

for (const [look, lat] of [["realistic", 65], ["space", -65]] as const) {
  test(`aurora paints the ${look} night side only and is off by default`, async ({ page }) => {
    test.setTimeout(120_000);
    const calls = await mockNOAA(page);
    const earth = await open(page, look, lat);
    await untilStill(page);
    expect(await state(earth)).toEqual({ state: "off" });
    expect(calls).toMatchObject({ oval: 0, kp: 0 });
    const baseline = await greenPixels(page, earth);
    await page.getByRole("button", { name: "Aurora", exact: true }).click();
    await expect.poll(() => state(earth)).toEqual({
      state: "ready",
      observedAt: Date.parse(oval["Observation Time"]),
      forecastAt: Date.parse(WHEN),
      kp: 3.67,
      kpAt: Date.parse("2026-03-21T00:00:00Z"),
    });
    const credit = earth.locator("#aurora-note");
    await expect(credit.locator("a")).toHaveAttribute("href", FORECAST_PAGE);
    await expect(credit).toContainText(/Observed .*23:40 UTC.*Forecast .*00:20 UTC.*Kp 3.67/);
    await expect.poll(() => new URL(page.url()).searchParams.get("aurora")).toBe("on");
    await untilStill(page);
    expect((await greenPixels(page, earth)) - baseline).toBeGreaterThan(30);
    await earth.evaluate((el, utc) => el.setAttribute("time", utc), DAY);
    await untilStill(page);
    const withAurora = await greenPixels(page, earth);
    await page.getByRole("button", { name: "Aurora", exact: true }).click();
    await expect(credit).toBeHidden();
    await untilStill(page);
    const withoutAurora = await greenPixels(page, earth);
    expect(Math.abs(withAurora - withoutAurora)).toBeLessThan(5);
    expect(calls).toMatchObject({ oval: 1, kp: 1 });
  });
}

function visibility(page: Page, hidden: boolean): Promise<void> {
  return page.evaluate((value) => {
    Object.defineProperty(document, "hidden", { configurable: true, value });
    Object.defineProperty(document, "visibilityState", { configurable: true, value: value ? "hidden" : "visible" });
    document.dispatchEvent(new Event("visibilitychange"));
  }, hidden);
}

test("a hidden tab waits, foreground returns respect the age, and a failed refresh clears the forecast", async ({ page }) => {
  const now = Date.parse(WHEN);
  await page.clock.install({ time: now });
  const calls = await mockNOAA(page);
  const earth = await open(page, "realistic", 65, "lang=ja");
  const setEnabled = () => earth.evaluate((el) => el.setAttribute("aurora", ""));
  await visibility(page, true);
  await setEnabled();
  expect(await state(earth)).toEqual({ state: "loading" });
  expect(calls).toMatchObject({ oval: 0, kp: 0 });
  await visibility(page, false);
  await expect.poll(async () => (await state(earth)).state).toBe("ready");
  await expect(earth.locator("#aurora-note")).toContainText("観測");
  await expect(earth.locator("#aurora-note")).toContainText("予報");
  await visibility(page, true);
  await page.clock.fastForward(20 * 60_000);
  await visibility(page, false);
  expect(calls).toMatchObject({ oval: 1, kp: 1 });
  await page.clock.fastForward(11 * 60_000);
  expect(calls).toMatchObject({ oval: 1, kp: 1 });
  calls.fail = true;
  await visibility(page, true);
  expect(calls).toMatchObject({ oval: 1, kp: 1 });
  await visibility(page, false);
  await expect.poll(() => state(earth)).toEqual({ state: "unavailable" });
  await expect(earth.locator("#aurora-note")).toHaveText("現在、オーロラ予報を利用できません。");
  await expect(earth.locator("#aurora-note a")).toHaveCount(0);
  expect(calls).toMatchObject({ oval: 2, kp: 2 });
});

test("a slow response leaves the layer unavailable even when it eventually arrives", async ({ page }) => {
  const calls = await mockNOAA(page);
  calls.slow = true;
  const earth = await open(page, "space", -65, "aurora=on");
  await expect.poll(() => state(earth), { timeout: 10_000 }).toEqual({ state: "unavailable" });
  await expect(earth.locator("#aurora-note")).toHaveText("The aurora forecast is unavailable right now.");
  expect(calls).toMatchObject({ oval: 1, kp: 1 });
});
