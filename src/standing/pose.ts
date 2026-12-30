// How a thing stands on the globe as the picture sees it: where its foot is, which way it points and which way it faces. Pure: no three.js here.
import type { GeoPoint } from "../types.ts";

const RAD = Math.PI / 180;
type Vec = readonly [number, number, number];

/** Where a thing stands and how it is held, in the picture's own axes: x to the right, y up the screen, z towards the viewer; lengths in Earth radii. */
export interface StandingPose {
  /** The place on the ground. */
  foot: Vec;
  /** The way its top points. */
  up: Vec;
  /** The way its right side points. */
  side: Vec;
  /** The way its front points. */
  front: Vec;
}

const unit = (v: Vec): Vec => {
  const length = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / length, v[1] / length, v[2] / length];
};
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** A direction in the Earth's axes, turned as the Earth is when `look` is straight ahead. */
function seen(v: Vec, look: GeoPoint): Vec {
  const turn = -look.lon * RAD;
  const tip = look.lat * RAD;
  const x = v[0] * Math.cos(turn) + v[2] * Math.sin(turn);
  const z = -v[0] * Math.sin(turn) + v[2] * Math.cos(turn);
  return [x, v[1] * Math.cos(tip) - z * Math.sin(tip), v[1] * Math.sin(tip) + z * Math.cos(tip)];
}

/**
 * How a thing at `place` stands when the globe is seen from straight above `look`.
 *
 * A thing that points straight out of the ground is seen from its roof in the middle of the picture. `lean` tips it towards the top of the screen there, less and
 * less towards the edge, where it is seen from the side anyway: 0 leaves it straight, 1 is about 45 degrees in the middle.
 */
export function standingPose(place: GeoPoint, look: GeoPoint, lean = 1): StandingPose {
  const lat = place.lat * RAD;
  const lon = place.lon * RAD;
  const foot = seen([Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)], look);
  const east = seen([Math.cos(lon), 0, -Math.sin(lon)], look);
  const up = unit([foot[0], foot[1] + lean * Math.max(0, foot[2]), foot[2]]);
  const along = up[0] * east[0] + up[1] * east[1] + up[2] * east[2];
  const side = unit([east[0] - along * up[0], east[1] - along * up[1], east[2] - along * up[2]]);
  return { foot, up, side, front: cross(side, up) };
}

/**
 * Where a thing is on the screen: its foot and its top in CSS pixels in the element's box, and how wide it is.
 *
 * @example
 * ```ts
 * import type { StandingSpot } from "@johnmorrisdotca/chikyu-earth/standing";
 *
 * const tall = (spot: StandingSpot): number => Math.hypot(spot.topX - spot.x, spot.topY - spot.y);
 * console.log(tall({ id: "tower", x: 0, y: 0, topX: 0, topY: -80, wide: 20 }));
 * ```
 */
export interface StandingSpot {
  id: string;
  x: number;
  y: number;
  topX: number;
  topY: number;
  wide: number;
}

/** The thing under a point, the nearest to its middle line, or null. `reach` is how far outside its own width a press still counts. */
export function pickStanding(spots: readonly StandingSpot[], x: number, y: number, reach = 8): string | null {
  let best: string | null = null;
  let least = Number.POSITIVE_INFINITY;
  for (const spot of spots) {
    const dx = spot.topX - spot.x;
    const dy = spot.topY - spot.y;
    const t = Math.max(0, Math.min(1, ((x - spot.x) * dx + (y - spot.y) * dy) / (dx * dx + dy * dy || 1)));
    const off = Math.hypot(x - spot.x - t * dx, y - spot.y - t * dy);
    if (off <= spot.wide / 2 + reach && off < least) {
      least = off;
      best = spot.id;
    }
  }
  return best;
}
