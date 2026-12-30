// Areas and lines on the globe: the pure parts, and the layer against a recorded canvas.
import assert from "node:assert/strict";
import { test, vi } from "vitest";
import { attachAreas, placeUnder, type AreaInput } from "../src/areas/index.ts";
import type { OverlayElement, OverlayPose } from "../src/markers/index.ts";
import { project } from "../src/markers/project.ts";

const POSE: OverlayPose = { lon: 20, lat: 10, radius: 200, cx: 210, cy: 210, width: 420, height: 420, transform: "" };
const square = (id: string, lon: number, lat: number, size = 5): AreaInput => ({ id, fill: "red", shape: { type: "Polygon", coordinates: [[[lon - size, lat - size], [lon - size, lat + size], [lon + size, lat + size], [lon + size, lat - size], [lon - size, lat - size]]] } });

/** Just enough of a page to stand a layer in: what the canvas was told, and the overlay's listener. */
function page(): { element: OverlayElement; calls: string[]; points: [number, number][]; pose: (next: OverlayPose) => void; canvases: number; press: (x: number, y: number, moved?: number) => void; heard: unknown[] } {
  const calls: string[] = [];
  const points: [number, number][] = [];
  const context = new Proxy({} as Record<string, unknown>, {
    get: (_, name) => (...args: number[]) => {
      calls.push(String(name));
      if (name === "moveTo" || name === "lineTo") points.push([args[0]!, args[1]!]);
    },
    set: () => true,
  });
  const canvas = { style: {}, setAttribute: () => undefined, getContext: () => context, remove: () => { out.canvases -= 1; } };
  let listener: ((pose: OverlayPose) => void) | null = null;
  const own = new EventTarget();
  const screen = new EventTarget();
  vi.stubGlobal("window", screen);
  const heard: unknown[] = [];
  own.addEventListener("chikyu-area-click", (event) => heard.push((event as CustomEvent).detail));
  const element = Object.assign(own, {
    ownerDocument: { createElement: () => canvas },
    getBoundingClientRect: () => ({ left: 0, top: 0 }),
    overlay: {
      pose: POSE,
      overlayRoot: { prepend: () => { out.canvases += 1; }, querySelectorAll: () => [] },
      subscribe: (next: (pose: OverlayPose) => void) => {
        listener = next;
        return () => { listener = null; };
      },
    },
  }) as unknown as OverlayElement;
  const pointer = (type: string, x: number, y: number): Event => Object.assign(new Event(type), { clientX: x, clientY: y, button: 0, isPrimary: true });
  const out = { element, calls, points, canvases: 0, heard, pose: (next: OverlayPose) => listener?.(next), press: (x: number, y: number, moved = 0) => {
    own.dispatchEvent(pointer("pointerdown", x, y));
    screen.dispatchEvent(pointer("pointerup", x + moved, y));
  } };
  return out;
}

test("placeUnder is the reverse of project, and beside the Earth it is null", () => {
  for (const [lon, lat] of [[20, 10], [-40, 50], [80, -30], [175, 80]] as const) {
    const at = project(lon, lat, POSE);
    if (at.z <= 0) continue;
    const back = placeUnder(at.x, at.y, POSE)!;
    assert.ok(Math.abs(back.lon - lon) < 1e-6 && Math.abs(back.lat - lat) < 1e-6, `${lon},${lat}`);
  }
  assert.equal(placeUnder(5, 5, POSE), null);
  assert.ok(Math.abs(placeUnder(300, 210, { ...POSE, lon: 179, lat: 0 })!.lon) <= 180);
});

test("an area is found from inside it, the last drawn first, whichever way it is wound", () => {
  const areas = attachAreas(page().element);
  const turned = square("turned", 60, 0);
  const rings = (turned.shape as { coordinates: number[][][] }).coordinates;
  areas.set([square("under", 20, 10, 10), square("over", 20, 10), { ...turned, shape: { type: "Polygon", coordinates: rings.map((ring) => [...ring].reverse()) } }, { id: "line", line: "blue", shape: { type: "LineString", coordinates: [[0, 0], [90, 0]] } }]);
  assert.equal(areas.at(20, 10)?.id, "over");
  assert.equal(areas.at(28, 10)?.id, "under");
  assert.equal(areas.at(60, 0)?.id, "turned");
  assert.equal(areas.at(45, 0), null, "a line has no inside");
});

test("an area behind the Earth is not drawn, and a move of the last picture draws nothing", () => {
  const { element, calls, pose } = page();
  const areas = attachAreas(element);
  areas.set([square("behind", -160, -10)]);
  assert.ok(!calls.includes("fill"));
  areas.set([square("front", 20, 10)]);
  assert.equal(calls.filter((name) => name === "fill").length, 1);
  const drawn = areas.stats.renders;
  pose({ ...POSE, transform: "scale(1.1)" });
  assert.equal(areas.stats.renders, drawn);
  pose({ ...POSE, lon: 25 });
  assert.equal(areas.stats.renders, drawn + 1);
});

test("a long line bends with the globe", () => {
  const { element, points } = page();
  attachAreas(element).set([{ id: "parallel", line: "blue", shape: { type: "LineString", coordinates: [[-10, 50], [50, 50]] } }]);
  assert.ok(points.length > 10);
  const middle = points[Math.floor(points.length / 2)]!;
  assert.ok(middle[1] < points[0]![1] - 5, "a great circle rises toward the pole");
});

test("a press gives the place and its area, a turn gives nothing, and detach leaves nothing behind", () => {
  const made = page();
  const areas = attachAreas(made.element);
  areas.set([square("here", 20, 10)]);
  made.press(210, 210);
  made.press(210, 210, 30);
  made.press(2, 2);
  assert.equal(made.heard.length, 1);
  const { lon, lat, area, areas: from } = made.heard[0] as { lon: number; lat: number; area: AreaInput; areas: unknown };
  assert.equal(from, areas);
  assert.deepEqual([Math.round(lon), Math.round(lat), area.id], [20, 10, "here"]);
  areas.detach();
  made.press(210, 210);
  assert.equal(made.heard.length, 1);
  assert.equal(made.canvases, 0);
});
