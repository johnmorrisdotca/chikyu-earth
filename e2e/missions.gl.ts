// The Space Shuttle missions in the demo, on the real element files the site carries (demo/missions/, recorded from Space-Track): pick an orbiter and a flight, replay it, and nothing asked of any other site.
import { expect, test, type Page } from "@playwright/test";

test.describe.configure({ mode: "serial" });

const SPACE = "chikyu-space";

async function open(page: Page, query = ""): Promise<string[]> {
  const outside: string[] = [];
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.hostname !== "127.0.0.1") {
      outside.push(url.href);
      return route.abort();
    }
    return route.continue();
  });
  await page.goto(`/chikyu-earth/?look=space&speed=0${query}`);
  await page.locator(`${SPACE}[data-state=live]`).waitFor({ timeout: 60_000 });
  await page.locator("kazoku-view-controls").evaluate((el) => (el as unknown as { pause(): void }).pause());
  return outside;
}
const time = (page: Page): Promise<number> => page.locator(SPACE).evaluate((el) => Reflect.get(el, "time") as number);
const groups = (page: Page): Promise<string[]> => page.locator(SPACE).evaluate((el) => (Reflect.get(el, "satelliteGroups") as { name: string }[]).map((one) => one.name));
const play = (page: Page) => page.locator('#mission-replay [data-act="play"]');
const chip = (page: Page, name: string) => page.locator(`#mission-list [data-mission="${name}"]`);

test("the row is there in the space look: six orbiter choices, the six Hubble flights first, every control a finger wide", async ({ page }) => {
  const outside = await open(page);
  await expect(page.locator("#mission-controls")).toBeVisible();
  expect(await page.locator("#mission-orbiters button").allTextContents()).toEqual(["Hubble visits", "Discovery", "Atlantis", "Columbia", "Endeavour", "Challenger"]);
  expect(await page.locator("#mission-list button").allTextContents()).toEqual(["STS-31 · 1990", "STS-61 · 1993", "STS-82 · 1997", "STS-103 · 1999", "STS-109 · 2002", "STS-125 · 2009"]);
  for (const box of await page.locator("#mission-orbiters button, #mission-list button").all()) expect((await box.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await page.locator("#mission-orbiters").getByRole("button", { name: "Challenger" }).dispatchEvent("click");
  expect(await page.locator("#mission-list button").allTextContents()).toHaveLength(10);
  await page.locator("#mission-orbiters").getByRole("button", { name: "Discovery" }).dispatchEvent("click");
  expect(await page.locator("#mission-list button").allTextContents()).toHaveLength(39);
  expect(outside).toEqual([]);
});

test("a Hubble flight puts the orbiter and the telescope on the globe at liftoff, and says what the flight was and where the data came from", async ({ page }) => {
  const outside = await open(page);
  await chip(page, "sts-31").dispatchEvent("click");
  await expect(page.locator("#mission-info")).toContainText("STS-31: Discovery, launched Apr 24, 1990");
  await expect(page.locator("#mission-info")).toContainText("deployed the Hubble Space Telescope");
  await expect(page.locator("#mission-note")).toContainText("Data from Space-Track.org (USSPACECOM)");
  await expect.poll(() => groups(page)).toEqual(expect.arrayContaining(["mission-orbiter", "mission-hubble"]));
  expect(Math.abs((await time(page)) - Date.parse("1990-04-24T12:33:51Z"))).toBeLessThan(5000);
  await expect(page.locator("#mission-clock")).toContainText("Flight time 0:00:00");
  await expect.poll(() => new URL(page.url()).searchParams.get("mission")).toBe("sts-31");
  expect(outside).toEqual([]);
});

test("Play runs the flight forward at the chosen speed and Pause stops it; Back to liftoff goes to the start", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await open(page);
  await chip(page, "sts-61").dispatchEvent("click");
  await expect(page.locator("#mission-info")).toContainText("STS-61");
  const start = await time(page);
  await play(page).dispatchEvent("click");
  await expect.poll(async () => (await time(page)) - start, { timeout: 20_000 }).toBeGreaterThan(3_600_000);
  await play(page).dispatchEvent("click");
  const paused = await time(page);
  await page.waitForTimeout(600);
  expect(await time(page)).toBe(paused);
  await expect(page.locator("#mission-clock")).toContainText("Flight time");
  await page.locator('#mission-replay [data-act="start"]').dispatchEvent("click");
  await expect.poll(async () => Math.abs((await time(page)) - Date.parse("1993-12-02T09:27:00Z"))).toBeLessThan(5000);
});

test("the address brings back the flight and the moment", async ({ page }) => {
  const outside = await open(page, "&mission=sts-1&time=1981-04-13T00:00Z");
  await expect(page.locator("#mission-info")).toContainText("STS-1: Columbia");
  expect(Math.abs((await time(page)) - Date.parse("1981-04-13T00:00:00Z"))).toBeLessThan(5000);
  await expect.poll(() => groups(page)).toContain("mission-orbiter");
  await expect(page.locator("#mission-clock")).toContainText("Flight time 0:");
  expect(outside).toEqual([]);
});

test("the flight slider restores an exact UTC time and holds when a reader seeks with the keyboard", async ({ page }) => {
  const launch = "1990-04-24T12:33:51Z";
  const landing = "1990-04-29T13:49:57Z";
  const asked = "1990-04-25T09:15:37Z";
  await open(page, `&mission=sts-31&time=${asked}`);
  const control = page.locator("#mission-scrubber");
  const slider = control.getByRole("slider", { name: "Choose a time in the flight" });
  const urlTime = (): string | null => new URL(page.url()).searchParams.get("time");
  await expect(slider).toHaveAttribute("aria-valuemin", String(Date.parse(launch)));
  await expect(slider).toHaveAttribute("aria-valuemax", String(Date.parse(landing)));
  await expect(slider).toHaveAttribute("aria-valuenow", String(Date.parse(asked)));
  expect(await time(page)).toBe(Date.parse(asked));
  await control.getByRole("button", { name: "Hour", exact: true }).click();
  await slider.press("ArrowRight");
  await expect.poll(() => time(page)).toBe(Date.parse("1990-04-25T10:15:37Z"));
  await control.getByRole("button", { name: "Minute", exact: true }).click();
  await slider.press("ArrowRight");
  await expect.poll(urlTime).toBe("1990-04-25T10:16:37Z");
  await slider.press("End");
  await expect.poll(() => time(page)).toBe(Date.parse(landing));
  await expect.poll(urlTime).toBe(landing);
  await expect(play(page)).toHaveAttribute("aria-pressed", "false");
  await page.reload();
  await expect(slider).toHaveAttribute("aria-valuenow", String(Date.parse(landing)));
  await expect.poll(() => time(page)).toBe(Date.parse(landing));
  await slider.press("Home");
  await expect.poll(urlTime).toBe(launch);
  await expect(page.locator("#mission-clock")).toContainText("12:33:51 UTC");
  await play(page).click();
  await expect.poll(async () => Number(await slider.getAttribute("aria-valuenow"))).toBeGreaterThan(Date.parse(launch));
  await slider.press("End");
  await expect(play(page)).toHaveAttribute("aria-pressed", "false");
  await expect.poll(urlTime).toBe(landing);
});

test.describe("touch flight time", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("a tap seeks the held globe, and the scrubber fits on a phone", async ({ page }) => {
    const launch = Date.parse("1990-04-24T12:33:51Z");
    const landing = Date.parse("1990-04-29T13:49:57Z");
    await open(page, "&mission=sts-31");
    const slider = page.locator("#mission-scrubber").getByRole("slider");
    await slider.scrollIntoViewIfNeeded();
    const track = (await slider.boundingBox())!;
    expect(track.x).toBeGreaterThanOrEqual(0);
    expect(track.x + track.width).toBeLessThanOrEqual(page.viewportSize()!.width);
    expect(track.height).toBeGreaterThanOrEqual(44);
    await page.touchscreen.tap(track.x + track.width * 0.55, track.y + track.height / 2);
    await expect.poll(() => time(page)).toBeGreaterThan(launch);
    const held = await time(page);
    expect(held).toBeLessThan(landing);
    await expect.poll(() => Date.parse(new URL(page.url()).searchParams.get("time") ?? "")).toBe(held);
    await expect(play(page)).toHaveAttribute("aria-pressed", "false");
    await page.evaluate(async () => {
      for (let frame = 0; frame < 12; frame += 1) await new Promise((resolve) => requestAnimationFrame(resolve));
    });
    expect(await time(page)).toBe(held);
  });
});

test("a flight with no orbit says so and shows nothing: STS-51L was lost 73 seconds after liftoff", async ({ page }) => {
  await open(page, "&mission=sts-51l");
  await expect(page.locator("#mission-info")).toContainText("STS-51L");
  await expect(page.locator("#mission-info")).toContainText("lost 73 seconds after liftoff");
  await expect(page.locator("#mission-note")).toContainText("no element sets");
  await expect(page.locator("#mission-scrubber")).toBeHidden();
  expect(await groups(page)).toEqual([]);
});

test("leaving the space look takes the row and the craft away", async ({ page }) => {
  await open(page, "&mission=sts-1");
  await expect(page.locator("#mission-controls")).toBeVisible();
  await page.locator("[data-style=\"line\"]").dispatchEvent("click");
  await expect(page.locator("#mission-controls")).toBeHidden();
  await expect(page.locator("#mission-info")).toBeHidden();
});

test("a reader who asked for reduced motion gets no autoplay, Play is ready, and the reader's own press starts the flight", async ({ page }) => {
  await open(page, "&mission=sts-1");
  const start = await time(page);
  await expect(play(page)).toBeEnabled();
  await expect(play(page)).toHaveAttribute("aria-pressed", "false");
  // nothing starts by itself: thirty frames of the page's own go by with the date where it was
  await page.evaluate(async () => {
    for (let frame = 0; frame < 30; frame += 1) await new Promise((resolve) => requestAnimationFrame(resolve));
  });
  expect(await time(page)).toBe(start);
  // the reader's own press starts it, and the date moves on
  await play(page).dispatchEvent("click");
  await expect(play(page)).toHaveAttribute("aria-pressed", "true");
  await expect.poll(() => time(page), { message: "the flight runs after the reader's press" }).toBeGreaterThan(start);
});
