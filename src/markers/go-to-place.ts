// Turning a view to one of its places, for `goToPlace` on `<chikyu-space>` and `<chikyu-earth-realistic>`: which place a page names, the yaw and tilt that bring it to the middle, and how long the turn takes.
import type { GeoPoint } from "../types.ts";
import type { Place } from "./places.ts";

/** How long the turn to a place takes, in milliseconds: slow enough to follow. */
export const PLACE_GLIDE_MS = 900;

/** The place a page names: by its id, else by its name in any case. */
export const findPlace = (places: readonly Place[], text: string): Place | undefined => {
  const name = text.trim().toLowerCase();
  return places.find((place) => place.id === text) ?? places.find((place) => place.label?.toLowerCase() === name);
};

/**
 * The yaw and tilt that bring a place to the middle of a view whose yaw and tilt 0 look at `base` (yaw turns west, tilt tips south), the yaw taken the shorter way round from the one now and the tilt
 * held to 90 either way, as the controls hold it.
 */
export function aimAt(base: GeoPoint, place: GeoPoint, now: { yaw: number; tilt: number }): { yaw: number; tilt: number } {
  const yaw = base.lon - place.lon;
  return { yaw: now.yaw + ((((yaw - now.yaw + 180) % 360) + 360) % 360) - 180, tilt: Math.max(-90, Math.min(90, base.lat - place.lat)) };
}
