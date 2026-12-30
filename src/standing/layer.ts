// The things that stand on the realistic Earth, in the same picture as the Earth, so the Earth hides what is behind it.
// Nothing here asks for a frame by itself: only a model that has just arrived does.
import type * as THREE from "three";
import type { ThreeParts } from "../realistic/textures.ts";
import type { GeoPoint } from "../types.ts";
import { standingPose, type StandingSpot } from "./pose.ts";

/**
 * One thing that stands on the Earth: its place, how tall it is drawn, and its three.js object.
 *
 * @example
 * ```ts
 * import { BoxGeometry, Mesh, MeshStandardMaterial } from "three";
 * import type { StandingItem } from "@johnmorrisdotca/chikyu-earth/standing";
 *
 * const tower: StandingItem = {
 *   id: "tower", lon: 2.2945, lat: 48.8583, height: 0.15, tall: 4,
 *   object: () => new Mesh(new BoxGeometry(1, 4, 1).translate(0, 2, 0), new MeshStandardMaterial({ color: "#c96" })),
 * };
 * console.log(tower.id);
 * ```
 */
export interface StandingItem {
  id: string;
  lon: number;
  lat: number;
  /** How tall it is drawn, in Earth radii: 0.2 is about 1,270 km. */
  height: number;
  /** The three.js object, or a function that makes it the first time it is in view. In units of its own, y up, its foot at 0 and its front towards +z. */
  object: THREE.Object3D | (() => THREE.Object3D | Promise<THREE.Object3D>);
  /** How tall the object is, in its own units. */
  tall: number;
  /** How wide it is in its own units, for a press on it: a quarter of `tall` unless given. */
  wide?: number;
}

/**
 * How all of them are drawn: their greatest size, how near two may stand, which comes first, how far they lean and what they reflect.
 *
 * @example
 * ```ts
 * import type { StandingOptions } from "@johnmorrisdotca/chikyu-earth/standing";
 *
 * const options: StandingOptions = { mostPixels: 200, apartPixels: 15, lean: 0.8 };
 * console.log(options.lean);
 * ```
 */
export interface StandingOptions {
  /** The tallest thing is drawn no taller than this many pixels: closer than that, all of them stay the size they are and move apart. 260 unless given. */
  mostPixels?: number;
  /** Of two things whose feet are nearer than this many pixels, only the one added first is drawn. 26 unless given. */
  apartPixels?: number;
  /** The id of the one that is always drawn where it is crowded: the one the reader chose. */
  first?: string;
  /** How far they tip towards the top of the screen in the middle of the globe: 0 not at all, 1 about 45 degrees. 1 unless given. */
  lean?: number;
  /** What shiny surfaces reflect, as a three.js environment picture. */
  environment?: THREE.Texture;
}

export interface StandingState {
  items: Map<string, StandingItem>;
  options: StandingOptions;
  /** What was drawn at the last draw. */
  spots: StandingSpot[];
  failed: boolean;
  onError?: (id: string, error: unknown) => void;
}

export const newStandingState = (): StandingState => ({ items: new Map(), options: {}, spots: [], failed: false });

export interface StandingLayer {
  sync(at: { look: GeoPoint; radius: number; cx: number; cy: number }): void;
  dispose(): void;
}

interface Held {
  item: StandingItem;
  holder: THREE.Group;
  object: THREE.Object3D | null;
  made: boolean;
}

function free(object: THREE.Object3D): void {
  object.traverse((part) => {
    const mesh = part as THREE.Mesh & { dispose?: () => void };
    mesh.geometry?.dispose();
    for (const material of [mesh.material ?? []].flat()) material.dispose();
    mesh.dispose?.();
  });
}

export function createStandingLayer(three: ThreeParts, scene: THREE.Scene, state: StandingState, invalidate: () => void): StandingLayer {
  if (!three.DirectionalLight || !three.AmbientLight || !three.Matrix4) throw new Error("the three.js passed in has no DirectionalLight, AmbientLight or Matrix4, which standing things need");
  // lit from the viewer's upper left wherever they are, so the ones on the night side are seen as well
  const lamp = new three.DirectionalLight(0xfff1dc, 2.6);
  lamp.position.set(-0.6, 0.8, 1);
  const soft = new three.AmbientLight(0xb9c8e6, 1.1);
  const root = new three.Group();
  root.add(lamp, soft);
  scene.add(root);
  const turn = new three.Matrix4();
  const held = new Map<string, Held>();
  let loading = false;
  let gone = false;

  const drop = (id: string, one: Held): void => {
    root.remove(one.holder);
    if (one.object && one.made) free(one.object);
    held.delete(id);
  };
  const take = (one: Held, object: THREE.Object3D): void => {
    one.object = object;
    one.holder.add(object);
  };
  const load = (one: Held): void => {
    const { object } = one.item;
    if (typeof object !== "function") {
      take(one, object);
      return;
    }
    if (loading) return;
    loading = true;
    one.made = true;
    // one at a time, each after a frame, so a globe full of them never holds the page up
    void new Promise((next) => setTimeout(next, 0))
      .then(object)
      .then(
        (made) => {
          if (gone || held.get(one.item.id) !== one) free(made);
          else take(one, made);
        },
        (error: unknown) => {
          state.items.delete(one.item.id);
          state.onError?.(one.item.id, error);
        },
      )
      .finally(() => {
        loading = false;
        if (!gone) invalidate();
      });
  };

  return {
    sync({ look, radius, cx, cy }) {
      const { mostPixels = 260, apartPixels = 26, lean = 1, environment, first } = state.options;
      scene.environment = environment ?? null;
      for (const [id, one] of held) if (state.items.get(id) !== one.item) drop(id, one);
      let tallest = 0;
      for (const item of state.items.values()) tallest = Math.max(tallest, item.height);
      const shrink = Math.min(1, mostPixels / (tallest * radius || 1));
      state.spots = [];
      const feet: { x: number; y: number }[] = [];
      const chosen = first === undefined ? undefined : state.items.get(first);
      for (const item of chosen ? new Set([chosen, ...state.items.values()]) : state.items.values()) {
        let one = held.get(item.id);
        if (!one) {
          one = { item, holder: new three.Group(), object: null, made: false };
          one.holder.matrixAutoUpdate = false;
          root.add(one.holder);
          held.set(item.id, one);
        }
        const { foot, up, side, front } = standingPose(item, look, lean);
        const x = cx + foot[0] * radius;
        const y = cy - foot[1] * radius;
        const height = item.height * shrink;
        // behind the edge, and too short to look over it
        const hidden = foot[2] < 0 && Math.hypot(foot[0], foot[1]) * (1 + height) < 1;
        const crowded = !hidden && feet.some((other) => Math.hypot(other.x - x, other.y - y) < apartPixels);
        one.holder.visible = !hidden && !crowded;
        if (!one.holder.visible) continue;
        feet.push({ x, y });
        if (!one.object) load(one);
        if (!one.object) continue;
        const scale = height / item.tall;
        turn.set(side[0] * scale, up[0] * scale, front[0] * scale, foot[0], side[1] * scale, up[1] * scale, front[1] * scale, foot[1], side[2] * scale, up[2] * scale, front[2] * scale, foot[2], 0, 0, 0, 1);
        one.holder.matrix.copy(turn);
        one.holder.matrixWorldNeedsUpdate = true;
        if (foot[2] > 0) state.spots.push({ id: item.id, x, y, topX: x + up[0] * height * radius, topY: y - up[1] * height * radius, wide: (item.wide ?? item.tall / 4) * scale * radius });
      }
    },
    dispose() {
      gone = true;
      for (const [id, one] of held) drop(id, one);
      scene.remove(root);
      scene.environment = null;
      lamp.dispose();
      soft.dispose();
      state.spots = [];
    },
  };
}
