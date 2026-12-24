// What a page sets on an element stays: set before the element is on the page, while it is, and through being removed and put back. Chromium, drawn in software.
import { expect, test } from "@playwright/test";

const AT = Date.UTC(2026, 0, 2);
const CASES: [string, string, Record<string, unknown>][] = [
  ["/chikyu-earth/?look=realistic", "chikyu-earth-realistic", { time: AT, clouds: false, lights: false }],
  ["/chikyu-earth/?look=space", "chikyu-space", { time: AT, speed: 100, labels: false, orbits: false }],
  ["/chikyu-earth/flat.html", "chikyu-flat", { time: AT, speed: 100, paused: true }],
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
