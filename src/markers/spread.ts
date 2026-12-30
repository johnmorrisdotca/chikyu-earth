// Which of many markers a globe has room for: the greatest first, and the lesser ones as it grows.
import type { MarkerInput } from "./types.ts";

const RAD = Math.PI / 180;

/**
 * Give each marker the size of globe it first fits on (`from`), so that a long list shows its greatest places on a small globe and more of them as the reader zooms in, with no clusters. A
 * marker fits when it is `gap` pixels or more from every marker of a higher `priority` (or, at the same priority, of an earlier place in the list). It
 * compares every pair: about 20 ms for 1,000 markers.
 *
 * @param markers - The places, each with its `priority`.
 * @param gap - The least distance between two marks, in CSS pixels at the middle of the globe. Default 40.
 * @returns New markers, the greatest first, each with its `from`.
 *
 * @example
 * ```ts
 * import { spreadMarkers } from "@johnmorrisdotca/chikyu-earth/markers";
 *
 * const [first, second] = spreadMarkers([
 *   { id: "narita", lon: 140.39, lat: 35.77, priority: 1 },
 *   { id: "haneda", lon: 139.78, lat: 35.55, priority: 2 },
 * ]);
 * console.log(first!.id, first!.from, second!.id, Math.round(second!.from!));
 * // haneda 0 narita 4228
 * ```
 */
export function spreadMarkers(markers: readonly MarkerInput[], gap = 40): MarkerInput[] {
  const kept: [number, number, number][] = [];
  return [...markers].sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0)).map((marker) => {
    const cos = Math.cos(marker.lat * RAD);
    const x = cos * Math.cos(marker.lon * RAD);
    const y = cos * Math.sin(marker.lon * RAD);
    const z = Math.sin(marker.lat * RAD);
    let nearest = Number.POSITIVE_INFINITY;
    for (const [kx, ky, kz] of kept) nearest = Math.min(nearest, (x - kx) ** 2 + (y - ky) ** 2 + (z - kz) ** 2);
    kept.push([x, y, z]);
    return { ...marker, from: gap / Math.sqrt(nearest) };
  });
}
