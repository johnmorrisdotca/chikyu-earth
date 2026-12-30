// Things that stand on the realistic Earth: `attachStanding(element)` puts any three.js object on the ground at a longitude and a latitude.
import type { StandingItem, StandingOptions, StandingState } from "./layer.ts";
import { pickStanding, type StandingSpot } from "./pose.ts";

export type { StandingSpot } from "./pose.ts";
export type { StandingItem, StandingOptions } from "./layer.ts";

/**
 * What `<chikyu-earth-realistic>` gives this entry (`element.standing`): its list of things, and a way to ask for a draw.
 *
 * @example
 * ```ts
 * import type { StandingHost } from "@johnmorrisdotca/chikyu-earth/standing";
 *
 * const count = (host: StandingHost): number => host.state.items.size;
 * console.log(typeof count);
 * ```
 */
export interface StandingHost {
  readonly state: StandingState;
  /** Asks for one draw. */
  request(): void;
}

/**
 * An element things can stand on: `<chikyu-earth-realistic>`.
 *
 * @example
 * ```ts
 * import { attachStanding, type StandingElement } from "@johnmorrisdotca/chikyu-earth/standing";
 *
 * const ready = (earth: StandingElement) => attachStanding(earth);
 * console.log(typeof ready);
 * ```
 */
export type StandingElement = HTMLElement & { standing: StandingHost };

/**
 * What the event `chikyu-standing-click` carries: the thing that was pressed.
 *
 * @example
 * ```ts
 * import type { StandingClickDetail } from "@johnmorrisdotca/chikyu-earth/standing";
 *
 * const say = (event: Event): string => (event as CustomEvent<StandingClickDetail>).detail.id;
 * console.log(typeof say);
 * ```
 */
export interface StandingClickDetail {
  id: string;
  item: StandingItem;
}

/**
 * The things on one Earth, as {@link attachStanding} gives them.
 *
 * @example
 * ```ts
 * import type { Standing } from "@johnmorrisdotca/chikyu-earth/standing";
 *
 * const choose = (standing: Standing, id: string): void => standing.set({ first: id });
 * console.log(typeof choose);
 * ```
 */
export interface Standing {
  /** Puts a thing on the Earth, or changes the one with its id. */
  add(...items: StandingItem[]): void;
  remove(id: string): void;
  clear(): void;
  /** Changes how they are all drawn. */
  set(options: StandingOptions): void;
  /** Those in sight at the last draw, with where they are in the element's box. */
  readonly spots: readonly StandingSpot[];
  /** Takes everything off, and the listeners. */
  detach(): void;
}

/** A press that moves further than this is a drag, in pixels. */
const STILL = 5;

/**
 * Stands three.js objects on a realistic Earth, much larger than life. They turn with it, the Earth hides those behind it, and nothing is drawn while nothing moves.
 *
 * A press on one sends `chikyu-standing-click` from the element, with its id and item. They cannot be reached with the keyboard: give the page a list or markers that say the same.
 *
 * @param element - A `<chikyu-earth-realistic>` in the page.
 * @param options - Their greatest size on the screen, how near two may stand, how far they lean, and what shiny surfaces reflect.
 * @returns The handle to add, take off and change them.
 *
 * @example
 * ```ts no-run
 * import { BoxGeometry, Mesh, MeshStandardMaterial } from "three";
 * import { attachStanding, type StandingElement } from "@johnmorrisdotca/chikyu-earth/standing";
 *
 * const standing = attachStanding(document.querySelector("chikyu-earth-realistic") as StandingElement);
 * const tower = new Mesh(new BoxGeometry(1, 4, 1).translate(0, 2, 0), new MeshStandardMaterial({ color: "#c96" }));
 * standing.add({ id: "tower", lon: 2.2945, lat: 48.8584, height: 0.15, tall: 4, object: tower });
 * ```
 */
export function attachStanding(element: StandingElement, options: StandingOptions = {}): Standing {
  const { state } = element.standing;
  state.options = { ...options };
  state.failed = false;
  const request = (): void => element.standing.request();
  let down: { x: number; y: number } | null = null;
  const at = (event: PointerEvent): string | null => {
    const box = element.getBoundingClientRect();
    return pickStanding(state.spots, event.clientX - box.left, event.clientY - box.top);
  };
  const onDown = (event: PointerEvent): void => {
    down = event.isPrimary ? { x: event.clientX, y: event.clientY } : null;
  };
  const onUp = (event: PointerEvent): void => {
    const still = down && Math.hypot(event.clientX - down.x, event.clientY - down.y) <= STILL;
    down = null;
    const id = still ? at(event) : null;
    const item = id === null ? undefined : state.items.get(id);
    if (item) element.dispatchEvent(new CustomEvent<StandingClickDetail>("chikyu-standing-click", { detail: { id: item.id, item }, bubbles: true, composed: true }));
  };
  element.addEventListener("pointerdown", onDown);
  element.addEventListener("pointerup", onUp);
  return {
    add(...items) {
      for (const item of items) {
        if (!Number.isFinite(item.lon) || !Number.isFinite(item.lat) || Math.abs(item.lat) > 90) throw new Error(`chikyu-earth: ${item.id} has no place on the Earth`);
        if (!(item.height > 0) || !(item.tall > 0)) throw new Error(`chikyu-earth: ${item.id} needs a height and a size of its own above 0`);
        state.items.set(item.id, item);
      }
      request();
    },
    remove(id) {
      if (state.items.delete(id)) request();
    },
    clear() {
      state.items.clear();
      request();
    },
    set(next) {
      state.options = { ...state.options, ...next };
      request();
    },
    get spots() {
      return state.spots;
    },
    detach() {
      state.items.clear();
      state.options = {};
      element.removeEventListener("pointerdown", onDown);
      element.removeEventListener("pointerup", onUp);
      request();
    },
  };
}
