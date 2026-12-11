import { test } from "vitest";
import assert from "node:assert/strict";
import { AURORA_WIDTH, parseAuroraForecast } from "../src/aurora/forecast.ts";

const forecast = {
  "Observation Time": "2026-03-20T23:40:00Z",
  "Forecast Time": "2026-03-21T00:20:00Z",
  coordinates: [[0, 65, 100], [180, -65, 50], [359, 90, 25], [179, -90, 30]],
};

const kp = [
  { time_tag: "2026-03-21T00:00:00", Kp: 3.67 },
  { time_tag: "2026-03-20T21:00:00.000Z", Kp: 2.33 },
];

test("the aurora grid preserves hemisphere, the date line and exact NOAA times", () => {
  const result = parseAuroraForecast(forecast, kp);
  const value = (col: number, row: number): number | undefined => result.pixels[(row * AURORA_WIDTH + col) * 4];
  assert.equal(value(180, 25), 255);
  assert.equal(value(0, 155), 128);
  assert.equal(value(179, 0), 64);
  assert.equal(value(359, 180), 77);
  assert.equal(value(7, 90), 0);
  assert.equal(result.observedAt, Date.parse("2026-03-20T23:40:00Z"));
  assert.equal(result.forecastAt, Date.parse("2026-03-21T00:20:00Z"));
  assert.equal(result.kp, 3.67);
  assert.equal(result.kpAt, Date.parse("2026-03-21T00:00:00Z"));
});

test("an unusable aurora or Kp response is rejected as a whole", () => {
  for (const bad of [[], [[0, 91, 100]], [[360, 0, 100]], [[0, 0, -1]], [[0, 0, "75"]], [[180, 0, 100], [-180, 0, 75]]]) {
    assert.throws(() => parseAuroraForecast({ ...forecast, coordinates: bad }, kp));
  }
  assert.throws(() => parseAuroraForecast({ ...forecast, "Forecast Time": "2026-03-20T23:00:00Z" }, kp));
  assert.throws(() => parseAuroraForecast(forecast, [{ time_tag: "2026-03-21T00:00:00Z", Kp: 10 }]));
  assert.throws(() => parseAuroraForecast(forecast, [{ time_tag: "not a date", Kp: 5 }]));
});
