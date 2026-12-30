// The edges of the Earth's plates on the globe, red and thick where one plate goes under another, and which two meet where a reader presses. Loaded only when they ask for it.
import { PLATE_EDGES, PLATE_NAMES, PLATES_CREDIT, type ChizuPlateEdge } from "@johnmorrisdotca/chizu/plates";
import { attachAreas, type Areas } from "../src/areas/index.ts";
import type { OverlayElement } from "../src/markers/index.ts";

const RAD = Math.PI / 180;
/** A press this near a line, in pixels, is a press on it. */
const REACH = 14;

export interface Plates {
  layer: Areas;
  credit: string;
  /** The two plates that meet at a pressed place, `under` the one that goes under `over`; null away from every edge. */
  at(lon: number, lat: number): { a: string; b: string; under?: string; over?: string } | null;
}

/** How far a place is from a line, in degrees, on the flat ground about the place: good for a few degrees. */
function away(lon: number, lat: number, line: ChizuPlateEdge["lines"][number]): number {
  const flat = Math.cos(lat * RAD);
  const near = line.map(([x, y]): [number, number] => [((((x - lon + 180) % 360) + 360) % 360 - 180) * flat, y - lat]);
  let least = Infinity;
  for (let i = 1; i < near.length; i += 1) {
    const [ax, ay] = near[i - 1]!;
    const [dx, dy] = [near[i]![0] - ax, near[i]![1] - ay];
    // a side that crosses the far side of the Earth is not one near the place
    if (Math.abs(dx) > 90) continue;
    const along = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)));
    least = Math.min(least, Math.hypot(ax + along * dx, ay + along * dy));
  }
  return least;
}

/** Draws the plates' edges. `signal` takes them away. */
export function showPlates(element: OverlayElement, ja: boolean, signal: AbortSignal): Plates {
  const layer = attachAreas(element);
  signal.addEventListener("abort", () => layer.detach(), { once: true });
  // the plates that go under last, so that their lines are on top
  const edges = [...PLATE_EDGES].sort((a, b) => Number(Boolean(a.under)) - Number(Boolean(b.under)));
  layer.set(edges.map((edge) => ({
    id: edge.id,
    shape: { type: "MultiLineString", coordinates: edge.lines.map((line) => line.map(([lon, lat]) => [lon, lat])) },
    line: edge.under ? "#ff6b57" : "#ffd166",
    width: edge.under ? 2.6 : 1.5,
  })));
  const named = (code: string): string => PLATE_NAMES[code]?.[ja ? "ja" : "en"] ?? code;
  return {
    layer,
    credit: PLATES_CREDIT[ja ? "ja" : "en"],
    at(lon, lat) {
      const radius = element.overlay.pose?.radius ?? 200;
      let best: ChizuPlateEdge | null = null;
      let least = REACH / radius / RAD;
      for (const edge of edges)
        for (const line of edge.lines) {
          const far = away(lon, lat, line);
          if (far < least) [best, least] = [edge, far];
        }
      if (!best) return null;
      const [a, b] = best.plates;
      const { under } = best;
      return { a: named(a), b: named(b), ...(under ? { under: named(under), over: named(under === a ? b : a) } : {}) };
    },
  };
}
