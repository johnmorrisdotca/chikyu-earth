// Things that stand on the globe: how they are held, which are drawn, and what a press finds.
import assert from "node:assert/strict";
import * as three from "three";
import { test } from "vitest";
import { createStandingLayer, newStandingState, type StandingItem } from "../src/standing/layer.ts";
import { attachStanding, type StandingElement } from "../src/standing/index.ts";
import { pickStanding, standingPose } from "../src/standing/pose.ts";

const near = (a: number, b: number, by = 1e-9): void => assert.ok(Math.abs(a - b) < by, `${a} is not ${b}`);
const dot = (a: readonly number[], b: readonly number[]): number => a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
const HERE = { lon: 0, lat: 0 };
const tower = (id: string, lon: number, lat: number, more: Partial<StandingItem> = {}): StandingItem => ({ id, lon, lat, height: 0.2, tall: 10, object: new three.Mesh(new three.BoxGeometry(2, 10, 2), new three.MeshStandardMaterial()), ...more });
const VIEW = { look: HERE, radius: 300, cx: 400, cy: 400 };

test("a place under the view is in the middle, one 90 degrees east on the right edge, the pole at the top", () => {
  for (const [lon, lat, want] of [[0, 0, [0, 0, 1]], [90, 0, [1, 0, 0]], [0, 90, [0, 1, 0]]] as const) standingPose({ lon, lat }, HERE).foot.forEach((v, i) => { near(v, want[i]!); });
});

test("the foot agrees with three.js turning the Earth the way the picture does", () => {
  const look = { lon: 139.7, lat: 35.7 };
  const place = { lon: 121.5, lat: 31.2 };
  const RAD = Math.PI / 180;
  const v = new three.Vector3(Math.cos(place.lat * RAD) * Math.sin(place.lon * RAD), Math.sin(place.lat * RAD), Math.cos(place.lat * RAD) * Math.cos(place.lon * RAD));
  v.applyEuler(new three.Euler(look.lat * RAD, -look.lon * RAD, 0, "XYZ"));
  const { foot } = standingPose(place, look);
  near(foot[0], v.x);
  near(foot[1], v.y);
  near(foot[2], v.z);
});

test("a thing points straight out with no lean, about 45 degrees up the screen in the middle with it, and straight out at the edge", () => {
  assert.deepEqual(standingPose(HERE, HERE, 0).up, [0, 0, 1]);
  const { up } = standingPose(HERE, HERE);
  near(up[1], Math.SQRT1_2);
  near(up[2], Math.SQRT1_2);
  near(standingPose({ lon: 90, lat: 0 }, HERE).up[0], 1);
});

test("its three directions stay square to each other all over the near side", () => {
  for (let lon = -85; lon <= 85; lon += 17) for (let lat = -80; lat <= 80; lat += 16) {
    const { up, side, front } = standingPose({ lon, lat }, HERE);
    for (const v of [up, side, front]) near(Math.hypot(...v), 1, 1e-6);
    near(dot(up, side), 0, 1e-6);
    near(dot(up, front), 0, 1e-6);
  }
});

test("a press finds the nearest one within reach, and nothing away from all of them", () => {
  const spots = [{ id: "a", x: 100, y: 100, topX: 100, topY: 40, wide: 10 }, { id: "b", x: 130, y: 100, topX: 130, topY: 40, wide: 10 }];
  assert.equal(pickStanding(spots, 104, 70), "a");
  assert.equal(pickStanding(spots, 124, 70), "b");
  assert.equal(pickStanding(spots, 300, 70), null);
});

test("the layer draws those on the near side, hides the far side, and keeps crowded ones for closer in", () => {
  const scene = new three.Scene();
  const state = newStandingState();
  for (const one of [tower("a", 0, 0), tower("beside", 0.5, 0), tower("far", 180, 0), tower("east", 40, 10)]) state.items.set(one.id, one);
  const layer = createStandingLayer(three, scene, state, () => undefined);
  layer.sync(VIEW);
  assert.deepEqual(state.spots.map((one) => one.id), ["a", "east"]);
  state.options = { first: "beside" };
  layer.sync(VIEW);
  assert.deepEqual(state.spots.map((one) => one.id), ["beside", "east"]);
  layer.sync({ ...VIEW, radius: 9000 });
  assert.ok(state.spots.some((one) => one.id === "a") && state.spots.some((one) => one.id === "beside"));
  layer.dispose();
  assert.equal(scene.children.length, 0);
});

test("close in, the tallest stays at its greatest size on the screen and the others keep their share of it", () => {
  const state = newStandingState();
  state.items.set("tall", tower("tall", 90, 0));
  state.items.set("short", tower("short", 80, 0, { height: 0.1 }));
  state.options = { mostPixels: 200, lean: 0 };
  const layer = createStandingLayer(three, new three.Scene(), state, () => undefined);
  layer.sync({ ...VIEW, look: { lon: 0.001, lat: 0 }, radius: 5000 });
  const [tall, short] = ["tall", "short"].map((id) => state.spots.find((one) => one.id === id)!);
  near(tall!.topX - tall!.x, 200, 0.1);
  near(short!.topX - short!.x, 100 * Math.sin((80 * Math.PI) / 180), 0.1);
  layer.dispose();
});

test("a model that is made when it is first seen asks for one draw, and is let go with the layer; one that fails is told of and left out", async () => {
  const state = newStandingState();
  let draws = 0;
  let freed = 0;
  const told: string[] = [];
  state.onError = (id) => told.push(id);
  const made = new three.Mesh(new three.BoxGeometry(1, 10, 1), new three.MeshStandardMaterial());
  made.geometry.addEventListener("dispose", () => { freed += 1; });
  state.items.set("bad", tower("bad", 30, 0, { object: () => Promise.reject(new Error("no")) }));
  state.items.set("made", tower("made", 0, 0, { object: () => made }));
  const layer = createStandingLayer(three, new three.Scene(), state, () => { draws += 1; layer.sync(VIEW); });
  layer.sync(VIEW);
  assert.equal(state.spots.length, 0);
  await new Promise((next) => setTimeout(next, 40));
  assert.deepEqual(told, ["bad"]);
  assert.deepEqual(state.spots.map((one) => one.id), ["made"]);
  assert.equal(draws, 2);
  layer.dispose();
  assert.equal(freed, 1);
});

test("without the lights the layer says what is missing", () => {
  assert.throws(() => createStandingLayer({ ...three, DirectionalLight: undefined } as never, new three.Scene(), newStandingState(), () => undefined), /DirectionalLight/);
});

/** An element with only what the handle uses. */
function fake(): { element: StandingElement; draws: () => number; press(x: number, y: number, to?: number): void; sent: string[] } {
  let draws = 0;
  const sent: string[] = [];
  const target = new EventTarget() as unknown as StandingElement;
  Object.assign(target, { getBoundingClientRect: () => ({ left: 10, top: 20 }), standing: { state: newStandingState(), request: () => { draws += 1; } } });
  target.addEventListener("chikyu-standing-click", (event) => sent.push((event as CustomEvent<{ id: string }>).detail.id));
  const at = (type: string, x: number, y: number): void => void target.dispatchEvent(Object.assign(new Event(type), { clientX: x, clientY: y, isPrimary: true }));
  return { element: target, draws: () => draws, sent, press: (x, y, to = x) => { at("pointerdown", x, y); at("pointerup", to, y); } };
}

test("the handle adds, takes off and changes with one draw each, and a press tells which one, but a drag does not", () => {
  const { element, draws, press, sent } = fake();
  const standing = attachStanding(element, { lean: 0.5 });
  standing.add(tower("a", 0, 0), tower("b", 10, 0));
  standing.set({ first: "b" });
  standing.remove("b");
  standing.remove("not there");
  assert.equal(draws(), 3);
  assert.deepEqual(element.standing.state.options, { lean: 0.5, first: "b" });
  element.standing.state.spots = [{ id: "a", x: 100, y: 100, topX: 100, topY: 40, wide: 10 }];
  assert.equal(standing.spots.length, 1);
  press(110, 90);
  press(110, 90, 160);
  press(400, 400);
  assert.deepEqual(sent, ["a"]);
  standing.clear();
  assert.equal(element.standing.state.items.size, 0);
  standing.detach();
  press(110, 90);
  assert.deepEqual(sent, ["a"]);
});

test("a thing with no place, or no size, is refused by name", () => {
  const standing = attachStanding(fake().element);
  assert.throws(() => standing.add(tower("lost", Number.NaN, 0)), /lost has no place/);
  assert.throws(() => standing.add(tower("flat", 0, 0, { height: 0 })), /flat needs a height/);
});
