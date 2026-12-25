// The attributes the two 3D elements read the same way.
import type { GeoPoint } from "../types.ts";
import type { CameraMode, LightMode } from "./earth.ts";

/** A `center` attribute, `"lon,lat"` in degrees, or `null` when it is not one. */
export const readCentre = (value: string | null): GeoPoint | null => {
  if (!value) return null;
  const [lon, lat] = value.split(",").map((part) => Number(part.trim()));
  if (!Number.isFinite(lon) || !Number.isFinite(lat) || Math.abs(lon!) > 180 || Math.abs(lat!) > 90) return null;
  return { lon: lon!, lat: lat! };
};

/** A `camera` attribute: `ground` or `sun`, else the camera held in the stars (the default: the Earth turns beneath it). */
export const readCamera = (value: string | null): CameraMode => (value === "ground" || value === "sun" ? value : "space");
/** A `light` attribute: `lit` or `boost`, else the true sun. */
export const readLight = (value: string | null): LightMode => (value === "lit" || value === "boost" ? value : "sun");

/**
 * A `speed` attribute: how many seconds pass for each real second.
 *
 * @param value - The attribute's text, or `null` when it is not there.
 * @returns The speed, or `null` when the value is empty or not a number (the clock then follows `time`: real time for "now", held for a date).
 *
 * @example
 * ```ts no-run
 * import { readSpeed } from "@johnmorrisdotca/chikyu-earth/realistic/element";
 *
 * console.log(readSpeed("86400"), readSpeed("-3600"), readSpeed(null));
 * ```
 */
export const readSpeed = (value: string | null): number | null => {
  if (value === null || value.trim() === "") return null;
  const speed = Number(value);
  return Number.isFinite(speed) ? speed : null;
};

/**
 * A `time` attribute: "now" (or none) follows the clock, else an ISO date such as 2026-06-21T12:00:00Z.
 *
 * @param value - The attribute's text, or `null` when it is not there.
 * @returns The moment in milliseconds since the Unix epoch, or `"now"` when the value is empty, `"now"` or not a date.
 *
 * @example
 * ```ts no-run
 * import { readTime } from "@johnmorrisdotca/chikyu-earth/realistic/element";
 *
 * console.log(readTime("2026-06-21T12:00:00Z"), readTime(null), readTime("tomorrow"));
 * ```
 */
export const readTime = (value: string | null): number | "now" => {
  if (value === null || value === "" || value === "now") return "now";
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? ms : "now";
};
