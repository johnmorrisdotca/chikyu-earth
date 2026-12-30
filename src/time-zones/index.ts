// The Earth's time zones as areas to colour: each country, and in the widest countries each state or province, with the IANA zone it keeps. The clock, daylight time included, is the reader's own browser's.
// The shapes are chizu's (Natural Earth, public domain) and the zones kuni's (IANA's tzdb and Wikidata), an optional peer. Both load only when asked for.
import { geoArea, geoCentroid } from "d3-geo";
import type { MultiPolygon, Polygon, Position } from "geojson";

type Shape = Polygon | MultiPolygon;
type Rings = Position[][];

/**
 * A part of the Earth that keeps one clock: a country, a state or province, or one part of a country that keeps several.
 *
 * @example
 * ```ts
 * import type { ZoneArea } from "@johnmorrisdotca/chikyu-earth/time-zones";
 *
 * const title = (area: ZoneArea): string => (area.country ? `${area.name.en}, ${area.country.en}` : area.name.en);
 * console.log(typeof title);
 * ```
 */
export interface ZoneArea {
  /** `JP`, or `US-WA` for a region. */
  id: string;
  name: { en: string; ja: string };
  /** The country a region is in; null where the area is a country. */
  country: { en: string; ja: string } | null;
  /** The IANA zone: `America/Vancouver`. */
  zone: string;
  /** True where a part of the area may keep another clock. */
  estimated: boolean;
  shape: Shape;
}

/** The countries that keep several clocks and have their states or provinces in chizu. */
const BY_REGION = ["US", "CA", "RU", "MX", "BR", "AU"];
/** One clock by law, or no code of their own in the outlines. */
const ONE: Record<string, string> = { CN: "Asia/Shanghai", SOL: "Africa/Mogadishu", CYN: "Asia/Famagusta" };
/** Countries with no regions in chizu whose clock changes from west to east: each zone and the longitude it ends at, near the provinces' own edges. */
const CUTS: Record<string, readonly [string, number][]> = {
  ID: [["Asia/Jakarta", 114.5], ["Asia/Makassar", 125.5], ["Asia/Jayapura", 180]],
  CD: [["Africa/Kinshasa", 21.7], ["Africa/Lubumbashi", 180]],
  MN: [["Asia/Hovd", 94.5], ["Asia/Ulaanbaatar", 180]],
};
/** Points of a region closer together than this, in degrees, are drawn as one. */
const THIN = 0.12;

const polygonsOf = (shape: Shape): Rings[] => (shape.type === "Polygon" ? [shape.coordinates] : shape.coordinates);
const multi = (polygons: Rings[]): MultiPolygon => ({ type: "MultiPolygon", coordinates: polygons });

const thin = (ring: Position[]): Position[] => {
  let kept = ring[0]!;
  const out = ring.filter((point, i) => {
    if (i > 0 && i < ring.length - 1 && Math.hypot(point[0]! - kept[0]!, point[1]! - kept[1]!) < THIN) return false;
    kept = point;
    return true;
  });
  return out.length >= 4 ? out : ring;
};

/** d3-geo reads a sliver that crosses itself as all the Earth but the sliver. */
const insideOut = (rings: Rings): boolean => geoArea({ type: "Polygon", coordinates: rings }) > 2 * Math.PI;

/** Fewer points, or the same ones where fewer would turn a very small island inside out. */
const thinned = (rings: Rings): Rings => {
  const less = rings.map(thin);
  return insideOut(less) ? rings : less;
};

/** The part of a ring on one side of a meridian. */
const side = (ring: Position[], lon: number, east: boolean): Position[] => {
  const inside = (point: Position): boolean => (east ? point[0]! >= lon : point[0]! <= lon);
  const out: Position[] = [];
  for (let i = 0; i < ring.length - 1; i += 1) {
    const a = ring[i]!;
    const b = ring[i + 1]!;
    if (inside(a)) out.push(a);
    if (inside(a) !== inside(b)) out.push([lon, a[1]! + ((lon - a[0]!) / (b[0]! - a[0]!)) * (b[1]! - a[1]!)]);
  }
  return out.length < 3 ? [] : [...out, out[0]!];
};

const between = (shape: Shape, west: number, east: number): MultiPolygon =>
  multi(polygonsOf(shape).map((rings) => rings.map((ring) => side(side(ring, west, true), east, false)).filter((ring) => ring.length > 0)).filter((rings) => rings.length > 0));

/**
 * Every country and region with the time zone it keeps, to colour with `attachAreas`. It loads chizu's outlines and regions and kuni's zones, about 1.4 MB before compression. Antarctica, which has no clock of its own, is left out.
 *
 * Borders are drawn from Natural Earth's outlines and simplified, so a town near the edge of a zone may be coloured as its neighbour. Indonesia, the Democratic Republic of the Congo and Mongolia are cut along a meridian near the real line.
 *
 * @returns The areas, countries before regions.
 *
 * @example
 * ```ts
 * import { loadZoneAreas } from "@johnmorrisdotca/chikyu-earth/time-zones";
 *
 * const areas = await loadZoneAreas();
 * console.log(areas.find((area) => area.id === "US-WA")?.zone); // America/Los_Angeles
 * ```
 */
export async function loadZoneAreas(): Promise<ZoneArea[]> {
  const [{ default: world }, { loadDivisionsGeo }, { subdivisionTimeZone, timeZoneAt }] = await Promise.all([
    import("@johnmorrisdotca/chizu/world-geo"),
    import("@johnmorrisdotca/chizu/divisions-geo"),
    import("@johnmorrisdotca/kuni/zones"),
  ]);
  const zoneAt = (code: string, shape: Shape): { zone: string; estimated: boolean } | null => {
    const [lon, lat] = geoCentroid(shape);
    return timeZoneAt(code, { lon, lat });
  };
  const areas: ZoneArea[] = [];
  const regions = BY_REGION.map(async (code): Promise<ZoneArea[]> => {
    const found = await loadDivisionsGeo(code);
    const { name, nameJa } = world.features.find((one) => one.properties.code === code)!.properties;
    const country = { en: name, ja: nameJa };
    const seen = new Set<string>();
    return (found?.features ?? []).flatMap(({ geometry, properties: { iso, code: part, name: en, nameJa: ja = en } }): ZoneArea[] => {
      const shape = multi(polygonsOf(geometry as Shape).filter((rings) => !insideOut(rings)).map(thinned));
      const own = iso ?? `${code}-${part}`;
      // an island listed apart from its state (Lord Howe) may keep a clock of its own
      const held = (seen.has(own) ? null : subdivisionTimeZone(own)) ?? zoneAt(code, shape);
      const id = seen.has(own) ? `${own}:2` : own;
      seen.add(own);
      if (!held) return [];
      // a piece with no code has no name of its own, and one with another country's code is named without a country
      return [iso ? { id, name: { en, ja }, country: iso.startsWith(code) ? country : null, ...held, shape } : { id, name: country, country: null, ...held, shape }];
    });
  });
  for (const { geometry, properties } of world.features) {
    const { code } = properties;
    if (code === "AQ" || BY_REGION.includes(code)) continue;
    const shape = geometry as Shape;
    const named = { name: { en: properties.name, ja: properties.nameJa }, country: null };
    const cuts = CUTS[code];
    if (cuts) {
      cuts.forEach(([zone, east], i) => {
        areas.push({ id: `${code}:${i + 1}`, ...named, zone, estimated: true, shape: between(shape, cuts[i - 1]?.[1] ?? -180, east) });
      });
      continue;
    }
    if (ONE[code]) {
      areas.push({ id: code, ...named, zone: ONE[code], estimated: false, shape });
      continue;
    }
    // islands far apart may keep different clocks
    const parts = new Map<string, { polygons: Rings[]; estimated: boolean }>();
    for (const rings of polygonsOf(shape)) {
      const held = zoneAt(code, { type: "Polygon", coordinates: rings });
      if (!held) continue;
      const part = parts.get(held.zone) ?? { polygons: [], estimated: held.estimated };
      part.polygons.push(rings);
      parts.set(held.zone, part);
    }
    let n = 0;
    for (const [zone, { polygons, estimated }] of parts) {
      n += 1;
      areas.push({ id: parts.size > 1 ? `${code}:${n}` : code, ...named, zone, estimated, shape: multi(polygons) });
    }
  }
  return [...areas, ...(await Promise.all(regions)).flat()];
}

const formats = new Map<string, Intl.DateTimeFormat>();

/**
 * How far a zone's clock is ahead of UTC at a moment, in minutes, daylight time included.
 *
 * @param zone - An IANA zone.
 * @param date - The moment.
 * @returns Minutes, below 0 west of Greenwich.
 *
 * @example
 * ```ts
 * import { utcOffset } from "@johnmorrisdotca/chikyu-earth/time-zones";
 *
 * console.log(utcOffset("Asia/Tokyo", new Date("2026-12-30T00:00:00Z"))); // 540
 * console.log(utcOffset("Europe/London", new Date("2026-07-01T00:00:00Z"))); // 60
 * ```
 */
export function utcOffset(zone: string, date: Date): number {
  let format = formats.get(zone);
  if (!format) {
    format = new Intl.DateTimeFormat("en-GB", { timeZone: zone, timeZoneName: "longOffset" });
    formats.set(zone, format);
  }
  const text = format.formatToParts(date).find((part) => part.type === "timeZoneName")?.value ?? "";
  const [, sign, hours, minutes] = /([+-])(\d+):?(\d+)?/.exec(text) ?? [];
  return hours ? (sign === "-" ? -1 : 1) * (Number(hours) * 60 + Number(minutes ?? 0)) : 0;
}

/**
 * An offset as people write it: `UTC+9`, `UTC−3:30`, `UTC`.
 *
 * @param minutes - Minutes ahead of UTC.
 * @returns The text, with a true minus sign.
 *
 * @example
 * ```ts
 * import { offsetText } from "@johnmorrisdotca/chikyu-earth/time-zones";
 *
 * console.log(offsetText(330), offsetText(-480), offsetText(0));
 * ```
 */
export function offsetText(minutes: number): string {
  if (minutes === 0) return "UTC";
  const far = Math.abs(minutes);
  const rest = far % 60;
  return `UTC${minutes < 0 ? "\u2212" : "+"}${Math.floor(far / 60)}${rest ? `:${String(rest).padStart(2, "0")}` : ""}`;
}

/**
 * A colour for an offset: the rainbow once round the Earth, light and dark by turns so that neighbours are told apart.
 *
 * @param minutes - Minutes ahead of UTC.
 * @param alpha - How solid it is, 0 to 1 (0.6).
 * @returns A CSS colour.
 *
 * @example
 * ```ts
 * import { offsetColor } from "@johnmorrisdotca/chikyu-earth/time-zones";
 *
 * console.log(offsetColor(540), offsetColor(600, 1));
 * ```
 */
export function offsetColor(minutes: number, alpha = 0.6): string {
  const hue = Math.round((((minutes / 60) * 15 + 360) % 360) * 10) / 10;
  const light = minutes % 60 !== 0 ? 82 : Math.abs(minutes / 60) % 2 === 1 ? 68 : 46;
  return `hsl(${hue} 78% ${light}% / ${alpha})`;
}

/**
 * The zone a ship keeps in the open sea: 24 bands of 15 degrees, UTC in the band around Greenwich. The name's sign runs the other way, as IANA writes it: `Etc/GMT+8` is eight hours behind UTC.
 *
 * @param lon - Longitude in degrees east.
 * @returns An IANA zone, for `utcOffset` and `Intl.DateTimeFormat`.
 *
 * @example
 * ```ts
 * import { seaZone, utcOffset } from "@johnmorrisdotca/chikyu-earth/time-zones";
 *
 * console.log(seaZone(-122), utcOffset(seaZone(-122), new Date()) / 60);
 * ```
 */
export function seaZone(lon: number): string {
  const hours = Math.round(lon / 15);
  return hours === 0 ? "Etc/GMT" : `Etc/GMT${hours > 0 ? "-" : "+"}${Math.abs(hours)}`;
}
