// The time zones: which clock each part of the Earth keeps. Dates are fixed in 2025, before western Canada stopped changing its clocks, so an older Node says the same.
import assert from "node:assert/strict";
import { geoArea, geoContains } from "d3-geo";
import { test } from "vitest";
import { loadZoneAreas, offsetColor, offsetText, seaZone, utcOffset } from "../src/time-zones/index.ts";

const JANUARY = new Date("2025-01-15T12:00:00Z");
const JULY = new Date("2025-07-15T12:00:00Z");
const areas = await loadZoneAreas();
const at = (lon: number, lat: number) => areas.filter((area) => geoContains(area.shape, [lon, lat])).at(-1);

test("every area has an id of its own, both names, a zone the browser knows and a shape of its own size", () => {
  assert.equal(new Set(areas.map((area) => area.id)).size, areas.length);
  for (const area of areas) {
    assert.ok(area.name.en && area.name.ja, area.id);
    assert.ok(Number.isFinite(utcOffset(area.zone, JANUARY)), area.id);
    assert.ok(area.shape.coordinates.length > 0, area.id);
  }
  const inside = areas.filter(({ shape }) => (shape.type === "Polygon" ? [shape.coordinates] : shape.coordinates).some((coordinates) => geoArea({ type: "Polygon", coordinates }) > 2 * Math.PI));
  assert.deepEqual(inside.map((area) => area.id), [], "none is inside out");
});

test("a place keeps its own clock, summer and winter", () => {
  const cases: [string, number, number, number, number][] = [
    ["Tokyo", 139.4, 35.8, 540, 540], ["London", -1, 52, 0, 60], ["New York", -75, 43, -300, -240], ["Denver", -105, 39.7, -420, -360], ["Phoenix", -112, 33.4, -420, -420],
    ["Delhi", 77, 28.6, 330, 330], ["Kathmandu", 84, 28.2, 345, 345], ["Adelaide", 138.8, -34.5, 630, 570], ["Perth", 117, -32, 480, 480], ["Yakutsk", 129, 62, 540, 540],
    ["Urumqi", 87.6, 43.8, 480, 480], ["Manaus", -60, -3.2, -240, -240],
  ];
  for (const [name, lon, lat, winter, summer] of cases) {
    const area = at(lon, lat);
    assert.ok(area, name);
    assert.deepEqual([utcOffset(area.zone, JANUARY), utcOffset(area.zone, JULY)], [winter, summer], name);
  }
});

test("the countries cut along a meridian keep a clock on each side", () => {
  const cases: [string, number, number, string][] = [
    ["Java", 110, -7.2, "Asia/Jakarta"], ["eastern Borneo", 116.5, 0.5, "Asia/Makassar"], ["Sulawesi", 120, -3, "Asia/Makassar"], ["Papua", 138, -4, "Asia/Jayapura"],
    ["Kinshasa", 16, -4.6, "Africa/Kinshasa"], ["Lubumbashi", 27, -11, "Africa/Lubumbashi"], ["Khovd", 92, 47.5, "Asia/Hovd"], ["Ulaanbaatar", 107, 47.8, "Asia/Ulaanbaatar"],
  ];
  for (const [name, lon, lat, zone] of cases) assert.equal(at(lon, lat)?.zone, zone, name);
});

test("offsets are written and coloured so that neighbours differ, and the sea has its 24 bands", () => {
  assert.deepEqual([0, 540, -480, 330, -210].map(offsetText), ["UTC", "UTC+9", "UTC\u22128", "UTC+5:30", "UTC\u22123:30"]);
  const colors = Array.from({ length: 25 }, (_, i) => offsetColor((i - 12) * 60));
  for (let i = 1; i < colors.length; i += 1) assert.notEqual(colors[i], colors[i - 1]);
  for (const lon of [-180, -122, -7, 0, 8, 139, 180]) assert.equal(utcOffset(seaZone(lon), JULY), Math.round(lon / 15) * 60 + 0, String(lon));
});
