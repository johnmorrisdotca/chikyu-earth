// The fly-to move on the space view, in a real browser (Chromium, drawn in software): a new move mid-turn and mid-descent bends the running one, so the camera's speed and the way it goes carry on across
// the change, with no frame where it stops or jumps, and it ends at the new place; a hand ends it where it is; a reader who asked for reduced motion is taken there at once; nothing is drawn at rest after.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { DOWNGRADE_AFTER_MS } from "../src/realistic/textures.ts";
import { MOON_KEEP_MS } from "../src/space/scene.ts";
import { COUNT_SCRIPT, counts, EARTH, freezeClock, ownClock, untilStill } from "./gl.ts";
import { routeTiles } from "./tiles-fixture.ts";

test.describe.configure({ mode: "serial" });

const SPACE = "chikyu-space";
const TOKYO = { lon: 139.69, lat: 35.69 };
const LONDON = { lon: -0.13, lat: 51.51 };
const LIMA = { lon: -77.04, lat: -12.05 };

interface FlyStats {
  flying: boolean;
  phase: "across" | "down" | null;
  heightKm: number | null;
  held: string | null;
  moves: number;
  redirects: number;
}
const flyOf = (space: Locator): Promise<FlyStats> => space.evaluate((el) => (Reflect.get(el, "stats") as { fly: FlyStats }).fly);

async function openSpace(page: Page, query = "", look: "space" | "realistic" = "space"): Promise<Locator> {
  const tag = look === "space" ? SPACE : EARTH;
  // a smaller view, so the software drawing gives enough frames a second to read speeds from
  await page.setViewportSize({ width: 720, height: 560 });
  await page.addInitScript(COUNT_SCRIPT);
  await page.goto(`/chikyu-earth/?look=${look}&speed=0&time=2026-11-02T03:00Z&center=10,20${query}`);
  const space = page.locator(tag);
  await page.locator(`${tag}[data-state=live]`).waitFor({ timeout: 60_000 });
  // with motion allowed the demo opens with the view turning: hold it, so what moves is the fly-to alone
  await page.locator("kazoku-view-controls").evaluate((el) => (el as HTMLElement & { pause(): void }).pause());
  await untilStill(page);
  return space;
}

/** Where the London marker's foot is from the middle of the view, in CSS pixels, or Infinity when it is not shown. */
const offMiddle = async (space: Locator): Promise<number> => {
  const box = (await space.boundingBox())!;
  const foot = await space.evaluate((el) => {
    const mark = el.shadowRoot!.querySelector<HTMLElement>(".pl-mark[data-kind=here]:not([hidden])");
    if (!mark) return null;
    const r = mark.getBoundingClientRect();
    return { x: r.left, y: r.top };
  });
  return foot ? Math.hypot(foot.x - (box.x + box.width / 2), foot.y - (box.y + box.height / 2)) : Infinity;
};

/**
 * Record each step of the move as the controls hand it to the page (`kazoku-viewchange`, reason `fly`), with the time it was made: the point under the camera (from the yaw and the tilt, the view's
 * centre being at latitude 20) and the height the element then has. The software drawing comes late and at uneven times, so the steps are read where the move makes them, not from the draws.
 */
const record = (space: Locator, reasons = ["fly"]): Promise<void> =>
  space.evaluate((el, reasons) => {
    const samples: { t: number; p: number[]; h: number }[] = [];
    const listen = (event: Event): void => {
      const detail = (event as CustomEvent<{ yaw: number; tilt: number; reason: string }>).detail;
      if (!reasons.includes(detail.reason)) return;
      const lon = (-detail.yaw * Math.PI) / 180;
      const lat = ((20 - detail.tilt) * Math.PI) / 180;
      const height = (Reflect.get(el, "stats") as { fly: { heightKm: number } }).fly.heightKm;
      samples.push({ t: performance.now(), p: [Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)], h: height });
    };
    document.addEventListener("kazoku-viewchange", listen);
    Reflect.set(window, "__fly", { samples, stop: () => document.removeEventListener("kazoku-viewchange", listen), marks: {} as Record<string, number> });
  }, reasons);
const mark = (page: Page, name: string): Promise<void> => page.evaluate((key) => {
    (Reflect.get(window, "__fly") as { marks: Record<string, number> }).marks[key] = performance.now();
  }, name);
const samples = (page: Page): Promise<{ samples: { t: number; p: number[]; h: number }[]; marks: Record<string, number> }> =>
  page.evaluate(() => {
    const fly = Reflect.get(window, "__fly") as { samples: { t: number; p: number[]; h: number }[]; stop(): void; marks: Record<string, number> };
    fly.stop();
    return { samples: fly.samples, marks: fly.marks };
  });

/** Between each two steps: the time, the angle the point under the camera turned (radians a second), and how fast its height changed (the log of the height, a second). */
function steps(list: { t: number; p: number[]; h: number }[]): { t: number; turn: number; lift: number }[] {
  const out: { t: number; turn: number; lift: number }[] = [];
  for (let i = 1; i < list.length; i += 1) {
    const a = list[i - 1]!;
    const b = list[i]!;
    const dt = (b.t - a.t) / 1000;
    if (dt <= 0) continue;
    const cos = a.p[0]! * b.p[0]! + a.p[1]! * b.p[1]! + a.p[2]! * b.p[2]!;
    out.push({ t: (a.t + b.t) / 2, turn: Math.acos(Math.max(-1, Math.min(1, cos))) / dt, lift: (Math.log(b.h) - Math.log(a.h)) / dt });
  }
  return out;
}

/**
 * A speed over the step between draws just before a moment, and the one just after it. One step each side, not more: when the software drawing is slow a step is long, and a wider window would measure
 * how the move slows (a descent cut short coasts to rest in under a second) instead of whether its speed carried across.
 */
const aroundOf = (list: { t: number; turn: number; lift: number }[], key: "turn" | "lift", at: number): { before: number; after: number } => ({
  before: list.filter((s) => s.t < at).at(-1)?.[key] ?? 0,
  after: list.find((s) => s.t > at)?.[key] ?? 0,
});

/** No draw is a jump: each step is no more than twice the larger of its neighbours (and a floor for the slow end), and no draw stops the camera while it is still moving on either side. */
function noJumpNoStop(list: { t: number; turn: number; lift: number }[], key: "turn" | "lift", from: number, to: number, label: string): void {
  const inside = list.filter((s) => s.t >= from && s.t <= to);
  const peak = Math.max(...inside.map((s) => Math.abs(s[key])));
  expect(inside.length, `${label}: steps to look at`).toBeGreaterThan(4);
  for (let i = 1; i < inside.length - 1; i += 1) {
    const here = Math.abs(inside[i]![key]);
    const around = Math.max(Math.abs(inside[i - 1]![key]), Math.abs(inside[i + 1]![key]));
    expect(here, `${label}: no jump at ${Math.round(inside[i]!.t - from)} ms`).toBeLessThanOrEqual(2 * around + 0.05 * peak);
    expect(here, `${label}: no stop at ${Math.round(inside[i]!.t - from)} ms`).toBeGreaterThan(0.1 * Math.min(Math.abs(inside[i - 1]![key]), Math.abs(inside[i + 1]![key])));
  }
}

/**
 * With the page's clock stopped (`freezeClock`), let its time pass one frame of `FRAME_MS` at a time until `done`. A speed is measured between two frames, so with the frames this machine can draw it would be the mean over whatever
 * a slow one took, and a move that slows over half a second would look like one that lost its speed at once.
 */
const FRAME_MS = 32;
async function stepUntil(page: Page, done: () => boolean | Promise<boolean>, limitMs = 20_000): Promise<void> {
  for (let passed = 0; !(await done()); passed += FRAME_MS) {
    if (passed > limitMs) throw new Error(`still going after ${limitMs} ms of the page's time`);
    await page.clock.fastForward(FRAME_MS);
  }
}
async function stepFor(page: Page, ms: number): Promise<void> {
  for (let passed = 0; passed < ms; passed += FRAME_MS) await page.clock.fastForward(FRAME_MS);
}
/** Step the page's time until something asked of the page has its answer. */
async function stepWhile<T>(page: Page, going: Promise<T>): Promise<T> {
  let ended = false;
  const end = (): void => {
      ended = true;
    };
  going.then(end, end);
  await stepUntil(page, () => ended);
  return going;
}

test.describe("a fly-to", () => {
  test.use({ reducedMotion: "no-preference" });

  test("a goToPlace to London during the turn to Tokyo bends the turn: the speed and the way on carry across, no draw stops or jumps, and it ends over London", async ({ page }) => {
    test.setTimeout(240_000);
    await ownClock(page);
    const space = await openSpace(page);
    await space.evaluate((el, [tokyo, london]) => Reflect.set(el, "places", [{ id: "tokyo", ...tokyo, label: "Tokyo", kind: "favourite" }, { id: "london", ...london, label: "London", kind: "here" }]), [TOKYO, LONDON]);
    await untilStill(page);
    await record(space);
    await freezeClock(page);
    await mark(page, "tokyo");
    await space.evaluate((el) => (el as HTMLElement & { goToPlace(text: string): Promise<unknown> }).goToPlace("tokyo"));
    await stepFor(page, 400);
    await mark(page, "london");
    expect(await space.evaluate(async (el) => ((await (el as HTMLElement & { goToPlace(text: string): Promise<{ id: string } | undefined> }).goToPlace("London")) as { id: string }).id)).toBe("london");
    await stepUntil(page, async () => !(await flyOf(space)).flying);
    await stepFor(page, 300);
    const { samples: list, marks } = await samples(page);
    await page.clock.resume();
    const s = steps(list);
    const at = marks["london"]!;
    const { before, after } = aroundOf(s, "turn", at);
    console.log(s.map((step) => `${Math.round(step.t - marks["tokyo"]!)}:${step.turn.toFixed(3)}`).join(" "));
    console.log(`turn speed before ${before.toFixed(3)} rad/s, after ${after.toFixed(3)} rad/s; ${s.length} steps; ${JSON.stringify(await flyOf(space))}`);
    expect(before, "the turn to Tokyo was moving").toBeGreaterThan(0.2);
    expect(after / before, "the speed carries across the change").toBeGreaterThan(0.6);
    expect(after / before).toBeLessThan(1.6);
    // from the start of the first turn to near the end of the second: no draw jumps or stops
    noJumpNoStop(s, "turn", marks["tokyo"]! + 60, at + 700, "the turn");
    expect((await flyOf(space)).redirects).toBeGreaterThanOrEqual(1);
    await expect.poll(() => offMiddle(space), { timeout: 10_000 }).toBeLessThan(4);
  });

  test("a flyTo to Lima during the descent over Tokyo blends the height and the turn, and comes down over Lima; a drag ends a move where it is", async ({ page }) => {
    test.setTimeout(300_000);
    await ownClock(page);
    const space = await openSpace(page);
    await space.evaluate((el, lima) => Reflect.set(el, "places", [{ id: "lima", ...lima, label: "Lima", kind: "here" }]), LIMA);
    await untilStill(page);
    const startKm = (await flyOf(space)).heightKm!;
    expect(startKm).toBeGreaterThan(5000);
    await record(space);
    await freezeClock(page);
    const ends = space.evaluate((el, [tokyo, lima]) => {
      const fly = el as HTMLElement & { flyTo(lat: number, lon: number, options?: { height?: number }): Promise<{ reason: string; heightKm: number; held: string | null }> };
      const told: string[] = [];
      el.addEventListener("chikyu-fly-start", () => told.push("start"));
      el.addEventListener("chikyu-fly-end", (event) => told.push(`end ${(event as CustomEvent<{ reason: string }>).detail.reason}`));
      const first = fly.flyTo(tokyo.lat, tokyo.lon, { height: 30 });
      return new Promise<{ first: { reason: string }; second: { reason: string; heightKm: number; held: string | null }; told: string[]; at: number }>((resolve) => {
        // half way down: the phase is "down" and the height is falling
        const wait = (): void => {
          const stats = Reflect.get(el, "stats") as { fly: { phase: string | null; heightKm: number } };
          if (stats.fly.phase === "down" && stats.fly.heightKm < 4000) {
            const at = performance.now();
            (Reflect.get(window, "__fly") as { marks: Record<string, number> }).marks["lima"] = at;
            const second = fly.flyTo(lima.lat, lima.lon, { height: 30 });
            void Promise.all([first, second]).then(([a, b]) => resolve({ first: a, second: b, told, at }));
          } else requestAnimationFrame(wait);
        };
        requestAnimationFrame(wait);
      });
    }, [TOKYO, LIMA]);
    const result = await stepWhile(page, ends);
    await stepFor(page, 300);
    const { samples: list } = await samples(page);
    await page.clock.resume();
    const s = steps(list);
    const at = result.at;
    const { before, after } = aroundOf(s, "lift", at);
    console.log(s.map((step) => `${Math.round(step.t - at)}:${step.lift.toFixed(2)}/${step.turn.toFixed(2)}`).join(" "));
    console.log(`height speed before ${before.toFixed(3)}, after ${after.toFixed(3)} (log a second); ${JSON.stringify(result)}`);
    expect(result.first.reason).toBe("redirected");
    expect(result.second.reason).toBe("arrived");
    expect(result.told).toEqual(["start", "end redirected", "start", "end arrived"]);
    expect(before, "it was coming down").toBeLessThan(-0.2);
    expect(after / before, "the height's speed carries across the change").toBeGreaterThan(0.6);
    expect(after / before).toBeLessThan(1.6);
    // the height slows to rest without turning back, then the turn sets off: neither jumps nor stops part way
    const rest = s.filter((step) => step.t > at && step.t < at + 900);
    expect(Math.max(...rest.map((step) => step.lift)), "the height does not turn back up").toBeLessThan(0.05);
    // from where the descent began: the height is held still while the turn goes across, and how long before the change the descent began depends on the height the view opened at
    const down = s.find((step) => step.t < at && step.lift < 0)!.t;
    expect(at - down, "it had been coming down a while").toBeGreaterThan(500);
    noJumpNoStop(s, "lift", down, at + 800, "the height");
    // with no finer pictures asked for, the descent stops where the package's own stay sharp, and says so
    expect(result.second.held).toBe("no-finer");
    expect(Math.abs(result.second.heightKm - 400)).toBeLessThan(5);
    await expect.poll(() => offMiddle(space), { timeout: 10_000 }).toBeLessThan(4);

    // a drag on the view ends a move where it is. The press comes first: the turn across from Lima takes about two seconds, and on a busy machine a press that waits for the move to be seen can come after it has arrived
    // at this size the view sits partly below the fold, and a press has to land on the part of it that is on the screen
    const box = (await space.boundingBox())!;
    const x = box.x + box.width / 2;
    const y = (Math.max(box.y, 0) + Math.min(box.y + box.height, page.viewportSize()!.height)) / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    const going = space.evaluate((el, tokyo) => (el as HTMLElement & { flyTo(lat: number, lon: number, o?: { phase?: string }): Promise<{ reason: string }> }).flyTo(tokyo.lat, tokyo.lon, { phase: "across" }), TOKYO);
    await expect.poll(async () => (await flyOf(space)).flying).toBe(true);
    await page.mouse.move(x + 40, y, { steps: 4 });
    await page.mouse.up();
    expect((await going).reason).toBe("stopped");
    expect((await flyOf(space)).flying).toBe(false);
    // and so does the signal (to London: the drag can end the move close to Tokyo, and a move there would be over before the signal)
    const signalled = space.evaluate((el, london) => {
      const stop = new AbortController();
      setTimeout(() => stop.abort(), 200);
      return (el as HTMLElement & { flyTo(lat: number, lon: number, o?: { signal?: AbortSignal }): Promise<{ reason: string }> }).flyTo(london.lat, london.lon, { signal: stop.signal });
    }, LONDON);
    expect((await signalled).reason).toBe("stopped");

    // nothing at rest after, once the larger pictures and the moons it no longer needs are let go (they are kept a while on timers of their own, and letting go is a draw)
    await page.waitForTimeout(Math.max(DOWNGRADE_AFTER_MS, MOON_KEEP_MS) + 500);
    await untilStill(page);
    const rest0 = await counts(page);
    await page.waitForTimeout(2000);
    const rest1 = await counts(page);
    expect(rest1.draws, "no draw at rest").toBe(rest0.draws);
    expect(rest1.rafRequests, "no frame asked for at rest").toBe(rest0.rafRequests);
  });
});

test.describe("a fly-to on the realistic Earth", () => {
  test.use({ reducedMotion: "no-preference" });

  test("a goToPlace to London during the turn to Tokyo bends the turn, a flyTo during the descent bends the zoom, both end at the new place, and a drag or the signal ends a move where it is", async ({ page }) => {
    test.setTimeout(300_000);
    await ownClock(page);
    const earth = await openSpace(page, "", "realistic");
    await earth.evaluate((el, [tokyo, london]) => Reflect.set(el, "places", [{ id: "tokyo", ...tokyo, label: "Tokyo", kind: "favourite" }, { id: "london", ...london, label: "London", kind: "here" }]), [TOKYO, LONDON]);
    await untilStill(page);

    // the turn: goToPlace hands its steps on as "place", as it always has
    await record(earth, ["place"]);
    await freezeClock(page);
    await mark(page, "tokyo");
    expect(await earth.evaluate(async (el) => ((await (el as HTMLElement & { goToPlace(text: string): Promise<{ id: string } | undefined> }).goToPlace("tokyo")) as { id: string }).id)).toBe("tokyo");
    await stepFor(page, 400);
    await mark(page, "london");
    expect(await earth.evaluate(async (el) => ((await (el as HTMLElement & { goToPlace(text: string): Promise<{ id: string } | undefined> }).goToPlace("London")) as { id: string }).id)).toBe("london");
    await stepUntil(page, async () => !(await flyOf(earth)).flying);
    await stepFor(page, 300);
    const turned = await samples(page);
    await page.clock.resume();
    const t = steps(turned.samples);
    const { before, after } = aroundOf(t, "turn", turned.marks["london"]!);
    console.log(`turn speed before ${before.toFixed(3)} rad/s, after ${after.toFixed(3)} rad/s; ${t.length} steps; ${JSON.stringify(await flyOf(earth))}`);
    expect(before, "the turn to Tokyo was moving").toBeGreaterThan(0.2);
    expect(after / before, "the speed carries across the change").toBeGreaterThan(0.6);
    expect(after / before).toBeLessThan(1.6);
    noJumpNoStop(t, "turn", turned.marks["tokyo"]! + 60, turned.marks["london"]! + 700, "the turn");
    expect((await flyOf(earth)).redirects).toBe(1);
    await expect.poll(() => offMiddle(earth), { timeout: 10_000 }).toBeLessThan(4);

    // the descent: with no tile set the zoom stops at the pictures' own limit, and says so
    const startKm = (await flyOf(earth)).heightKm;
    expect(startKm, "the whole disc stands for a camera far out").toBeGreaterThan(10_000);
    await record(earth);
    await freezeClock(page);
    const ends = earth.evaluate((el, [tokyo, lima]) => {
      const fly = el as HTMLElement & { flyTo(lat: number, lon: number, options?: { height?: number }): Promise<{ reason: string; heightKm: number; held: string | null }> };
      const told: string[] = [];
      el.addEventListener("chikyu-fly-start", () => told.push("start"));
      el.addEventListener("chikyu-fly-end", (event) => told.push(`end ${(event as CustomEvent<{ reason: string }>).detail.reason}`));
      const first = fly.flyTo(tokyo.lat, tokyo.lon, { height: 30 });
      return new Promise<{ first: { reason: string }; second: { reason: string; heightKm: number; held: string | null }; told: string[]; at: number }>((resolve) => {
        const wait = (): void => {
          const stats = Reflect.get(el, "stats") as { fly: { phase: string | null; heightKm: number } };
          if (stats.fly.phase === "down" && stats.fly.heightKm < 9000) {
            const at = performance.now();
            const second = fly.flyTo(lima.lat, lima.lon, { height: 30 });
            void Promise.all([first, second]).then(([a, b]) => resolve({ first: a, second: b, told, at }));
          } else requestAnimationFrame(wait);
        };
        requestAnimationFrame(wait);
      });
    }, [TOKYO, LIMA]);
    const result = await stepWhile(page, ends);
    await stepFor(page, 300);
    const down = steps((await samples(page)).samples);
    await page.clock.resume();
    const lift = aroundOf(down, "lift", result.at);
    console.log(`height speed before ${lift.before.toFixed(3)}, after ${lift.after.toFixed(3)} (log a second); ${JSON.stringify(result)}`);
    expect(result.first.reason).toBe("redirected");
    expect(result.second.reason).toBe("arrived");
    expect(result.told).toEqual(["start", "end redirected", "start", "end arrived"]);
    expect(lift.before, "it was coming down").toBeLessThan(-0.2);
    expect(lift.after / lift.before, "the height's speed carries across the change").toBeGreaterThan(0.6);
    expect(lift.after / lift.before).toBeLessThan(1.6);
    const rest = down.filter((step) => step.t > result.at && step.t < result.at + 900);
    expect(Math.max(...rest.map((step) => step.lift)), "the height does not turn back up").toBeLessThan(0.05);
    expect(result.second.held).toBe("zoom-max");
    const limit = await page.locator("kazoku-view-controls").evaluate((bar) => (Reflect.get(bar, "controller") as { state: { zoom: number } }).state.zoom);
    expect(Math.abs(limit - Number((await earth.getAttribute("zoom-max")) ?? 5))).toBeLessThan(1e-6);

    // a drag on the view ends a move where it is: the press first, then the move, then the drag
    const box = (await earth.boundingBox())!;
    const x = box.x + box.width / 2;
    const y = (Math.max(box.y, 0) + Math.min(box.y + box.height, page.viewportSize()!.height)) / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    const going = earth.evaluate((el, tokyo) => (el as HTMLElement & { flyTo(lat: number, lon: number, o?: { phase?: string }): Promise<{ reason: string }> }).flyTo(tokyo.lat, tokyo.lon, { phase: "across" }), TOKYO);
    await expect.poll(async () => (await flyOf(earth)).flying).toBe(true);
    await page.mouse.move(x + 40, y, { steps: 4 });
    await page.mouse.up();
    expect((await going).reason).toBe("stopped");
    expect((await flyOf(earth)).flying).toBe(false);
    // and so does the signal, for flyTo and for goToPlace (to London: the drag can end the move close to Tokyo, and a move there would be over before the signal)
    const signalled = earth.evaluate((el, london) => {
      const stop = new AbortController();
      setTimeout(() => stop.abort(), 200);
      return (el as HTMLElement & { flyTo(lat: number, lon: number, o?: { signal?: AbortSignal }): Promise<{ reason: string }> }).flyTo(london.lat, london.lon, { signal: stop.signal });
    }, LONDON);
    expect((await signalled).reason).toBe("stopped");
    const placeStopped = await earth.evaluate(async (el) => {
      const stop = new AbortController();
      const going = el as HTMLElement & { goToPlace(text: string, o?: { signal?: AbortSignal }): Promise<unknown> };
      await going.goToPlace("London", { signal: stop.signal });
      await new Promise((resolve) => setTimeout(resolve, 150));
      const flying = (Reflect.get(el, "stats") as { fly: { flying: boolean } }).fly.flying;
      stop.abort();
      return { flying, after: (Reflect.get(el, "stats") as { fly: { flying: boolean } }).fly.flying };
    });
    expect(placeStopped).toEqual({ flying: true, after: false });

    // nothing at rest after
    await page.waitForTimeout(DOWNGRADE_AFTER_MS + 500);
    await untilStill(page);
    const rest0 = await counts(page);
    await page.waitForTimeout(2000);
    const rest1 = await counts(page);
    expect(rest1.draws, "no draw at rest").toBe(rest0.draws);
    expect(rest1.rafRequests, "no frame asked for at rest").toBe(rest0.rafRequests);
  });
});

test.describe("the tiles of a descent", () => {
  test.use({ reducedMotion: "no-preference" });

  test("each finer level is fetched ahead and in hand before the camera comes down to the height that needs it, and nothing is held ahead at rest", async ({ page }) => {
    test.setTimeout(240_000);
    const log = await routeTiles(page);
    // each tile comes 100 ms after it is asked for, as over a network: a level fetched only when the camera needs it is still on its way then. The move and the network are both timed by the page's
    // own clock, moved by the test one frame at a time, so a machine that draws slowly does not bring the camera down before its tiles
    const TILE_MS = 100;
    // five frames to a tile's time, so a tile takes just that and not the rest of a frame more
    const TILE_FRAME_MS = 20;
    let now = 0;
    let stepped = false;
    let waiting: { due: number; release: () => void }[] = [];
    await page.route("**/tiles/*/*/**", async (route) => {
      if (stepped) await new Promise<void>((release) => waiting.push({ due: now + TILE_MS, release }));
      await route.fallback();
    });
    await ownClock(page);
    const space = await openSpace(page);
    await expect.poll(() => space.evaluate((el) => (Reflect.get(el, "stats") as { tiles: { ready: boolean } }).tiles.ready), { timeout: 30_000 }).toBe(true);
    expect((await space.evaluate((el) => (Reflect.get(el, "stats") as { tiles: { level: number | null } }).tiles)).level, "the whole Earth needs no tile").toBeNull();
    await freezeClock(page);
    stepped = true;
    interface Frame {
      level: number | null;
      loading: number;
      ahead: { requested: number; ready: number };
      heightKm: number;
    }
    const read = (): Promise<Frame> =>
      space.evaluate((el) => {
        const stats = Reflect.get(el, "stats") as { tiles: { level: number | null; loading: number; ahead: { requested: number; ready: number } }; fly: { heightKm: number } };
        return { level: stats.tiles.level, loading: stats.tiles.loading, ahead: { ...stats.tiles.ahead }, heightKm: stats.fly.heightKm };
      });
    await space.evaluate((el, tokyo) => void (el as HTMLElement & { flyTo(lat: number, lon: number, o?: { height?: number }): Promise<unknown> }).flyTo(tokyo.lat, tokyo.lon, { height: 30 }), TOKYO);
    // what the tiles are at each frame of the descent down to the finest level, read after the draw
    const frames: Frame[] = [];
    do {
      await page.clock.fastForward(TILE_FRAME_MS);
      now += TILE_FRAME_MS;
      frames.push(await read());
      const due = waiting.filter((tile) => tile.due <= now);
      waiting = waiting.filter((tile) => tile.due > now);
      for (const tile of due) tile.release();
      // the tiles let go are in, and those asked for since have reached the network, before the clock moves again
      await expect.poll(async () => (await read()).loading - waiting.length, { intervals: [5, 10, 20, 50] }).toBe(0);
    } while (frames.at(-1)!.level !== 5 && (await flyOf(space)).flying);
    stepped = false;
    for (const tile of waiting) tile.release();
    await page.clock.resume();
    const crossings: number[] = [];
    for (let i = 1; i < frames.length; i += 1) if (frames[i]!.level !== null && frames[i]!.level !== frames[i - 1]!.level) crossings.push(i);
    console.log(crossings.map((i) => `${frames[i]!.level} at ${Math.round(frames[i]!.heightKm)} km: ${JSON.stringify(frames[i - 1])} -> ${JSON.stringify(frames[i])}`).join("\n"));
    expect(crossings.map((i) => frames[i]!.level), "the descent comes down through levels 3, 4 and 5").toEqual([3, 4, 5]);
    for (const i of crossings) {
      const after = frames[i]!;
      expect(frames[i - 1]!.ahead.requested, `level ${after.level} was fetched ahead`).toBeGreaterThan(0);
      // at the first draw that needs the level, no tile in view is still on its way: what is loading is only what the camera ahead needs next
      expect(after.loading - (after.ahead.requested - after.ahead.ready), `no tile of level ${after.level} in view is waited for`).toBe(0);
    }
    expect(log.tiles.filter((tile) => tile.startsWith("day/")).length).toBeGreaterThan(0);
    await expect.poll(async () => (await flyOf(space)).flying, { timeout: 30_000 }).toBe(false);
    await untilStill(page);
    const rest = await space.evaluate((el) => (Reflect.get(el, "stats") as { tiles: { ahead: { requested: number; ready: number } } }).tiles.ahead);
    expect(rest, "nothing is held ahead at rest").toEqual({ requested: 0, ready: 0 });
  });
});

/** A flyTo over Tokyo, and the frames asked for from its start until it says it has ended: after that, each picture that arrives asks for a draw of its own, and how many do depends on the machine. */
const flyCounted = (view: Locator): Promise<{ reason: string; heightKm: number; held: string | null; frames: number }> =>
  view.evaluate(async (el, tokyo) => {
    const asked = (): number => (Reflect.get(window, "__kazokuCount") as { rafRequests: number }).rafRequests;
    const before = asked();
    const end = await (el as HTMLElement & { flyTo(lat: number, lon: number, o?: { height?: number }): Promise<{ reason: string; heightKm: number; held: string | null }> }).flyTo(tokyo.lat, tokyo.lon, { height: 30 });
    return { ...end, frames: asked() - before };
  }, TOKYO);

test.describe("for a reader who asked for reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("a flyTo goes straight to the place and height, in one change, and over land with finer pictures comes all the way down", async ({ page }) => {
    test.setTimeout(120_000);
    // the finer pictures are asked for but none is fetched: the place's floor is what is looked at
    await page.route("https://gibs.earthdata.nasa.gov/**", (route) => route.abort());
    const space = await openSpace(page, "");
    await space.evaluate((el, tokyo) => {
      el.setAttribute("tiles-finer", "gibs");
      Reflect.set(el, "places", [{ id: "tokyo", ...tokyo, label: "Tokyo", kind: "here" }]);
    }, TOKYO);
    await untilStill(page);
    const { frames, ...end } = await flyCounted(space);
    expect(end.reason).toBe("arrived");
    expect(end.held).toBeNull();
    expect(Math.abs(end.heightKm - 30)).toBeLessThan(0.5);
    expect((await flyOf(space)).flying).toBe(false);
    expect(frames, "no frames of a move are asked for").toBeLessThanOrEqual(3);
    await untilStill(page);
    // the camera is 30 km up, over Tokyo, and the ground is drawn (the near plane does not cut it away)
    const camera = await space.evaluate((el) => (Reflect.get(el, "stats") as { camera: { position: number[] } }).camera.position);
    expect(Math.abs((Math.hypot(...camera) - 1) * 6371 - 30)).toBeLessThan(0.5);
    await expect.poll(() => offMiddle(space), { timeout: 10_000 }).toBeLessThan(4);
    const shot = await space.screenshot();
    expect(shot.byteLength, "a picture of the ground, not an empty view").toBeGreaterThan(20_000);
    // over the sea it stops where the package's own pictures stay sharp
    const sea = await space.evaluate((el) => (el as HTMLElement & { flyTo(lat: number, lon: number): Promise<{ heightKm: number; held: string | null }> }).flyTo(30, -40));
    expect(sea.held).toBe("no-finer");
    expect(Math.abs(sea.heightKm - 400)).toBeLessThan(1);
  });

  test("on the realistic Earth a flyTo goes straight to the place, in one change, held at the zoom limit", async ({ page }) => {
    test.setTimeout(120_000);
    const earth = await openSpace(page, "", "realistic");
    await earth.evaluate((el, tokyo) => Reflect.set(el, "places", [{ id: "tokyo", ...tokyo, label: "Tokyo", kind: "here" }]), TOKYO);
    await untilStill(page);
    const { frames, ...end } = await flyCounted(earth);
    expect(end.reason).toBe("arrived");
    expect(end.held).toBe("zoom-max");
    expect((await flyOf(earth)).flying).toBe(false);
    expect(frames, "no frames of a move are asked for").toBeLessThanOrEqual(3);
    await untilStill(page);
    await expect.poll(() => offMiddle(earth), { timeout: 10_000 }).toBeLessThan(4);
  });
});
