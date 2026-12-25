// What a page sets on an element stays: set before the element is on the page, while it is, and through being removed and put back. Chromium, drawn in software.
import { expect, test } from "@playwright/test";

const AT = Date.UTC(2026, 0, 2);
const CASES: [string, string, Record<string, unknown>][] = [
  ["/chikyu-earth/?look=realistic", "chikyu-earth-realistic", { time: AT, clouds: false, lights: false }],
  ["/chikyu-earth/?look=space", "chikyu-space", { speed: 0, time: AT, labels: false, orbits: false }],
  ["/chikyu-earth/flat.html", "chikyu-flat", { paused: true, time: AT, speed: 100 }],
];

for (const [address, tag, values] of CASES) {
  test(`${tag} keeps what was set before it was on the page, and after it is put back`, async ({ page }) => {
    await page.goto(address);
    await page.waitForFunction((name) => customElements.get(name), tag);
    const read = await page.evaluate(async ([name, set]) => {
      const el = document.createElement(name) as HTMLElement & Record<string, unknown>;
      Object.assign(el, set);
      const now = () => Object.fromEntries(Object.keys(set).map((key) => [key, el[key]]));
      const frames = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      document.body.append(el);
      await frames();
      const first = now();
      el.remove();
      document.body.append(el);
      await frames();
      const second = now();
      el.remove();
      return { first, second };
    }, [tag, values] as const);
    expect(read.first).toEqual(values);
    expect(read.second).toEqual(values);
  });
}

test("a figure asked for before the element was on the page is picked there, and still is after it is put back", async ({ page }) => {
  await page.goto("/chikyu-earth/?look=space");
  await page.waitForFunction(() => customElements.get("chikyu-space"));
  await page.evaluate(() => {
    const el = document.createElement("chikyu-space") as HTMLElement & { constellation: string | null };
    el.id = "asked";
    el.setAttribute("constellation-lines", "0.3");
    el.constellation = "Ori";
    document.body.prepend(el);
    window.scrollTo(0, 0);
  });
  const picked = () => page.evaluate(() => (document.getElementById("asked") as HTMLElement & { stats: { sky: { loaded: boolean; pick: string | null } } }).stats.sky);
  await expect.poll(picked, { timeout: 30_000 }).toMatchObject({ loaded: true, pick: "Ori" });
  await page.evaluate(() => {
    const el = document.getElementById("asked")!;
    el.remove();
    document.body.prepend(el);
  });
  await expect.poll(picked, { timeout: 30_000 }).toMatchObject({ loaded: true, pick: "Ori" });
});

for (const [address, tag] of [["/chikyu-earth/?look=realistic", "chikyu-earth-realistic"], ["/chikyu-earth/?look=space", "chikyu-space"]] as const) {
  test(`${tag}: a time that is not one reads as now, and a centre that is not a place is left`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(address);
    await page.waitForFunction((name) => customElements.get(name), tag);
    const read = await page.evaluate((name) => {
      const el = document.createElement(name) as HTMLElement & { time?: unknown; centre?: unknown };
      document.body.append(el);
      const times = [new Date("x"), NaN, null, "2026-01-02T00:00:00Z"].map((value) => {
        el.time = value;
        const now = el.time;
        return now === "now" || Math.abs(Number(now) - Date.now()) < 60_000 ? "now" : now;
      });
      el.centre = { lat: 10, lon: 20 };
      el.centre = { lat: NaN, lon: 20 };
      const centre = el.centre;
      el.remove();
      return { times, centre };
    }, tag);
    expect(read).toEqual({ times: ["now", "now", "now", AT], centre: { lat: 10, lon: 20 } });
    expect(errors).toEqual([]);
  });
}

for (const [address, tag] of [["/chikyu-earth/?look=realistic", "chikyu-earth-realistic"], ["/chikyu-earth/?look=space", "chikyu-space"]] as const) {
  test(`${tag}: moved while it loads, it does not say on the way that it cannot draw`, async ({ page }) => {
    await page.goto(address);
    await page.locator(`${tag}[data-state=live]`).waitFor({ timeout: 60_000 });
    const states = await page.evaluate(async (name) => {
      const el = document.createElement(name);
      const seen: (string | null)[] = [];
      new MutationObserver(() => seen.push(el.getAttribute("data-state"))).observe(el, { attributes: true, attributeFilter: ["data-state"] });
      document.body.prepend(el);
      document.body.prepend(el);
      const end = performance.now() + 30_000;
      while (el.getAttribute("data-state") !== "live" && performance.now() < end) await new Promise((done) => setTimeout(done, 50));
      await new Promise((done) => setTimeout(done, 500));
      seen.push(el.getAttribute("data-state"));
      el.remove();
      return seen;
    }, tag);
    expect(states.at(-1)).toBe("live");
    expect(states.filter((state) => state !== "loading" && state !== "live")).toEqual([]);
  });
}

for (const [address, tag] of [["/chikyu-earth/?look=realistic", "chikyu-earth-realistic"], ["/chikyu-earth/?look=space", "chikyu-space"]] as const) {
  test(`${tag}: paths, their looks and the hit width read as set while the element is out of the page`, async ({ page }) => {
    await page.goto(address);
    await page.waitForFunction((name) => customElements.get(name), tag);
    const read = await page.evaluate((name) => {
      const el = document.createElement(name) as HTMLElement & { paths: unknown; pathStyles: Record<string, { color?: string } | undefined>; pathHit: number };
      const now = () => [el.paths, el.pathStyles["mine"]?.color, el.pathHit];
      el.paths = [{ id: 25544 }];
      el.pathStyles = { mine: { color: "#123456" } };
      el.pathHit = 20;
      const before = now();
      document.body.append(el);
      el.remove();
      return { before, after: now() };
    }, tag);
    const set = [[{ id: 25544 }], "#123456", 20];
    expect(read).toEqual({ before: set, after: set });
  });

  test(`${tag}: a clock held or running fast keeps its moment when the element is moved`, async ({ page }) => {
    await page.goto(address);
    await page.waitForFunction((name) => customElements.get(name), tag);
    const read = await page.evaluate(async (name) => {
      const later = () => new Promise((done) => setTimeout(done, 1200));
      const held = document.createElement(name) as HTMLElement & { time: number; speed: number };
      const fast = document.createElement(name) as HTMLElement & { time: number; speed: number };
      held.setAttribute("speed", "0");
      fast.setAttribute("speed", "1000");
      document.body.append(held, fast);
      const first = held.time;
      await later();
      document.body.append(held, fast);
      const out = { heldMoved: held.time - first, fastAhead: fast.time - Date.now() };
      held.remove();
      fast.remove();
      return out;
    }, tag);
    expect(read.heldMoved).toBe(0);
    expect(read.fastAhead).toBeGreaterThan(500_000);
  });
}

test("markers put on the realistic Earth are still on it after it is moved", async ({ page }) => {
  await page.goto("/chikyu-earth/?look=realistic");
  await page.waitForFunction(() => customElements.get("chikyu-earth-realistic"));
  const kept = await page.evaluate(() => {
    const el = document.createElement("chikyu-earth-realistic") as HTMLElement & { overlay: { overlayRoot: HTMLElement } };
    document.body.append(el);
    const mark = document.createElement("i");
    el.overlay.overlayRoot.append(mark);
    el.remove();
    document.body.append(el);
    const out = mark.isConnected && el.overlay.overlayRoot.contains(mark);
    el.remove();
    return out;
  });
  expect(kept).toBe(true);
});

test("a follow set before the space view is on the page turns its camera with the Earth", async ({ page }) => {
  // with less motion asked for there is no ease to lose
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/chikyu-earth/?look=space");
  await page.waitForFunction(() => customElements.get("chikyu-space"));
  await page.evaluate(() => {
    const el = document.createElement("chikyu-space") as HTMLElement & { follow: number; speed: number };
    el.id = "early";
    // an hour a second: the Earth turns fifteen degrees in each
    el.speed = 3600;
    el.follow = 1;
    document.body.prepend(el);
    window.scrollTo(0, 0);
  });
  await page.locator("#early[data-state=live]").waitFor({ timeout: 60_000 });
  const at = () => page.evaluate(() => (document.getElementById("early") as HTMLElement & { stats: { camera: { position: number[] } } }).stats.camera.position);
  const turned = (a: number[], b: number[]) => (Math.acos(Math.min(1, a.reduce((sum, n, i) => sum + n * b[i]!, 0) / Math.hypot(...a) / Math.hypot(...b))) * 180) / Math.PI;
  await page.waitForTimeout(500);
  const first = await at();
  await expect.poll(async () => turned(first, await at()), { timeout: 10_000 }).toBeGreaterThan(5);
});

test("the flat map lets a drag go when it leaves the page, and its clock stands still out of it", async ({ page }) => {
  await page.goto("/chikyu-earth/flat.html");
  await page.waitForFunction(() => customElements.get("chikyu-flat"));
  await page.evaluate(() => {
    const el = document.createElement("chikyu-flat");
    el.id = "moved";
    el.style.width = "600px";
    document.body.prepend(el);
    window.scrollTo(0, 0);
  });
  const map = page.locator("#moved canvas.dots");
  const box = (await map.boundingBox())!;
  await page.mouse.move(box.x + 100, box.y + 100);
  await page.mouse.down();
  await page.evaluate(() => {
    const el = document.getElementById("moved")!;
    el.remove();
    Reflect.set(window, "__moved", el);
  });
  await page.mouse.up();
  await page.evaluate(() => document.body.prepend(Reflect.get(window, "__moved") as HTMLElement));
  await page.mouse.move(box.x + 300, box.y + 100, { steps: 4 });
  expect(await page.evaluate(() => (document.getElementById("moved") as HTMLElement & { center: number }).center)).toBe(0);
  const moved = await page.evaluate(async (at) => {
    const el = document.getElementById("moved") as HTMLElement & { time: number; speed: number };
    el.time = at;
    el.speed = 100;
    el.remove();
    const left = el.time;
    await new Promise((done) => setTimeout(done, 1000));
    return el.time - left;
  }, AT);
  expect(moved).toBe(0);
});
