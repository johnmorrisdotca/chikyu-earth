// Areas and lines over the globe, for either look: `attachAreas(element)` for `<chikyu-earth>` or `<chikyu-earth-realistic>`. One canvas under the markers, drawn only when the view or the list changes.
import { geoArea, geoBounds, geoCentroid, geoContains, geoDistance, geoInterpolate, geoOrthographic, geoPath } from "d3-geo";
import type { Geometry, LineString, MultiLineString, MultiPolygon, Polygon, Position } from "geojson";
import type { OverlayElement, OverlayPose } from "../markers/layer.ts";
import { canvasRatio, type Pose } from "../markers/project.ts";

const RAD = Math.PI / 180;
/** A press that moved further than this many pixels was a turn of the globe. */
const PRESS_PX = 6;

/**
 * An area or a line on the Earth, in longitude and latitude: a country to colour, or a line such as the edge of a plate.
 *
 * @example
 * ```ts
 * import type { AreaInput } from "@johnmorrisdotca/chikyu-earth/areas";
 *
 * const equator: AreaInput = {
 *   id: "equator",
 *   shape: { type: "LineString", coordinates: [[-180, 0], [-90, 0], [0, 0], [90, 0], [180, 0]] },
 *   line: "#ffcc00",
 * };
 * console.log(equator.id);
 * ```
 */
export interface AreaInput {
  id: string;
  /** GeoJSON, in degrees. A polygon wound the wrong way round, which would cover the rest of the Earth, is turned. */
  shape: Polygon | MultiPolygon | LineString | MultiLineString;
  /** The colour inside, with its own transparency. None by default. */
  fill?: string;
  /** The colour of the line. None by default. */
  line?: string;
  /** The line's width in CSS pixels (1). */
  width?: number;
  /** Anything of the page's own. */
  data?: unknown;
}

/**
 * What the event `chikyu-area-click` carries: the point of the Earth that was pressed, and the area it is in, or null outside them all. It fires for every press on the globe that is not a turn.
 *
 * @example
 * ```ts
 * import type { AreaClickDetail } from "@johnmorrisdotca/chikyu-earth/areas";
 *
 * const say = (event: Event): string => {
 *   const { lon, lat, area } = (event as CustomEvent<AreaClickDetail>).detail;
 *   return `${area?.id ?? "nowhere"} at ${lon.toFixed(1)}, ${lat.toFixed(1)}`;
 * };
 * console.log(typeof say);
 * ```
 */
export interface AreaClickDetail {
  lon: number;
  lat: number;
  area: AreaInput | null;
  /** The layer that tells it. A globe with two has one of these events from each. */
  areas: Areas;
}

/**
 * The areas on one globe, as {@link attachAreas} gives them.
 *
 * @example
 * ```ts no-run
 * import { attachAreas, type Areas } from "@johnmorrisdotca/chikyu-earth/areas";
 *
 * const earth = document.querySelector("chikyu-earth")!;
 * const areas: Areas = attachAreas(earth);
 * areas.set([{ id: "tropic", shape: { type: "LineString", coordinates: [[-180, 23.4], [0, 23.4], [180, 23.4]] }, line: "#fc0" }]);
 * areas.detach();
 * ```
 */
export interface Areas {
  /** Draw these, in this order, in place of the ones before. */
  set(areas: readonly AreaInput[]): void;
  /** The area at a point, the last drawn first, or null. A line has no inside. */
  at(lon: number, lat: number): AreaInput | null;
  /** Areas on the globe and how many times they were drawn (for a page or a test). */
  readonly stats: { areas: number; renders: number };
  detach(): void;
}

/**
 * The longitude and latitude at a point of the screen, the reverse of `project`, or null beside the Earth.
 *
 * @param x - Pixels from the left of the element.
 * @param y - Pixels from its top.
 * @param pose - The view.
 * @returns The place in degrees, or null where the point is not on the disc.
 *
 * @example
 * ```ts
 * import { placeUnder } from "@johnmorrisdotca/chikyu-earth/areas";
 *
 * const pose = { lon: 139.7, lat: 35.7, radius: 200, cx: 210, cy: 210 };
 * console.log(placeUnder(210, 210, pose), placeUnder(0, 0, pose));
 * ```
 */
export function placeUnder(x: number, y: number, pose: Pose): { lon: number; lat: number } | null {
  const east = (x - pose.cx) / pose.radius;
  const north = (pose.cy - y) / pose.radius;
  const off = east * east + north * north;
  if (!(off <= 1)) return null;
  const near = Math.sqrt(1 - off);
  const phi = pose.lat * RAD;
  const lat = Math.asin(near * Math.sin(phi) + north * Math.cos(phi)) / RAD;
  const lon = pose.lon + Math.atan2(east, near * Math.cos(phi) - north * Math.sin(phi)) / RAD;
  return { lon: ((((lon + 180) % 360) + 360) % 360) - 180, lat };
}

/** The point a shape is round, the angle from it to the furthest of its own points, in radians, and each of its lines as points on a ball of radius 1: enough to draw it with no clipping while all of it faces the viewer. */
function measured(shape: Geometry): { middle: [number, number]; far: number; lines: Float64Array[] } {
  const middle = geoCentroid(shape);
  let far = 0;
  const lines: Float64Array[] = [];
  const visit = (part: unknown[]): void => {
    if (typeof (part[0] as unknown[])[0] !== "number") {
      for (const inner of part) visit(inner as unknown[]);
      return;
    }
    const line = new Float64Array(part.length * 3);
    (part as [number, number][]).forEach((point, i) => {
      far = Math.max(far, geoDistance(middle, point));
      line[i * 3] = Math.cos(point[1] * RAD) * Math.cos(point[0] * RAD);
      line[i * 3 + 1] = Math.cos(point[1] * RAD) * Math.sin(point[0] * RAD);
      line[i * 3 + 2] = Math.sin(point[1] * RAD);
    });
    lines.push(line);
  };
  visit((shape as Polygon).coordinates);
  return { middle, far, lines };
}

/** A long side has a point at least this often, in radians, so that it bends with the globe. */
const STEP = 3 * RAD;

const bent = (line: Position[]): Position[] =>
  line.flatMap((point, i) => {
    const before = line[i - 1] as [number, number] | undefined;
    const parts = before ? Math.ceil(geoDistance(before, point as [number, number]) / STEP) : 1;
    if (!before || parts <= 1) return [point];
    const along = geoInterpolate(before, point as [number, number]);
    return Array.from({ length: parts }, (_, n) => (n + 1 === parts ? point : along((n + 1) / parts)));
  });

/** The shape as it is drawn: long sides bent, and each polygon wound as d3-geo reads it. An outer ring that would hold more than half the Earth is the other way round. */
function prepared(shape: AreaInput["shape"]): Geometry {
  const right = (rings: Polygon["coordinates"]): Polygon["coordinates"] => (geoArea({ type: "Polygon", coordinates: rings }) > 2 * Math.PI ? rings.map((ring) => [...ring].reverse()) : rings);
  if (shape.type === "Polygon") return { type: "Polygon", coordinates: right(shape.coordinates).map(bent) };
  if (shape.type === "MultiPolygon") return { type: "MultiPolygon", coordinates: shape.coordinates.map((rings) => right(rings).map(bent)) };
  return shape.type === "LineString" ? { type: "LineString", coordinates: bent(shape.coordinates) } : { type: "MultiLineString", coordinates: shape.coordinates.map(bent) };
}

/**
 * Put areas and lines on a globe, under its markers, for either look. They turn with it, and are drawn again only when the view or the list changes. A press on the globe fires `chikyu-area-click` on the element, with the place and the area there.
 *
 * @param element - `<chikyu-earth>` or `<chikyu-earth-realistic>`, in the page.
 * @returns The areas: set them, ask which is at a point, or take them away.
 *
 * @example
 * ```ts no-run
 * import { attachAreas } from "@johnmorrisdotca/chikyu-earth/areas";
 * import { COUNTRIES } from "@johnmorrisdotca/chikyu-earth";
 *
 * const earth = document.querySelector("chikyu-earth")!;
 * const areas = attachAreas(earth);
 * const japan = COUNTRIES.features.find((one) => one.properties.alpha2 === "JP")!;
 * areas.set([{ id: "JP", shape: japan.geometry as never, fill: "rgb(255 90 90 / 60%)" }]);
 * earth.addEventListener("chikyu-area-click", (event) => console.log((event as CustomEvent).detail.area?.id));
 * ```
 */
export function attachAreas(element: OverlayElement): Areas {
  const host = element.overlay;
  const canvas = element.ownerDocument.createElement("canvas");
  canvas.className = "ca-canvas";
  canvas.setAttribute("aria-hidden", "true");
  Object.assign(canvas.style, { position: "absolute", inset: "0", width: "100%", height: "100%", pointerEvents: "none" });
  // over the layers already there, and under the markers
  const below = [...host.overlayRoot.querySelectorAll(":scope > .ca-canvas")].at(-1);
  if (below) below.after(canvas);
  else host.overlayRoot.prepend(canvas);
  // many small shapes on every turn are drawn faster by the processor than sent to the graphics card
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  let list: { area: AreaInput; shape: Geometry; bounds: [[number, number], [number, number]]; middle: [number, number]; far: number; lines: Float64Array[] }[] = [];
  let last = host.pose;
  let drawn = "";
  const stats = { areas: 0, renders: 0 };

  const render = (pose: OverlayPose | null): void => {
    if (!pose || !ctx) return;
    last = pose;
    canvas.style.transform = pose.transform;
    // between two pictures an element only moves the last one
    const view = [pose.lon, pose.lat, pose.radius, pose.cx, pose.cy, pose.width, pose.height].join();
    if (view === drawn || (list.length === 0 && stats.renders === 0)) return;
    drawn = view;
    stats.renders += 1;
    const ratio = canvasRatio(pose.width, pose.height, globalThis.devicePixelRatio || 1);
    const wide = Math.max(1, Math.round(pose.width * ratio));
    const high = Math.max(1, Math.round(pose.height * ratio));
    if (canvas.width !== wide || canvas.height !== high) {
      canvas.width = wide;
      canvas.height = high;
    }
    ctx.setTransform(wide / pose.width, 0, 0, high / pose.height, 0, 0);
    ctx.clearRect(0, 0, pose.width, pose.height);
    ctx.lineJoin = "round";
    const projection = geoOrthographic().rotate([-pose.lon, -pose.lat]).translate([pose.cx, pose.cy]).scale(pose.radius).precision(0).clipExtent([[-20, -20], [pose.width + 20, pose.height + 20]]);
    const path = geoPath(projection, ctx);
    const facing: [number, number] = [pose.lon, pose.lat];
    const [sinLon, cosLon, sinLat, cosLat] = [Math.sin(pose.lon * RAD), Math.cos(pose.lon * RAD), Math.sin(pose.lat * RAD), Math.cos(pose.lat * RAD)];
    for (const { area, shape, middle, far, lines } of list) {
      const away = geoDistance(facing, middle);
      if (away - far > Math.PI / 2) continue;
      ctx.beginPath();
      if (away + far > Math.PI / 2) path(shape);
      else
        for (const line of lines) {
          let atX = Number.NaN;
          let atY = Number.NaN;
          for (let i = 0; i < line.length; i += 3) {
            const toward = line[i]! * cosLon + line[i + 1]! * sinLon;
            const x = pose.cx + pose.radius * (line[i + 1]! * cosLon - line[i]! * sinLon);
            const y = pose.cy - pose.radius * (line[i + 2]! * cosLat - toward * sinLat);
            // a point nearer than a pixel to the last says nothing more, but the last of a line is always drawn
            if (Math.abs(x - atX) + Math.abs(y - atY) < 1 && i + 3 < line.length) continue;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
            atX = x;
            atY = y;
          }
        }
      if (area.fill && !shape.type.endsWith("LineString")) {
        ctx.fillStyle = area.fill;
        ctx.fill();
      }
      if (area.line) {
        ctx.strokeStyle = area.line;
        ctx.lineWidth = area.width ?? 1;
        ctx.stroke();
      }
    }
  };

  const at = (lon: number, lat: number): AreaInput | null => {
    for (let i = list.length - 1; i >= 0; i -= 1) {
      const { area, shape, bounds: [[west, south], [east, north]] } = list[i]!;
      if (shape.type.endsWith("LineString") || lat < south || lat > north || (west <= east ? lon < west || lon > east : lon < west && lon > east)) continue;
      if (geoContains(shape, [lon, lat])) return area;
    }
    return null;
  };

  // The shared controls capture the pointer, so a press is told from where it began and where it ends, seen on the window. A marker's own click, if it was attached first, is told first.
  let downX = 0;
  let downY = 0;
  const onUp = (event: PointerEvent): void => {
    if (!last || Math.hypot(event.clientX - downX, event.clientY - downY) > PRESS_PX) return;
    const box = element.getBoundingClientRect();
    const place = placeUnder(event.clientX - box.left, event.clientY - box.top, last);
    if (place) element.dispatchEvent(new CustomEvent<AreaClickDetail>("chikyu-area-click", { detail: { ...place, area: at(place.lon, place.lat), areas: layer }, bubbles: true, composed: true }));
  };
  const onDown = (event: PointerEvent): void => {
    window.removeEventListener("pointerup", onUp, true);
    // a second finger is a pinch
    if (!event.isPrimary || event.button !== 0) return;
    downX = event.clientX;
    downY = event.clientY;
    window.addEventListener("pointerup", onUp, { capture: true, once: true });
  };
  element.addEventListener("pointerdown", onDown);
  const stop = host.subscribe(render);

  const layer: Areas = {
    set(areas) {
      list = areas.map((area) => {
        const shape = prepared(area.shape);
        return { area, shape, bounds: geoBounds(shape), ...measured(shape) };
      });
      stats.areas = list.length;
      drawn = "";
      render(last ?? host.pose);
    },
    at,
    stats,
    detach() {
      stop();
      element.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp, true);
      canvas.remove();
    },
  };
  return layer;
}
