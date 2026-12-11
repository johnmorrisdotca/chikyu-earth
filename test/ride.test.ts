import { test } from "vitest";
import assert from "node:assert/strict";
import { faceOffset, OUTSIDE_KM, outsidePose, ridePose, RIDE_FACES, RIDE_FOV, rideGlideMs, type RideFace, type RideInput, type RideLook, type RidePose } from "../src/space/ride.ts";
import { aboveAxes } from "../src/space/satellite-model.ts";

const dot = (a: number[], b: number[]): number => a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
const len = (a: number[]): number => Math.hypot(a[0]!, a[1]!, a[2]!);
const near = (a: number, b: number, tol: number, what: string): void => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a} vs ${b}`);
/** Something like the ISS: 420 km up over the +x axis, going along -z. */
const iss: RideInput = { position: [1.066, 0, 0], velocity: [0, 0.2, -7.66], look: "down", yaw: 0, tilt: 0, zoom: 1 };

test("looking down, the camera looks at the Earth's centre with the way it is going at the top of the picture", () => {
  const pose = ridePose(iss);
  near(pose.forward[0], -1, 1e-9, "forward is toward the Earth");
  near(len(pose.forward), 1, 1e-9, "forward is a unit vector");
  near(len(pose.up), 1, 1e-9, "up is a unit vector");
  near(dot(pose.forward, pose.up), 0, 1e-9, "up is square to forward");
  assert.ok(pose.up[2] < -0.99, `the way it goes (-z) is up in the picture: ${pose.up}`);
  assert.deepEqual(pose.position, [1.066, 0, 0]);
  near(pose.fov, RIDE_FOV, 1e-9, "the natural field of view");
  near(pose.earthRadiusDegrees, 69.7, 0.2, "the Earth's radius seen from 420 km");
});

test("the part of the way it goes that points at the Earth is ignored", () => {
  const sideways = ridePose({ ...iss, velocity: [-3, 0.2, -7.66] });
  const plain = ridePose(iss);
  for (let i = 0; i < 3; i += 1) near(sideways.up[i]!, plain.up[i]!, 1e-9, "up");
});

test("the horizon look tips the camera forward until the horizon is a little above the middle", () => {
  const pose = ridePose({ ...iss, look: "horizon" });
  // the horizon is 69.7 degrees from straight down; the camera is tipped 12 degrees short of it
  near((Math.acos(-pose.forward[0]) * 180) / Math.PI, 69.7 - 12, 0.3, "angle from straight down");
  assert.ok(pose.forward[2] < 0, "tipped towards the way it goes");
  near(dot(pose.forward, pose.up), 0, 1e-9, "up is square to forward");
  const far = ridePose({ position: [10, 0, 0], velocity: [0, 0, 1], look: "horizon", yaw: 0, tilt: 0, zoom: 1 });
  near((Math.acos(-far.forward[0]) * 180) / Math.PI, 0, 1e-9, "from far away the horizon is the picture's edge, so it looks down");
});

test("zoom narrows the view", () => {
  near(ridePose({ ...iss, zoom: 2 }).fov, RIDE_FOV / 2, 1e-9, "twice the zoom, half the field of view");
  assert.equal(ridePose({ ...iss, zoom: 1000 }).fov, 1.5);
  near(ridePose({ ...iss, zoom: 40 }).fov, RIDE_FOV / 40, 1e-9, "a zoom of 40, the most a ride takes, is a field of 1.5 degrees");
  assert.equal(ridePose({ ...iss, zoom: 0.0001 }).fov, 100);
  assert.equal(ridePose({ ...iss, tilt: 400, yaw: 400 }).forward.every(Number.isFinite), true);
});

test("a drag right (yaw) turns the camera left and a drag up (tilt) tips it towards the bottom of the picture, so the ground follows the pointer", () => {
  // looking down over +x with the way it goes (-z) at the top: the picture's left is +y, its bottom is +z
  const clean: RideInput = { ...iss, velocity: [0, 0, -7.66] };
  const right = ridePose({ ...clean, yaw: 40 });
  assert.ok(right.forward[1] > 0.1, `looks to the picture's left: ${right.forward}`);
  near(right.forward[2], 0, 1e-9, "and not along the way it goes");
  const up = ridePose({ ...clean, tilt: 20 });
  assert.ok(up.forward[2] > 0.1, `looks towards the picture's bottom: ${up.forward}`);
  near(up.forward[1], 0, 1e-9, "and not sideways");
  for (const pose of [right, up]) {
    near(len(pose.forward), 1, 1e-9, "forward is a unit vector");
    near(len(pose.up), 1, 1e-9, "up is a unit vector");
    near(dot(pose.forward, pose.up), 0, 1e-9, "up is square to forward");
  }
});

test("the angle for each pixel of a drag follows the field of view, so the ground keeps pace with the pointer at any zoom", () => {
  const angle = (zoom: number): number => (Math.acos(-ridePose({ ...iss, yaw: 30, zoom }).forward[0]) * 180) / Math.PI;
  near(angle(1), 30 * 1.5 * (RIDE_FOV / 180), 1e-6, "at zoom 1");
  near(angle(2), angle(1) / 2, 1e-6, "twice the zoom, half the angle");
});

/** The cosine of the angle from straight up (the local vertical, from the Earth's centre through the camera) to a direction. */
const upness = (position: number[], v: number[]): number => dot(v, position) / len(position);
const cross = (a: number[], b: number[]): number[] => [a[1]! * b[2]! - a[2]! * b[1]!, a[2]! * b[0]! - a[0]! * b[2]!, a[0]! * b[1]! - a[1]! * b[0]!];
const horizonIss: RideInput = { ...iss, velocity: [0, 0, -7.66], look: "horizon" };
/** The yaw that turns the camera by `degrees` at zoom 1 (a drag across the view is 180 and turns it 90). */
const yawFor = (degrees: number): number => degrees / (1.5 * (RIDE_FOV / 180));

test("the horizon look keeps the horizon level through a whole turn: the picture's right is never up or down, and its up always has some of the sky in it", () => {
  for (let degrees = 0; degrees <= 360; degrees += 15) {
    const pose = ridePose({ ...horizonIss, yaw: yawFor(degrees) });
    const right = cross(pose.forward, pose.up);
    near(upness(iss.position, right), 0, 1e-9, `no roll at ${degrees} degrees`);
    assert.ok(upness(iss.position, pose.up) > 0.3, `up is above the horizontal at ${degrees} degrees`);
    near(len(pose.forward), 1, 1e-9, "forward is a unit vector");
    near(dot(pose.forward, pose.up), 0, 1e-9, "up is square to forward");
    // the tip down does not change with the turn: the camera only goes round
    near(upness(iss.position, pose.forward), upness(iss.position, ridePose(horizonIss).forward), 1e-9, `the same tip at ${degrees} degrees`);
  }
});

test("a sideways drag turns the camera the whole way round: 90, 180, 270 and 360 degrees from the way it goes", () => {
  const ahead = [0, 0, -1];
  const heading = (degrees: number): number[] => {
    const pose = ridePose({ ...horizonIss, yaw: yawFor(degrees) });
    const flat = [pose.forward[0]!, pose.forward[1]!, pose.forward[2]!];
    const lift = upness(iss.position, flat);
    return flat.map((n, i) => n - lift * [1, 0, 0][i]!);
  };
  const along = (degrees: number): number => dot(heading(degrees), ahead) / len(heading(degrees));
  near(along(0), 1, 1e-9, "at the start it looks the way it goes");
  near(along(90), 0, 1e-9, "at 90 it looks to the side");
  near(along(180), -1, 1e-9, "at 180 it looks back along the ground track, which runs away from the camera");
  near(along(270), 0, 1e-9, "at 270 it looks to the other side");
  near(along(360), 1, 1e-9, "and at 360 it is where it began");
  // a drag right turns the camera left (the ground follows the pointer): at 90 the picture looks along +y, the picture's left at the start
  assert.ok(ridePose({ ...horizonIss, yaw: yawFor(90) }).forward[1]! > 0.1, "the first quarter is to the left");
  assert.ok(ridePose({ ...horizonIss, yaw: yawFor(-90) }).forward[1]! < -0.1, "and a drag the other way is to the right");
});

test("up and down is only a tip: from straight down to a little above the horizon, with the heading kept and no roll", () => {
  const down = ridePose({ ...horizonIss, tilt: 1000 });
  near(upness(iss.position, down.forward), -1, 1e-9, "as far as straight down");
  near(upness(iss.position, cross(down.forward, down.up)), 0, 1e-9, "level");
  const high = ridePose({ ...horizonIss, tilt: -1000 });
  const degrees = (Math.asin(upness(iss.position, high.forward)) * 180) / Math.PI;
  near(degrees, 20, 1e-6, "20 degrees above the horizon at most");
  const turned = { ...horizonIss, yaw: yawFor(120) };
  for (const tilt of [-30, 0, 30, 60]) {
    const pose = ridePose({ ...turned, tilt });
    near(upness(iss.position, cross(pose.forward, pose.up)), 0, 1e-9, `no roll at tilt ${tilt}`);
    const flat = [pose.forward[0]! - upness(iss.position, pose.forward), pose.forward[1]!, pose.forward[2]!];
    const base = ridePose({ ...turned, tilt: 0 });
    const baseFlat = [base.forward[0]! - upness(iss.position, base.forward), base.forward[1]!, base.forward[2]!];
    near(dot(flat, baseFlat) / (len(flat) * len(baseFlat)), 1, 1e-9, `the heading does not move with the tip (tilt ${tilt})`);
  }
});

test("the horizon look from far away, where the horizon is the picture's edge, still turns about the vertical", () => {
  const far: RideInput = { position: [10, 0, 0], velocity: [0, 0, -1], look: "horizon", yaw: yawFor(90), tilt: 0, zoom: 1 };
  const pose = ridePose(far);
  near(pose.forward[0], -1, 1e-9, "it looks straight down");
  near(pose.up[1], 1, 1e-9, "and the picture's top is where it was turned to, to the left of the way it goes");
});

test("with no way of travel it still has a sensible up: north, or east at a pole", () => {
  const still = ridePose({ ...iss, velocity: [0, 0, 0] });
  near(still.up[1], 1, 1e-9, "north is up");
  const polar = ridePose({ position: [0, 1.2, 0], velocity: [0, 0, 0], look: "down", yaw: 0, tilt: 0, zoom: 1 });
  near(len(polar.up), 1, 1e-9, "a unit vector over the pole");
  near(dot(polar.up, polar.forward), 0, 1e-9, "and square to forward");
});

import { rideFov, rideTiltLimits, rideTurnDegrees } from "../src/space/ride.ts";

test("the turn is added up from the controls' wrapped yaw, so a whole turn round is a whole turn and a change of zoom swings nothing", () => {
  // the controls wrap yaw into -180..180: a drag round adds 150 at a time, and the page adds the turns up
  let total = 0;
  let yaw = 0;
  for (let step = 0; step < 10; step += 1) {
    const next = ((yaw + 150 + 180) % 360) - 180;
    const change = ((next - yaw + 540) % 360) - 180;
    total += rideTurnDegrees(change, 1);
    yaw = next;
  }
  near(total, 10 * 150 * 1.5 * (RIDE_FOV / 180), 1e-9, "the total is not wrapped");
  assert.ok(total > 360, "more than a whole turn");
  const before = ridePose({ ...horizonIss, turn: total });
  const zoomed = ridePose({ ...horizonIss, turn: total, zoom: 4 });
  // the heading is the same at both zooms
  const heading = (forward: number[]): number[] => forward.map((n, i) => n - dot(forward, [1, 0, 0]) * [1, 0, 0][i]!);
  const h1 = heading(before.forward);
  const h2 = heading(zoomed.forward);
  near(dot(h1, h2) / (len(h1) * len(h2)), 1, 1e-9, "a change of zoom does not turn the camera");
  near(rideFov(4), RIDE_FOV / 4, 1e-9, "and narrows the view");
  near(rideTurnDegrees(180, 6), rideTurnDegrees(180, 1) / 6, 1e-9, "a turn of the controls is smaller at a higher zoom");
});

test("a given turn is used in place of the yaw", () => {
  const byTurn = ridePose({ ...horizonIss, turn: 90, yaw: 123 });
  const byYaw = ridePose({ ...horizonIss, yaw: yawFor(90) });
  for (let i = 0; i < 3; i += 1) near(byTurn.forward[i]!, byYaw.forward[i]!, 1e-9, "forward");
});

test("the tilt that does something is from straight down to a little above the horizon, and a tilt past it is not needed", () => {
  const range = rideTiltLimits(1.066, "horizon", 1)!;
  assert.ok(range.min < 0 && range.max > 0);
  near(range.min, -34.9, 0.3, "up to 20 degrees above the horizon, in tilt");
  near(range.max, 38.5, 0.3, "and as far down as straight down");
  const top = ridePose({ ...horizonIss, tilt: range.min });
  const bottom = ridePose({ ...horizonIss, tilt: range.max });
  near(upness(iss.position, top.forward), Math.sin((20 * Math.PI) / 180), 1e-6, "the range's top is the highest the camera goes");
  near(upness(iss.position, bottom.forward), -1, 1e-6, "and its bottom is straight down");
  near(upness(iss.position, ridePose({ ...horizonIss, tilt: range.min - 30 }).forward), upness(iss.position, top.forward), 1e-9, "a tilt past the top changes nothing");
  assert.equal(rideTiltLimits(1.066, "down", 1), null, "the down look has no range");
  const narrow = rideTiltLimits(1.066, "horizon", 6)!;
  assert.ok(narrow.max > range.max * 3, "at a high zoom the same tilt moves less, so the range is wider");
});

test("the tilt range follows the facing: each one can tip from where it rests to straight down, and up to the highest the facing opens", () => {
  // the Below step of the site: facing up, 25 km under the satellite; and the satellite's own height, 420 km
  for (const distance of [1 + 25 / 6371, 1.066]) {
    const position: [number, number, number] = [distance, 0, 0];
    const rested = (face: RideFace | undefined, tilt: number, zoom = 1): RidePose => ridePose({ position, velocity: [0, 0, -7.66], look: "horizon", yaw: 0, tilt, zoom, ...(face ? { face } : {}) });
    const none = rideTiltLimits(distance, "horizon", 1)!;
    for (const face of [undefined, ...RIDE_FACES]) {
      const range = rideTiltLimits(distance, "horizon", 1, face)!;
      const what = `${face ?? "no facing"} at ${distance.toFixed(4)}`;
      assert.ok(range.min <= 0 && range.max > 0 || face === "down" && range.max === 0, `${what}: the resting tilt of 0 is inside ${range.min}..${range.max}`);
      // the highest the camera can look: 20 degrees above the horizon, or straight up when the facing is up
      const highest = face === "up" ? 1 : Math.sin((20 * Math.PI) / 180);
      near(upness(position, rested(face, range.min).forward), highest, 1e-6, `${what}: the top of the range`);
      near(upness(position, rested(face, range.max).forward), -1, 1e-6, `${what}: the bottom of the range is straight down`);
      // past either end nothing moves, and just inside either end something does
      near(upness(position, rested(face, range.min - 30).forward), upness(position, rested(face, range.min).forward), 1e-9, `${what}: past the top changes nothing`);
      near(upness(position, rested(face, range.max + 30).forward), -1, 1e-9, `${what}: past the bottom changes nothing`);
      assert.ok(Math.abs(upness(position, rested(face, range.max - 2).forward) - -1) > 1e-6, `${what}: a tilt just inside the bottom still moves the view`);
      if (face !== "up") assert.ok(Math.abs(upness(position, rested(face, range.min + 2).forward) - highest) > 1e-6, `${what}: a tilt just inside the top still moves the view`);
      // a facing other than up or down rests where there is none, so its range is the same
      if (face !== "up" && face !== "down") {
        near(range.min, none.min, 1e-9, `${what}: the same top`);
        near(range.max, none.max, 1e-9, `${what}: the same bottom`);
      }
    }
    // facing up from 25 km under the satellite: the whole way down, not the 40 degrees above the horizon that held the view before
    const up = rideTiltLimits(distance, "horizon", 1, "up")!;
    near(up.min, 0, 1e-9, "up cannot tip further up");
    assert.ok(up.max > none.max + 20, `up reaches straight down: ${up.max} against ${none.max}`);
    const down = rideTiltLimits(distance, "horizon", 1, "down")!;
    near(down.max, 0, 1e-9, "down cannot tip further down");
    assert.ok(down.min < -70, `down tips up to 20 degrees above the horizon: ${down.min}`);
  }
  assert.equal(rideTiltLimits(1.066, "down", 1, "up"), null, "the down look has no range, whatever the facing");
  assert.deepEqual(rideTiltLimits(1.066, "horizon", 3, null), rideTiltLimits(1.066, "horizon", 3), "no facing is the same as null");
});

test("an outside ride keeps the camera back as far as it is asked, 25 km by default, and never beyond half the height", () => {
  const at = ridePose({ position: [1.066, 0, 0], velocity: [0, 0, -7.66], look: "horizon", yaw: 0, tilt: 0, zoom: 1 });
  const back = (km?: number): number => outsidePose(at, "horizon", undefined, undefined, km).distance * 6371;
  near(OUTSIDE_KM, 25, 0, "the default");
  near(back(), 25, 1e-6, "by default");
  near(back(undefined), 25, 1e-6, "undefined is the default");
  near(back(60), 60, 1e-6, "60 km");
  near(back(5), 5, 1e-6, "5 km");
  near(back(0), 25, 1e-6, "0 is no distance: the default");
  near(back(Number.NaN), 25, 1e-6, "not a number: the default");
  near(back(1e6), 0.066 * 6371 * 0.5, 1e-6, "never more than half the height");
  const far = outsidePose(at, "horizon", undefined, undefined, 80).pose.position;
  const near25 = outsidePose(at, "horizon").pose.position;
  assert.ok(Math.hypot(far[0] - at.position[0], far[1] - at.position[1], far[2] - at.position[2]) > Math.hypot(near25[0] - at.position[0], near25[1] - at.position[1], near25[2] - at.position[2]) * 3, "the camera is further back");
});

test("a glide that follows the distance is between its shortest and longest, and longer for a longer way", () => {
  near(rideGlideMs(0), 800, 0, "no way: the shortest");
  near(rideGlideMs(10), 800, 0, "10 km: the shortest");
  near(rideGlideMs(1e9), 4000, 0, "past the Moon: the longest");
  near(rideGlideMs(25), 1164, 1, "25 km is about the old 1.2 s");
  near(rideGlideMs(3000), 3065, 1, "3,000 km takes about 3 s");
  let last = 0;
  for (const km of [0, 10, 25, 100, 1000, 3000, 10_000, 30_000, 400_000]) {
    const ms = rideGlideMs(km);
    assert.ok(ms >= last, `${km} km: ${ms} is not shorter than ${last}`);
    last = ms;
  }
  near(rideGlideMs(3000, 500, 2000), 500 + 1500 * (Math.log10(300) / 3.5), 1, "its own shortest and longest");
  near(rideGlideMs(3000, 3000, 1000), 3000, 0, "a longest below the shortest is the shortest");
  near(rideGlideMs(Number.NaN), 800, 0, "not a number: the shortest");
});

const unitOf = (a: number[]): number[] => {
  const n = len(a) || 1;
  return [a[0]! / n, a[1]! / n, a[2]! / n];
};
const angle = (a: number[], b: number[]): number => (Math.acos(Math.max(-1, Math.min(1, dot(unitOf(a), unitOf(b))))) * 180) / Math.PI;
const level = (vector: number[], radial: number[]): number[] => {
  const n = unitOf(radial);
  const along = dot(vector, n);
  return unitOf([vector[0]! - n[0]! * along, vector[1]! - n[1]! * along, vector[2]! - n[2]! * along]);
};

test("each facing from the body is within a degree of its direction, and reduced motion is not this file's clock", () => {
  const radial = unitOf(iss.position);
  const way = level(iss.velocity, radial);
  const left = unitOf([radial[1]! * way[2]! - radial[2]! * way[1]!, radial[2]! * way[0]! - radial[0]! * way[2]!, radial[0]! * way[1]! - radial[1]! * way[0]!]);
  const want: Record<RideFace, number[]> = {
    ahead: way,
    behind: way.map((n) => -n),
    left,
    right: left.map((n) => -n),
    down: radial.map((n) => -n),
    up: radial,
  };
  for (const face of RIDE_FACES) {
    const pose = ridePose({ ...iss, look: "horizon", face, yaw: 0, tilt: 0, turn: 0 });
    const got = face === "down" || face === "up" ? pose.forward : level(pose.forward, radial);
    assert.ok(angle(got, want[face]) <= 1, `${face} is ${angle(got, want[face]).toFixed(2)} degrees off`);
  }
});

test("above a satellite, down looks straight down and the other facings look along, across or away", () => {
  const place: [number, number, number] = [1.07, 0, 0];
  const velocity: [number, number, number] = [0, 0, -7.66];
  const radial = unitOf(place);
  const way = level(velocity, radial);
  const left = unitOf([radial[1]! * way[2]! - radial[2]! * way[1]!, radial[2]! * way[0]! - radial[0]! * way[2]!, radial[0]! * way[1]! - radial[1]! * way[0]!]);
  const want: Record<RideFace, number[]> = { ahead: way, behind: way.map((n) => -n), left, right: left.map((n) => -n), down: radial.map((n) => -n), up: radial };
  for (const face of RIDE_FACES) {
    const { yaw, tilt } = faceOffset(face);
    const view = aboveAxes(place, velocity, yaw, tilt);
    const forward = view.offset.map((n) => -n);
    const got = face === "down" || face === "up" ? forward : level(forward, radial);
    assert.ok(angle(got, want[face]) <= 1, `${face} is ${angle(got, want[face]).toFixed(2)} degrees off`);
  }
});

// A drag in an outside ride (MODULES-1374). The camera of an outside ride is 25 km back from the satellite. `orbit` took it round the satellite as it looked about (the satellite stayed in one place in the picture, and was seen from every side);
// `head` keeps the camera where it is behind and above the satellite and turns the view there, like turning your head.
const PIXELS = 720;
const sat: [number, number, number] = [1.066, 0, 0];
const way: [number, number, number] = [0, 0.1, -7.66];
const pose0 = (look: RideLook, yaw: number, tilt: number, zoom = 1, face?: RideFace): RidePose => ridePose({ position: sat, velocity: way, look, yaw, tilt, zoom, ...(face ? { face } : {}) });
/** The picture the camera at `pose` makes, `PIXELS` high: where the satellite is in it, in pixels from the picture's middle (right, down), or `null` behind the camera. */
function screenOf(pose: RidePose): { x: number; y: number } | null {
  const to = [sat[0] - pose.position[0], sat[1] - pose.position[1], sat[2] - pose.position[2]];
  const right = [pose.forward[1] * pose.up[2] - pose.forward[2] * pose.up[1], pose.forward[2] * pose.up[0] - pose.forward[0] * pose.up[2], pose.forward[0] * pose.up[1] - pose.forward[1] * pose.up[0]];
  const depth = dot(to, pose.forward);
  if (depth <= 0) return null;
  const focal = PIXELS / 2 / Math.tan((pose.fov / 2) * (Math.PI / 180));
  return { x: (dot(to, right) / depth) * focal, y: (-dot(to, pose.up) / depth) * focal };
}
const looks: RideLook[] = ["horizon", "down"];
const drags: [number, number][] = [[0, 0], [30, 0], [-90, 10], [180, 0], [0, 25], [0, -40], [120, -30]];

test("orbit, as before: the satellite stays at one place in the picture however far the drag turns", () => {
  for (const look of looks) {
    const rest = screenOf(outsidePose(pose0(look, 0, 0), look).pose)!;
    for (const [yaw, tilt] of drags) {
      const here = screenOf(outsidePose(pose0(look, yaw, tilt), look).pose);
      assert.ok(here, `${look} ${yaw},${tilt}: the satellite is in front of the camera`);
      assert.ok(Math.hypot(here.x - rest.x, here.y - rest.y) < 0.01, `${look} ${yaw},${tilt}: ${here.x},${here.y} against ${rest.x},${rest.y}`);
    }
  }
});

test("head: the camera keeps its place whatever the drag, and with no drag it is the picture of orbit", () => {
  for (const look of looks) {
    const rest = pose0(look, 0, 0);
    const kept = outsidePose(rest, look, undefined, rest).pose;
    const orbit = outsidePose(rest, look).pose;
    for (let i = 0; i < 3; i += 1) assert.ok(Math.abs(kept.position[i]! - orbit.position[i]!) < 1e-12, `${look}: at rest the two are the same camera`);
    const at = screenOf(kept)!;
    for (const [yaw, tilt] of drags) {
      const turned = pose0(look, yaw, tilt);
      const head = outsidePose(turned, look, undefined, rest);
      for (let i = 0; i < 3; i += 1) assert.ok(Math.abs(head.pose.position[i]! - kept.position[i]!) < 1e-12, `${look} ${yaw},${tilt}: the camera has not moved`);
      assert.deepEqual(head.pose.forward, turned.forward, "it looks where the drag says");
      assert.deepEqual(head.pose.up, turned.up, "with the pose's own up");
      assert.ok(Math.abs(head.distance * 6371 - 25) < 1e-6, "still 25 km from the satellite");
    }
    // the satellite is where it was framed with no drag
    assert.ok(Math.abs(at.x) < 0.01, `${look}: in the middle sideways`);
    if (look === "down") assert.ok(Math.abs(at.y) < 0.01, "straight below the camera, at the middle of the picture");
    else assert.ok(at.y > PIXELS * 0.3 && at.y < PIXELS / 2, `behind and above it, the satellite low in the picture: ${at.y}px below the middle of ${PIXELS}`);
  }
});

test("head: a small drag moves the satellite in the picture with the ground, a turn of the head, and not by the camera going round it", () => {
  const focal = PIXELS / 2 / Math.tan((RIDE_FOV / 2) * (Math.PI / 180));
  for (const look of looks) {
    const rest = pose0(look, 0, 0);
    const at = screenOf(outsidePose(rest, look).pose)!;
    // 5 degrees of the controls' yaw is a turn of 2.5 degrees at the natural zoom (a pixel and a half for each pixel of the drag, over the field of view)
    const turned = pose0(look, 5, 0);
    const head = screenOf(outsidePose(turned, look, undefined, rest).pose)!;
    const orbit = screenOf(outsidePose(turned, look).pose)!;
    assert.ok(Math.abs(orbit.x - at.x) < 0.01, "orbit holds it");
    const shift = Math.abs(head.x - at.x);
    const turn = focal * Math.tan(2.5 * (Math.PI / 180));
    // straight below the camera it moves as the ground does; low in the picture, where the turn is about the vertical, a little less
    if (look === "down") assert.ok(Math.abs(shift - turn) < 1, `${look}: the satellite moved ${shift.toFixed(1)}px, the ground ${turn.toFixed(1)}px`);
    else assert.ok(shift > turn * 0.4 && shift <= turn + 1, `${look}: the satellite moved ${shift.toFixed(1)}px, the ground ${turn.toFixed(1)}px`);
  }
});

test("head follows the facing and the zoom: the camera is put by the facing with no drag, and at any zoom", () => {
  for (const face of RIDE_FACES) {
    for (const zoom of [1, 4]) {
      const rest = pose0("horizon", 0, 0, zoom, face);
      const turned = pose0("horizon", 70, 8, zoom, face);
      const head = outsidePose(turned, "horizon", undefined, rest).pose;
      const orbit = outsidePose(rest, "horizon").pose;
      for (let i = 0; i < 3; i += 1) assert.ok(Math.abs(head.position[i]! - orbit.position[i]!) < 1e-12, `${face} at ${zoom}x`);
    }
  }
  const wide = screenOf(outsidePose(pose0("horizon", 0, 0, 1), "horizon", undefined, pose0("horizon", 0, 0, 1)).pose)!;
  const close = screenOf(outsidePose(pose0("horizon", 0, 0, 5), "horizon", undefined, pose0("horizon", 0, 0, 5)).pose)!;
  assert.ok(Math.abs(wide.y - close.y) < 0.01, "the zoom does not move the satellite at rest");
});
