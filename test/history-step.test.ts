import { test, vi } from "vitest";
import assert from "node:assert/strict";
import { createSatelliteHistory, type ElementSet } from "../src/satellites/index.ts";

const started = vi.hoisted(() => ({ count: 0 }));
vi.mock("satellite.js", async (original) => {
  const real = await original<typeof import("satellite.js")>();
  return {
    ...real,
    json2satrec: (...args: Parameters<typeof real.json2satrec>) => {
      started.count += 1;
      return real.json2satrec(...args);
    },
  };
});

const set = (day: number): ElementSet => ({ OBJECT_NAME: "MADE-UP", EPOCH: `2026-11-0${day}T00:00:00`, MEAN_MOTION: 15.49, ECCENTRICITY: 0.0007, INCLINATION: 51.6, RA_OF_ASC_NODE: 10, ARG_OF_PERICENTER: 20, MEAN_ANOMALY: 30, NORAD_CAT_ID: 1, BSTAR: 0.0001, MEAN_MOTION_DOT: 0.0001, MEAN_MOTION_DDOT: 0 });

test("setting a history group's step starts no element set", () => {
  const history = createSatelliteHistory([set(1), set(2), set(3)]);
  const before = started.count;
  history.group.setStep(5000);
  assert.equal(started.count, before);
});
