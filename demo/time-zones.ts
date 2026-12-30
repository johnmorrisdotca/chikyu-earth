// The time zones on the globe: each country and region in the colour of its clock, the time on the cities' labels, and the time wherever a reader presses. Loaded only when they ask for it.
import { attachAreas, type Areas } from "../src/areas/index.ts";
import type { MarkerInput, Markers, OverlayElement } from "../src/markers/index.ts";
import { loadZoneAreas, offsetColor, offsetText, seaZone, utcOffset, type ZoneArea } from "../src/time-zones/index.ts";

/** Look this far round a point just off a coarse coastline, in degrees. */
const COAST = [0.4, 0.9];

export interface TimeZones {
  layer: Areas;
  /** The zone at a place, and what to call it; `sea` where a ship's clock is kept. */
  at(lon: number, lat: number): { zone: string; area: ZoneArea | null };
  /** "17:41, Wednesday, December 30 (UTC+9)". */
  clock(zone: string): string;
  /** Marks a pressed place on the globe with its name and time, in place of the last one. */
  mark(lon: number, lat: number, name: string, zone: string): void;
  /** Minutes ahead of the reader. */
  ahead(zone: string): number;
}

/** Colours the globe and puts the time on `cities`. `signal` takes it all away. */
export async function showTimeZones(element: OverlayElement, markers: Markers, cities: readonly MarkerInput[], locale: string, signal: AbortSignal): Promise<TimeZones> {
  const zones = await loadZoneAreas();
  const layer: Areas = attachAreas(element);
  const at = (lon: number, lat: number): { zone: string; area: ZoneArea | null } => {
    let hit = layer.at(lon, lat);
    for (const far of COAST) for (let turn = 0; turn < 8 && !hit; turn += 1) hit = layer.at(lon + far * Math.cos((turn * Math.PI) / 4), lat + far * Math.sin((turn * Math.PI) / 4));
    const area = (hit?.data as ZoneArea | undefined) ?? null;
    return { zone: area?.zone ?? seaZone(lon), area };
  };
  const paint = (): void => {
    const now = new Date();
    layer.set(zones.map((area) => {
      const color = offsetColor(utcOffset(area.zone, now));
      return { id: area.id, shape: area.shape, fill: color, line: color, width: 0.5, data: area };
    }));
  };
  const time = (zone: string): string => new Intl.DateTimeFormat(locale, { timeZone: zone, hour: "numeric", minute: "2-digit" }).format(new Date());
  let marked: { lon: number; lat: number; name: string; zone: string } | null = null;
  const mark = (): void => {
    if (marked) markers.add({ id: "pressed", lon: marked.lon, lat: marked.lat, label: `${marked.name} ${time(marked.zone)}`, color: "#ffffff", icon: "ring", size: 11, priority: 100, from: 0 });
  };
  let timer: ReturnType<typeof setTimeout> | undefined;
  const tick = (): void => {
    clearTimeout(timer);
    if (signal.aborted || document.hidden) return;
    // clocks change on the hour or the half
    if (new Date().getMinutes() % 30 === 0) paint();
    for (const { id, lon, lat, label } of cities) markers.update(id, { label: `${label} ${time(at(lon, lat).zone)}` });
    mark();
    timer = setTimeout(tick, 60_000 - (Date.now() % 60_000) + 50);
  };
  const stop = (): void => {
    clearTimeout(timer);
    document.removeEventListener("visibilitychange", tick);
    layer.detach();
    markers.remove("pressed");
    for (const { id, label } of cities) markers.update(id, { label });
  };
  if (signal.aborted) layer.detach();
  else {
    paint();
    tick();
    document.addEventListener("visibilitychange", tick);
    signal.addEventListener("abort", stop, { once: true });
  }
  return {
    layer,
    at,
    clock: (zone) => `${new Intl.DateTimeFormat(locale, { timeZone: zone, weekday: "long", month: "long", day: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date())} (${offsetText(utcOffset(zone, new Date()))})`,
    mark(lon, lat, name, zone) {
      marked = { lon, lat, name, zone };
      mark();
    },
    ahead: (zone) => utcOffset(zone, new Date()) + new Date().getTimezoneOffset(),
  };
}
