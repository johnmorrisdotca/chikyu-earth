import assert from "node:assert/strict";
import { test } from "vitest";
import { heightSample, metres, recentDay } from "../demo/surface-map.ts";

test("a pick follows the day map's columns and rows across the date line and at both poles", () => {
  assert.deepEqual(heightSample(-180, 90, 3), { key: "3/0/0", offset: 0 });
  assert.deepEqual(heightSample(180, 90, 3), heightSample(-180, 90, 3));
  assert.deepEqual(heightSample(0, 0, 3), { key: "3/8/4", offset: 0 });
  assert.deepEqual(heightSample(22.5, -22.5, 3), { key: "3/9/5", offset: 0 });
  assert.deepEqual(heightSample(179.999, -90, 3), { key: "3/15/7", offset: 524286 });
});

test("zero and depths are readings, and a missing sample has no height", () => {
  const bytes = new ArrayBuffer(512 * 512 * 2);
  const grid = new DataView(bytes);
  grid.setInt16(2, -420, true);
  grid.setInt16(4, 8849, true);
  grid.setInt16(6, -32768, true);
  assert.equal(metres(bytes, 0), 0);
  assert.equal(metres(bytes, 2), -420);
  assert.equal(metres(bytes, 4), 8849);
  assert.equal(metres(bytes, 6), null);
  assert.throws(() => metres(new ArrayBuffer(2), 0), RangeError);
});

test("only today and yesterday in UTC can replace the static clouds", () => {
  const now = Date.parse("2026-03-01T23:59:59Z");
  assert.equal(recentDay("2026-03-01", now), "2026-03-01");
  assert.equal(recentDay("2026-02-28", now), "2026-02-28");
  for (const day of [undefined, "2026-02-27", "2026-02-29", "2026-03-02", "../clouds"]) {
    assert.equal(recentDay(day, now), null);
  }
});
