// What an element is given by the page is not replaced or lost later: element sets by property, a group whose id has a colon, the chosen satellite's name after the element is put back.
import { expect, test } from "@playwright/test";
import { madeUp } from "../test/madeup-elements.ts";
import { routeElements } from "./recorded.ts";

test.use({ reducedMotion: "reduce" });

const SETS = madeUp("stations", 4, "2026-11-02T12:00:00");

for (const [address, tag] of [["/chikyu-earth/passes.html", "chikyu-passes"], ["/chikyu-earth/flat.html", "chikyu-flat"]] as const) {
  test(`${tag}: sets given by property are kept when the elements-src answer comes later`, async ({ page }) => {
    let answer = (): void => undefined;
    const held = new Promise<void>((resolve) => (answer = resolve));
    let asked = false;
    await page.route("**/held.json", async (route) => {
      asked = true;
      await held;
      await route.fulfill({ contentType: "application/json", body: JSON.stringify(SETS) });
    });
    await page.goto(address);
    await page.waitForFunction((name) => customElements.get(name), tag);
    await page.evaluate(([name, sets]) => {
      const el = document.createElement(name) as HTMLElement & { elements: unknown };
      el.id = "held";
      el.setAttribute("elements-src", `${location.origin}/chikyu-earth/held.json`);
      document.body.append(el);
      el.elements = [sets[0]];
    }, [tag, SETS] as const);
    await expect.poll(() => asked).toBe(true);
    const response = page.waitForResponse("**/held.json");
    answer();
    await (await response).finished();
    const count = await page.evaluate(async () => {
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      const el = document.getElementById("held") as HTMLElement & { elements: unknown[] };
      return el.elements.length;
    });
    expect(count).toBe(1);
  });
}

test("chikyu-passes: an offset from UTC that no clock has is not used, and the list is still drawn", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/chikyu-earth/passes.html");
  await page.waitForFunction(() => customElements.get("chikyu-passes"));
  await page.evaluate((sets) => {
    const el = document.createElement("chikyu-passes") as HTMLElement & { elements: unknown };
    el.id = "far";
    for (const [name, value] of [["latitude", "35"], ["longitude", "139"], ["from", "2026-11-02T12:00Z"], ["utc-offset", "1e20"], ["show", "all"]]) el.setAttribute(name!, value!);
    el.elements = sets;
    document.body.append(el);
  }, SETS);
  await expect.poll(() => page.evaluate(() => document.getElementById("far")!.shadowRoot!.textContent!.length)).toBeGreaterThan(40);
  expect(errors).toEqual([]);
});

test("chikyu-space: a group whose id has a colon is named in full when its satellites are gone", async ({ page }) => {
  await routeElements(page);
  // the demo makes the satellites; the test keeps hold of them to give them again under another id
  await page.addInitScript(() => {
    const define = customElements.define.bind(customElements);
    customElements.define = (name, made, options) => {
      if (name === "chikyu-space") {
        const own = made.prototype.setSatellites as (...given: unknown[]) => void;
        made.prototype.setSatellites = function (this: HTMLElement, ...given: unknown[]) {
          if (given[1]) Reflect.set(window, "__satellites", given[1]);
          own.apply(this, given);
        };
      }
      define(name, made, options);
    };
  });
  await page.goto("/chikyu-earth/?look=space&time=2026-11-02T18:00Z&speed=0&center=-100,40&sats=stations");
  await page.locator("chikyu-space[data-state=live]").waitFor({ timeout: 60_000 });
  await page.waitForFunction(() => Reflect.get(window, "__satellites"));
  const gone = await page.locator("chikyu-space").evaluate(async (el) => {
    const space = el as HTMLElement & { setSatellites(id: string, sets: unknown): void; labelSatellites(id: string): void };
    const seen: { visible: boolean; group: string }[] = [];
    el.addEventListener("chikyu-satellite-visibility", (event) => {
      const detail = (event as CustomEvent<{ visible: boolean; ref: { group: string } }>).detail;
      seen.push({ visible: detail.visible, group: detail.ref.group });
    });
    const until = async (done: () => boolean) => {
      while (!done()) await new Promise((next) => setTimeout(next, 100));
    };
    space.setSatellites("made:up", Reflect.get(window, "__satellites"));
    space.labelSatellites("made:up");
    await until(() => seen.some((one) => one.visible && one.group === "made:up"));
    space.setSatellites("made:up", null);
    await until(() => seen.some((one) => !one.visible));
    return seen.find((one) => !one.visible)!.group;
  });
  expect(gone).toBe("made:up");
});

test("chikyu-space: the chosen satellite is still named after the element is put back", async ({ page }) => {
  await routeElements(page);
  await page.goto("/chikyu-earth/?look=space&time=2026-11-02T18:00Z&speed=0&center=-100,40&sats=stations");
  await page.locator("chikyu-space[data-state=live]").waitFor({ timeout: 60_000 });
  const named = () => page.locator("chikyu-space").evaluate((el) => {
    const label = el.shadowRoot!.querySelector<HTMLElement>(".sp-sat:not([data-hover])");
    return label !== null && !label.hidden && (label.textContent ?? "") !== "";
  });
  await page.locator("chikyu-space").evaluate(async (el) => {
    const space = el as HTMLElement & { satelliteGroups: { count: number }[]; placeSatellite(ref: unknown): { occluded: boolean; edge: string | null } | null; selectSatellite(ref: unknown): void };
    while (!space.satelliteGroups.length) await new Promise((next) => setTimeout(next, 100));
    let index = 0;
    for (; index < space.satelliteGroups[0]!.count - 1; index += 1) {
      const at = space.placeSatellite({ group: "stations", index });
      if (at && !at.occluded && at.edge === null) break;
    }
    space.selectSatellite({ group: "stations", index });
  });
  await expect.poll(named, { timeout: 20_000 }).toBe(true);
  await page.locator("chikyu-space").evaluate((el) => {
    const parent = el.parentElement!;
    const next = el.nextSibling;
    el.remove();
    parent.insertBefore(el, next);
  });
  await expect.poll(named, { timeout: 20_000 }).toBe(true);
});

test("chikyu-passes: the focused row and the list's scroll are kept when a pass is pressed", async ({ page }) => {
  await page.goto("/chikyu-earth/passes.html");
  await page.waitForFunction(() => customElements.get("chikyu-passes"));
  await page.evaluate((sets) => {
    const el = document.createElement("chikyu-passes") as HTMLElement & { elements: unknown };
    el.id = "kept";
    for (const [name, value] of [["latitude", "51.5"], ["longitude", "0"], ["from", "2026-11-02T12:00:00Z"], ["days", "14"], ["show", "all"], ["min-altitude", "0"]] as const) el.setAttribute(name, value);
    document.body.append(el);
    el.elements = sets;
  }, SETS);
  const list = page.locator("#kept .list");
  const last = page.locator("#kept .row").last();
  await last.focus();
  const before = await list.evaluate((node) => node.scrollTop);
  expect(before).toBeGreaterThan(0);
  await page.keyboard.press("Enter");
  await expect(last).toHaveAttribute("aria-pressed", "true");
  await expect(last).toBeFocused();
  expect(await list.evaluate((node) => node.scrollTop)).toBe(before);
});
