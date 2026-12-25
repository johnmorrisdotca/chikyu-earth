// What is painted on the flat map's picture under the dots: the sea and the land (or NASA's photo), the night, the Sun, home and the airports.
import { geoCircle, geoGraticule10, geoPath, type GeoProjection } from "d3-geo";
import { COUNTRIES } from "../countries.ts";
import type { PlacedAirport } from "./airports.ts";
import { pixelsPerDegree, projectFlat, wrapLongitude, type FlatView } from "./geometry.ts";
import { paintPhoto, type PhotoPictures } from "./photo.ts";

/** Where a mark was painted: once for each copy of the world in view. */
export interface MarkSpot {
  xs: number[];
  y: number;
  lon: number;
  lat: number;
}

export interface MapColours {
  sea: string;
  land: string;
  line: string;
  night: string;
  day: string;
  terminator: string;
  grid: string;
}

/** The ground and, when `sun` is where the Sun stands over the Earth (not `null`), the night side and the sunrise and sunset line. */
export function drawGround(ctx: CanvasRenderingContext2D, v: FlatView, projection: GeoProjection, c: MapColours, photo: PhotoPictures | null, sun: { lon: number; lat: number } | null, borders: boolean): void {
  ctx.fillStyle = c.sea;
  ctx.fillRect(0, 0, v.width, v.height);
  const path = geoPath(projection, ctx);
  if (photo) {
    // NASA's picture on the map, the borders thin and pale on it, then the night (the darkening and the city lights) over both
    paintPhoto(ctx, v, photo, sun, !borders ? null : () => {
      ctx.beginPath();
      path(COUNTRIES as never);
      ctx.strokeStyle = "rgba(255,255,255,0.32)";
      ctx.lineWidth = 0.6;
      ctx.stroke();
    });
  } else {
    ctx.beginPath();
    path(geoGraticule10());
    ctx.strokeStyle = c.grid;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.beginPath();
    path(COUNTRIES as never);
    ctx.fillStyle = c.land;
    ctx.fill();
    ctx.strokeStyle = c.line;
    ctx.lineWidth = 0.6;
    ctx.stroke();
  }
  if (!sun) return;
  if (!photo) {
    // the day side a little lighter, and the night side from the sunset line towards midnight in four bands, each darker
    ctx.beginPath();
    path(geoCircle().center([sun.lon, sun.lat]).radius(90).precision(2)());
    ctx.fillStyle = c.day;
    ctx.fill();
    const anti: [number, number] = [wrapLongitude(sun.lon + 180), -sun.lat];
    ctx.fillStyle = c.night;
    for (const radius of [90, 96, 102, 108]) {
      ctx.beginPath();
      path(geoCircle().center(anti).radius(radius).precision(2)());
      ctx.fill();
    }
  }
  // the sunrise and sunset line: 90 degrees from the point under the Sun, drawn as a line (not as the edge of a shape, which would be closed along the map's sides)
  ctx.beginPath();
  path({ type: "LineString", coordinates: geoCircle().center([sun.lon, sun.lat]).radius(90).precision(2)().coordinates[0]! });
  ctx.lineJoin = "round";
  ctx.lineWidth = 3.4;
  ctx.strokeStyle = "rgba(0,0,0,.4)";
  ctx.stroke();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = c.terminator;
  ctx.globalAlpha = photo ? 0.75 : 0.95;
  ctx.stroke();
  ctx.globalAlpha = 1;
}

/** The Sun's dot where it is in view, with `night` left as the fill for what is painted next. */
export function drawSun(ctx: CanvasRenderingContext2D, v: FlatView, sun: { lon: number; lat: number }, night: string, photo: boolean): MarkSpot | null {
  ctx.fillStyle = night;
  const at = projectFlat(v, sun.lon, sun.lat);
  const spot: MarkSpot = { xs: [], y: at.y, lon: sun.lon, lat: sun.lat };
  for (const x of [at.x, at.x - 360 * pixelsPerDegree(v), at.x + 360 * pixelsPerDegree(v)]) {
    if (x < -8 || x > v.width + 8) continue;
    spot.xs.push(x);
    ctx.beginPath();
    ctx.arc(x, at.y, 5, 0, Math.PI * 2);
    ctx.fillStyle = "#ffd54f";
    ctx.fill();
    // over a photo the dot has a dark edge and a pale ring round it, so it reads on cloud, desert and sea
    ctx.lineWidth = photo ? 2 : 1;
    ctx.strokeStyle = photo ? "rgba(0,0,0,.75)" : "rgba(0,0,0,.5)";
    ctx.stroke();
    if (photo) {
      ctx.beginPath();
      ctx.arc(x, at.y, 6.8, 0, Math.PI * 2);
      ctx.lineWidth = 1;
      ctx.strokeStyle = "rgba(255,255,255,.85)";
      ctx.stroke();
    }
    ctx.fillStyle = night;
  }
  return spot.xs.length > 0 ? spot : null;
}

/** A white diamond at home. */
export function drawHome(ctx: CanvasRenderingContext2D, v: FlatView, home: { lon: number; lat: number }): MarkSpot | null {
  const at = projectFlat(v, home.lon, home.lat);
  const wrap = 360 * pixelsPerDegree(v);
  const spot: MarkSpot = { xs: [], y: at.y, lon: home.lon, lat: home.lat };
  for (const x of [at.x, at.x - wrap, at.x + wrap]) {
    if (x < -10 || x > v.width + 10) continue;
    spot.xs.push(x);
    ctx.save();
    ctx.translate(x, at.y);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#0b1830";
    ctx.lineWidth = 2;
    ctx.strokeRect(-4.5, -4.5, 9, 9);
    ctx.fillRect(-4.5, -4.5, 9, 9);
    ctx.restore();
  }
  return spot.xs.length > 0 ? spot : null;
}

/** A small white mark with a dark edge for each airport placed, and with `codes` its IATA code beside it. */
export function drawAirportMarks(ctx: CanvasRenderingContext2D, placed: readonly PlacedAirport[], codes: boolean, dark: boolean): void {
  ctx.save();
  ctx.lineJoin = "round";
  ctx.font = "600 10px system-ui, sans-serif";
  ctx.textBaseline = "middle";
  for (const one of placed) {
    ctx.beginPath();
    ctx.arc(one.x, one.y, one.airport.tier === 1 ? 3 : 2.4, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = dark ? "rgba(0,0,0,.85)" : "rgba(4,8,18,.9)";
    ctx.stroke();
    if (codes) {
      ctx.lineWidth = 3;
      ctx.strokeStyle = "rgba(4,8,18,.8)";
      ctx.strokeText(one.airport.iata, one.x + 6, one.y);
      ctx.fillStyle = "#ffffff";
      ctx.fillText(one.airport.iata, one.x + 6, one.y);
    }
  }
  ctx.restore();
}
