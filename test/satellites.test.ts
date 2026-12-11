import { test } from "vitest";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import v8 from "node:v8";
import { runInNewContext } from "node:vm";
import { eciToGeodetic, gstime, json2satrec, sgp4 } from "satellite.js";
import { frameAt } from "../src/space/ephemeris.ts";
import { createSatellites, DEFAULT_DIM_AFTER_DAYS, DEFAULT_MAX_AGE_DAYS, MAX_SATELLITE_SPEED, type ElementSet } from "../src/satellites/index.ts";
import { ECCENTRIC_FROM } from "../src/satellites/track.ts";
import { PIN_PERIOD_MS, pinPlan, pinSliceSize } from "../src/space/satellite-layer.ts";
import { madeUp } from "./madeup-elements.ts";

interface Snapshot {
  fields: string[];
  groups: Record<string, (string | number)[][]>;
}
const snapshot = JSON.parse(readFileSync(new URL("./recorded/celestrak-snapshot-2026-11-02.json", import.meta.url), "utf8")) as Snapshot;
const setsOf = (group: string): ElementSet[] => snapshot.groups[group]!.map((row) => Object.fromEntries(snapshot.fields.map((field, index) => [field, row[index]])) as unknown as ElementSet);
const stations = setsOf("stations");
const starlink = setsOf("starlink");
const near = (a: number, b: number, tol: number, what: string): void => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a} vs ${b}`);

const ISS_EPOCH = Date.parse(`${stations.find((set) => set.NORAD_CAT_ID === 25544)!.EPOCH}Z`);

test("the ISS is where the ISS is: about 420 km up, 7.7 km/s, a revolution in 93 minutes, at 51.6 degrees", () => {
  const group = createSatellites(stations);
  assert.ok(group.count >= 18, `${group.count} stations started`);
  const info = group.info(group.sets.findIndex((set) => set.NORAD_CAT_ID === 25544), ISS_EPOCH + 3_600_000)!;
  near(info.altitudeKm, 420, 40, "altitude");
  near(info.speedKmS, 7.66, 0.1, "speed");
  near(info.periodMinutes, 93, 1, "period");
  near(info.inclinationDeg, 51.6, 0.1, "inclination");
  near(info.ageDays, 1 / 24, 0.001, "age");
  assert.equal(info.noradId, 25544);
});

test("a satellite is over the ground it should be over: longitude and latitude agree with satellite.js within 0.02 degree, in the scene's own sidereal time", () => {
  const group = createSatellites(stations);
  const index = group.sets.findIndex((set) => set.NORAD_CAT_ID === 25544);
  for (const hours of [0.5, 2, 5, 11]) {
    const ms = ISS_EPOCH + hours * 3_600_000;
    const one = new Float64Array(6);
    assert.ok(group.exact(index, ms, one));
    // the scene's axes: x to the vernal equinox, y north, z toward -y of the equator. The ground is the Earth turned by the scene's sidereal time.
    const ra = (Math.atan2(-one[2]!, one[0]!) * 180) / Math.PI;
    const dec = (Math.asin(one[1]! / Math.hypot(one[0]!, one[1]!, one[2]!)) * 180) / Math.PI;
    let lon = ra - frameAt(ms).spin;
    lon -= 360 * Math.round(lon / 360);
    const rec = json2satrec(group.sets[index] as never);
    const p = sgp4(rec, (ms - ISS_EPOCH) / 60_000);
    assert.ok(p && p.position);
    const geo = eciToGeodetic(p.position, gstime(new Date(ms)));
    let reference = (geo.longitude * 180) / Math.PI;
    reference -= 360 * Math.round(reference / 360);
    near(lon, reference, 0.02, `longitude after ${hours} h`);
    near(dec, (geo.latitude * 180) / Math.PI, 0.25, `latitude after ${hours} h (geocentric against geodetic)`);
  }
});

test("interpolating between two batches stays within a metre at 1 s and a few kilometres at 60 s", () => {
  for (const [step, tolerance] of [[1000, 0.002], [60_000, 6]] as const) {
    const group = createSatellites(stations);
    group.setStep(step);
    const out = new Float32Array(group.count * 3);
    const one = new Float64Array(6);
    const ms = ISS_EPOCH + 3_600_000;
    let worst = 0;
    for (const offset of [0, 0.25, 0.5, 0.75, 0.99]) {
      const t = ms + offset * step;
      group.at(t, out);
      for (let i = 0; i < group.count; i += 1) {
        assert.ok(group.visible(i));
        assert.ok(group.exact(i, t, one));
        worst = Math.max(worst, Math.hypot(out[i * 3]! - one[0]!, out[i * 3 + 1]! - one[1]!, out[i * 3 + 2]! - one[2]!) * 6371);
      }
    }
    assert.ok(worst <= tolerance, `step ${step}: worst ${worst.toFixed(4)} km`);
  }
});

test("a steady clock costs one batch a step, forwards or backwards, and frames in between cost none", () => {
  for (const direction of [1, -1]) {
    const group = createSatellites(stations);
    const out = new Float32Array(group.count * 3);
    const start = ISS_EPOCH + 86_400_000;
    for (let frame = 0; frame <= 300; frame += 1) group.at(start + direction * frame * (1000 / 30), out);
    // 10 seconds of game time at 30 frames a second: two batches to begin with, then one a second.
    assert.ok(group.propagations <= group.count * 13, `${group.propagations} calls for ${group.count} satellites in 10 s`);
    assert.ok(group.propagations >= group.count * 10);
  }
});

test("elements older than the limit are left out of the picture, and bad ones are refused with a reason", () => {
  const group = createSatellites([...stations, { ...stations[0]!, OBJECT_NAME: "BAD", NORAD_CAT_ID: 1, EPOCH: "not a date" }, { ...stations[0]!, OBJECT_NAME: "ZERO", NORAD_CAT_ID: 2, MEAN_MOTION: 0 }], { maxAgeDays: 14 });
  assert.ok(group.refused.some((one) => one.name === "BAD" && /date/.test(one.reason)));
  assert.ok(group.refused.some((one) => one.name === "ZERO"));
  const out = new Float32Array(group.count * 3);
  group.at(ISS_EPOCH + 3_600_000, out);
  assert.equal(group.placed, group.count);
  group.at(ISS_EPOCH + 20 * 86_400_000, out);
  assert.equal(group.placed, 0);
  assert.equal(group.visible(0), false);
  assert.deepEqual([...out.subarray(0, 3)], [0, 0, 0]);
  assert.equal(group.info(0, ISS_EPOCH + 20 * 86_400_000), undefined);
});

test("an orbit is a closed path in order, one revolution long, round at the satellite's height", () => {
  const group = createSatellites(stations);
  const index = group.sets.findIndex((set) => set.NORAD_CAT_ID === 25544);
  const path = group.orbit(index, ISS_EPOCH + 3_600_000, 120);
  assert.equal(path.length, 121 * 3);
  assert.deepEqual([...path.subarray(0, 3)], [...path.subarray(120 * 3)]);
  let travelled = 0;
  for (let k = 1; k <= 120; k += 1) {
    const step = Math.hypot(path[k * 3]! - path[k * 3 - 3]!, path[k * 3 + 1]! - path[k * 3 - 2]!, path[k * 3 + 2]! - path[k * 3 - 1]!);
    near(step * 6371, (2 * Math.PI * 6793) / 120, 40, "each of the 120 steps is about the same length");
    travelled += step;
  }
  near(travelled * 6371, 2 * Math.PI * 6793, 150, "one revolution");
});

/** CPU time of `run`, in milliseconds. The wall clock counts time the machine spent on other work, so a busy machine fails a budget that the work itself met (MODULES-703). */
const cpuMs = (run: () => void): number => {
  const before = process.cpuUsage();
  run();
  const used = process.cpuUsage(before);
  return (used.user + used.system) / 1000;
};

test("6,000 satellites are propagated in a batch that a second can afford", { tags: ["timing"] }, () => {
  const sets: ElementSet[] = [];
  for (let i = 0; i < 6000; i += 1) {
    const base = starlink[i % starlink.length]!;
    // test-only: real elements spread round their orbit so there are 6,000 different places
    sets.push({ ...base, NORAD_CAT_ID: 100_000 + i, MEAN_ANOMALY: (base.MEAN_ANOMALY + i * 0.37) % 360, RA_OF_ASC_NODE: (base.RA_OF_ASC_NODE + i * 0.11) % 360 });
  }
  const group = createSatellites(sets);
  assert.equal(group.count, 6000);
  const out = new Float32Array(6000 * 3);
  const ms = Date.parse("2026-11-02T18:00:00Z");
  group.at(ms, out); // the first call compiles the batch
  const batches = [0, 1, 2].map((i) => cpuMs(() => group.pin(ms + i * 1000)));
  const best = Math.min(...batches);
  console.log(`6,000 satellites: the fastest batch ${best.toFixed(1)} ms of CPU (wall clock of the last ${group.timing.lastBatchMs.toFixed(1)} ms)`);
  assert.ok(best < 120, `the fastest batch took ${best.toFixed(1)} ms of CPU`);
  assert.equal(group.placed, 6000);
  assert.ok(MAX_SATELLITE_SPEED >= 60);
});

test("one frame of 6,000 satellites at a fast clock is a few milliseconds of CPU", { tags: ["timing"] }, () => {
  const sets: ElementSet[] = [];
  for (let i = 0; i < 6000; i += 1) {
    const base = starlink[i % starlink.length]!;
    sets.push({ ...base, NORAD_CAT_ID: 100_000 + i, MEAN_ANOMALY: (base.MEAN_ANOMALY + i * 0.37) % 360, RA_OF_ASC_NODE: (base.RA_OF_ASC_NODE + i * 0.11) % 360 });
  }
  const group = createSatellites(sets);
  const ms = Date.parse("2026-11-02T18:00:00Z");
  const positions = new Float32Array(6000 * 3);
  const segments = new Float32Array(6000 * 6);
  group.pin(ms);
  const elapsed = 1000 / 30;
  const slice = pinSliceSize(6000, elapsed);
  const span = 60 * elapsed;
  const frames = [0, 1, 2, 3].map((i) => {
    const plan = pinPlan(6000, (i * slice) % 6000, elapsed);
    return cpuMs(() => {
      for (const [first, part] of plan.runs) group.pin(ms, first, part);
      group.arc(ms, span, positions, segments, 0.2);
    });
  });
  const best = Math.min(...frames);
  console.log(`6,000 satellites, one frame at 60×: the fastest ${best.toFixed(2)} ms of CPU (a slice of ${slice})`);
  assert.ok(best < 4, `the fastest frame took ${best.toFixed(2)} ms of CPU`);
});


test("a satellite whose elements are more than 14 days from the moment shown is placed but flagged to be drawn dimmer, and one past 30 days is left out", () => {
  const sets = madeUp("gps", 3, "2026-11-01T00:00:00") as unknown as ElementSet[];
  const epoch = Date.parse("2026-11-01T00:00:00Z");
  const group = createSatellites(sets);
  assert.equal(group.dimAfterDays, DEFAULT_DIM_AFTER_DAYS);
  assert.equal(group.maxAgeDays, DEFAULT_MAX_AGE_DAYS);
  const out = new Float32Array(group.count * 3);
  group.at(epoch + 10 * 86_400_000, out);
  assert.equal(group.placed, 3);
  assert.deepEqual([...group.dimmed], [0, 0, 0]);
  const before = group.dimVersion;
  group.at(epoch + 10 * 86_400_000 + 1000, out);
  assert.equal(group.dimVersion, before, "nothing changed, so the version did not move");
  group.at(epoch + 16 * 86_400_000, out);
  assert.equal(group.placed, 3);
  assert.deepEqual([...group.dimmed], [1, 1, 1]);
  assert.ok(group.dimVersion > before);
  group.at(epoch + 40 * 86_400_000, out);
  assert.equal(group.placed, 0);
});

test("above the interpolation limit each satellite is a streak along its orbit, one SGP4 sample, and the class colours differ", () => {
  const group = createSatellites(stations);
  const index = group.sets.findIndex((set) => set.NORAD_CAT_ID === 25544);
  const ms = Date.parse("2026-11-02T18:00:00Z");
  const positions = new Float32Array(group.count * 3);
  const segments = new Float32Array(group.count * 6);
  const before = group.propagations;
  const drawn = group.arc(ms, 120_000, positions, segments);
  assert.equal(drawn, group.count, "every station is drawn, not hidden");
  assert.equal(drawn, group.placed);
  const eccentric = group.sets.filter((set) => set.ECCENTRICITY >= ECCENTRIC_FROM).length;
  assert.equal(group.propagations - before, group.count - eccentric + eccentric * 2, "one SGP4 call each to pin the place, but for an eccentric orbit, which SGP4 places itself with two calls");
  const pinned = group.propagations;
  group.arc(ms + 1000, 120_000, positions, segments);
  assert.equal(group.propagations - pinned, eccentric * 2, "the next frame turns the pinned place and calls SGP4 only for the eccentric ones");
  const set = group.sets[index]!;
  const sweep = Math.min(Math.PI, (set.MEAN_MOTION * 2 * Math.PI * 120_000) / 86_400_000);
  const radius = Math.hypot(positions[index * 3]!, positions[index * 3 + 1]!, positions[index * 3 + 2]!);
  const chord = 2 * radius * Math.sin(sweep / 2);
  const s = index * 6;
  const length = Math.hypot(segments[s + 3]! - segments[s]!, segments[s + 4]! - segments[s + 1]!, segments[s + 5]! - segments[s + 2]!);
  assert.ok(Math.abs(length - chord) / chord < 0.2, `streak ${length.toFixed(4)} against ${chord.toFixed(4)} Earth radii`);
  const geo = createSatellites([{ ...set, NORAD_CAT_ID: 1, MEAN_MOTION: 1.0027, ECCENTRICITY: 0.0001, INCLINATION: 0.05 }]);
  assert.ok(Math.hypot(group.classColour[index * 3]! - geo.classColour[0]!, group.classColour[index * 3 + 1]! - geo.classColour[1]!, group.classColour[index * 3 + 2]! - geo.classColour[2]!) > 0.2, "a low orbit and a geostationary orbit are not the same colour");
  assert.equal(group.newestEpochMs > 0, true);
});

test("a fast clock with the whole recorded catalogue draws one streak each and does not sample SGP4 per frame", () => {
  const sets = [...stations, ...starlink];
  const group = createSatellites(sets);
  const ms = Date.parse("2026-11-02T18:00:00Z");
  const positions = new Float32Array(group.count * 3);
  const segments = new Float32Array(group.count * 6);
  const span = 3_600 * (1000 / 30);
  group.pin(ms);
  const once = group.propagations;
  let drawn = 0;
  for (let frame = 0; frame < 30; frame += 1) drawn = group.arc(ms + frame * span, span, positions, segments);
  assert.equal(drawn, group.count, "every satellite in the recorded catalogue is a streak");
  const eccentric = group.sets.filter((set) => set.ECCENTRICITY >= ECCENTRIC_FROM).length;
  assert.equal(group.propagations - once, eccentric * 2 * 30, "only the eccentric ones call SGP4 on a frame, two calls each: the rest turn the pinned place");
});

test("a streak ends where SGP4 puts the satellite and starts where it was one frame earlier, forwards, backwards and for a retrograde orbit", () => {
  const base = stations.find((set) => set.NORAD_CAT_ID === 25544)!;
  const sets = [base, { ...base, NORAD_CAT_ID: 2, INCLINATION: 98.2, RA_OF_ASC_NODE: 40, MEAN_MOTION: 14.9, ECCENTRICITY: 0.001 }, { ...base, NORAD_CAT_ID: 3, INCLINATION: 140, RA_OF_ASC_NODE: 200, MEAN_MOTION: 13, ECCENTRICITY: 0.001 }];
  const group = createSatellites(sets);
  const km = 6371;
  const ms = Date.parse(base.EPOCH + "Z") + 3_600_000;
  const here = new Float64Array(6);
  const there = new Float64Array(6);
  const positions = new Float32Array(group.count * 3);
  const segments = new Float32Array(group.count * 6);
  for (const span of [120_000, -120_000]) {
    for (const age of [0, 600_000]) {
      group.pin(ms);
      group.arc(ms + age, span, positions, segments);
      for (let i = 0; i < group.count; i += 1) {
        assert.ok(group.exact(i, ms + age, here) && group.exact(i, ms + age - span, there));
        const s = i * 6;
        const end = Math.hypot(segments[s + 3]! - here[0]!, segments[s + 4]! - here[1]!, segments[s + 5]! - here[2]!) * km;
        const start = Math.hypot(segments[s]! - there[0]!, segments[s + 1]! - there[1]!, segments[s + 2]! - there[2]!) * km;
        assert.ok(end < 80, `satellite ${i}, span ${span}, ${age} ms after the pin: the streak ends ${end.toFixed(0)} km from the satellite`);
        assert.ok(start < 80, `satellite ${i}, span ${span}, ${age} ms after the pin: the streak starts ${start.toFixed(0)} km from where it was one frame before`);
      }
    }
  }
});

test("a streak is never longer than the cap, whatever the clock: the same at 10 minutes, an hour and a day a second, and shorter where the stretch is shorter", () => {
  const base = stations.find((set) => set.NORAD_CAT_ID === 25544)!;
  const group = createSatellites([base]);
  const km = 6371;
  const ms = Date.parse(`${base.EPOCH}Z`) + 3_600_000;
  const positions = new Float32Array(3);
  const segments = new Float32Array(6);
  const cap = 8 / 300;
  const length = (span: number, max: number): number => {
    group.pin(ms);
    group.arc(ms, span, positions, segments, max);
    return Math.hypot(segments[3]! - segments[0]!, segments[4]! - segments[1]!, segments[5]! - segments[2]!);
  };
  const frame = (speed: number): number => speed * (1000 / 30);
  const whole = (speed: number): number => length(frame(speed), 0);
  const at = (speed: number): number => length(frame(speed), cap);
  const near = (a: number, b: number): boolean => Math.abs(a - b) / b < 0.01;
  assert.ok(whole(120) < cap, `2 minutes a second: ${(whole(120) * km).toFixed(1)} km, under the cap`);
  assert.ok(near(at(120), whole(120)), "shorter than the cap, so the cap changes nothing");
  assert.ok(whole(600) < cap, `10 minutes a second: ${(whole(600) * km).toFixed(0)} km, under the cap`);
  assert.ok(near(at(600), whole(600)), "the look at 10 minutes a second is kept");
  for (const speed of [3600, 86_400]) {
    assert.ok(whole(speed) > cap * 4, `${speed} times: the whole stretch is long, ${(whole(speed) * km).toFixed(0)} km`);
    assert.ok(near(at(speed), cap), `${speed} times: capped at ${(cap * km).toFixed(0)} km, drawn ${(at(speed) * km).toFixed(0)} km`);
  }
  assert.ok(near(at(3600), at(86_400)), "an hour a second and a day a second are the same length");
  assert.equal(whole(86_400) > 0, true);
  // the cap at zero, below zero or not a number is no cap
  for (const none of [0, -1, Number.NaN]) assert.ok(near(length(frame(3600), none), whole(3600)), `a cap of ${none} is no cap`);
});

test("a capped streak ends at the satellite and points back along its motion, forwards and backwards, and never cuts through the Earth", () => {
  const base = stations.find((set) => set.NORAD_CAT_ID === 25544)!;
  const group = createSatellites([base, { ...base, NORAD_CAT_ID: 2, INCLINATION: 140, RA_OF_ASC_NODE: 200, MEAN_MOTION: 13, ECCENTRICITY: 0.001 }]);
  const ms = Date.parse(`${base.EPOCH}Z`) + 3_600_000;
  const positions = new Float32Array(6);
  const segments = new Float32Array(12);
  const velocity = new Float64Array(6);
  for (const speed of [3600, -3600, 86_400]) {
    group.pin(ms);
    group.arc(ms, speed * (1000 / 30), positions, segments, 8 / 300);
    for (let i = 0; i < 2; i += 1) {
      const w = i * 6;
      assert.deepEqual([...segments.subarray(w + 3, w + 6)], [...positions.subarray(i * 3, i * 3 + 3)], "the end is the satellite");
      assert.ok(group.exact(i, ms, velocity));
      const back = [segments[w]! - positions[i * 3]!, segments[w + 1]! - positions[i * 3 + 1]!, segments[w + 2]! - positions[i * 3 + 2]!];
      const along = back[0]! * velocity[3]! + back[1]! * velocity[4]! + back[2]! * velocity[5]!;
      assert.ok(speed > 0 ? along < 0 : along > 0, `speed ${speed}: the start is behind the satellite on a forward clock, ahead of it on a backward one`);
      const middle = [(segments[w]! + segments[w + 3]!) / 2, (segments[w + 1]! + segments[w + 4]!) / 2, (segments[w + 2]! + segments[w + 5]!) / 2];
      assert.ok(Math.hypot(...(middle as [number, number, number])) > 1.05, `speed ${speed}: the middle of the streak is above the Earth, not through it`);
    }
  }
});

/**
 * The most `arc` may stray from `exact`, in kilometres, for the page's own pin rate (every satellite is pinned again about once a second, `PIN_PERIOD_MS`): measured after the fix at 0.4 km worst over the stations, 20 and 400 days from their elements; 1 km states it with a margin of 2.5.
 * Before the fix the turn's axis was the elements' own plane and this was 342 km a minute after the pin (20 days).
 */
const ARC_MAX_ERROR_KM = 1;
/** The same, for the ISS a long 600 s after its pin (the case in MODULES-1476): measured 13.6 km at 20 days and 5.4 km at 400 after the fix (3,049 km and 5,970 km before); 20 km states it. The rest is the mean motion standing in for the true rate along the orbit, not the axis. */
const ARC_MAX_ERROR_LONG_KM = 20;

test("arc stays within a stated distance of exact between pins, 20 and 400 days from the elements (the turn's axis comes from the pinned place and its velocity, not from the elements' own plane)", () => {
  const base = stations.find((set) => set.NORAD_CAT_ID === 25544)!;
  const epoch = Date.parse(`${base.EPOCH}Z`);
  const km = 6371;
  const gap = (positions: Float32Array, i: number, one: Float64Array): number => Math.hypot(positions[i * 3]! - one[0]!, positions[i * 3 + 1]! - one[1]!, positions[i * 3 + 2]! - one[2]!) * km;
  for (const days of [20, 400]) {
    const group = createSatellites(stations, { estimateFar: true });
    const t = epoch + days * 86_400_000;
    const positions = new Float32Array(group.count * 3);
    const segments = new Float32Array(group.count * 6);
    const one = new Float64Array(6);
    const iss = group.sets.findIndex((set) => set.NORAD_CAT_ID === 25544);
    group.pin(t);
    let checked = 0;
    for (const after of [0, PIN_PERIOD_MS]) {
      group.arc(t + after, 120_000, positions, segments);
      for (let i = 0; i < group.count; i += 1) {
        if (group.sets[i]!.ECCENTRICITY >= ECCENTRIC_FROM || !group.visible(i) || !group.exact(i, t + after, one)) continue;
        const error = gap(positions, i, one);
        assert.ok(error <= ARC_MAX_ERROR_KM, `${group.sets[i]!.OBJECT_NAME}, ${days} days from its elements, ${after / 1000} s after its pin: ${error.toFixed(2)} km from SGP4 (limit ${ARC_MAX_ERROR_KM} km)`);
        checked += 1;
      }
    }
    assert.ok(checked >= 2 * 10, `${days} days: ${checked} places checked`);
    group.arc(t + 600_000, 120_000, positions, segments);
    assert.ok(group.exact(iss, t + 600_000, one));
    const long = gap(positions, iss, one);
    assert.ok(long <= ARC_MAX_ERROR_LONG_KM, `the ISS, ${days} days from its elements, 600 s after its pin: ${long.toFixed(1)} km from SGP4 (limit ${ARC_MAX_ERROR_LONG_KM} km)`);
  }
});

test("arc works out the orbit's axis once for each pin, not for each call: no SGP4 call and no allocation in a frame", () => {
  const group = createSatellites(stations);
  const t = ISS_EPOCH + 3_600_000;
  const positions = new Float32Array(group.count * 3);
  const segments = new Float32Array(group.count * 6);
  group.pin(t);
  group.arc(t, 120_000, positions, segments);
  const eccentric = group.sets.filter((set) => set.ECCENTRICITY >= ECCENTRIC_FROM).length;
  const before = group.propagations;
  for (let frame = 1; frame <= 50; frame += 1) group.arc(t + frame * 16, 120_000, positions, segments);
  assert.equal(group.propagations - before, 50 * eccentric * 2, "a frame between pins calls SGP4 only for the eccentric orbits");
  // the heap is read after a full collection each time: without one the reading swings by 10 MB either way with the collector's timing, more than the allowance
  v8.setFlagsFromString("--expose-gc");
  const collect = runInNewContext("gc") as () => void;
  collect();
  const heap = process.memoryUsage().heapUsed;
  for (let frame = 0; frame < 20_000; frame += 1) group.arc(t + frame * 16, 120_000, positions, segments);
  collect();
  assert.ok(process.memoryUsage().heapUsed - heap < 1_000_000, "20,000 frames leave less than 1 MB on the heap after a collection");
});

test("a highly eccentric orbit is capped too, by the speed SGP4 gives it, whether it is fast at its low point or slow at its high one", () => {
  const base = stations.find((set) => set.NORAD_CAT_ID === 25544)!;
  const molniya = { ...base, NORAD_CAT_ID: 9, OBJECT_NAME: "MOLNIYA", MEAN_MOTION: 2.00614, ECCENTRICITY: 0.74, INCLINATION: 63.4, ARG_OF_PERICENTER: 270, MEAN_ANOMALY: 0, BSTAR: 0, MEAN_MOTION_DOT: 0 };
  const group = createSatellites([molniya]);
  const t0 = Date.parse(`${molniya.EPOCH}Z`);
  const positions = new Float32Array(3);
  const segments = new Float32Array(6);
  const cap = 8 / 300;
  const span = 3600 * (1000 / 30);
  for (const age of [0, 3 * 3_600_000, 6 * 3_600_000]) {
    group.pin(t0);
    group.arc(t0 + age, span, positions, segments, 0);
    const whole = Math.hypot(segments[3]! - segments[0]!, segments[4]! - segments[1]!, segments[5]! - segments[2]!);
    group.arc(t0 + age, span, positions, segments, cap);
    const capped = Math.hypot(segments[3]! - segments[0]!, segments[4]! - segments[1]!, segments[5]! - segments[2]!);
    assert.ok(capped <= cap * 1.02, `${age} ms: ${capped.toFixed(4)} against a cap of ${cap.toFixed(4)}`);
    assert.ok(capped > cap * 0.9 || capped >= whole * 0.99, `${age} ms: capped to the cap, or whole when that is shorter`);
  }
});

test("a highly eccentric orbit is SGP4 itself on every frame: its streak is the real stretch of the orbit, not a turn at the mean motion", () => {
  const base = stations.find((set) => set.NORAD_CAT_ID === 25544)!;
  const molniya = { ...base, NORAD_CAT_ID: 9, OBJECT_NAME: "MOLNIYA", MEAN_MOTION: 2.00614, ECCENTRICITY: 0.74, INCLINATION: 63.4, ARG_OF_PERICENTER: 270, MEAN_ANOMALY: 0, BSTAR: 0, MEAN_MOTION_DOT: 0 };
  const group = createSatellites([molniya]);
  const km = 6371;
  const t0 = Date.parse(`${molniya.EPOCH}Z`);
  const positions = new Float32Array(3);
  const segments = new Float32Array(6);
  const here = new Float64Array(6);
  const there = new Float64Array(6);
  for (const [age, span] of [[-600_000, 20_000], [0, 120_000], [3 * 3_600_000, 120_000], [6 * 3_600_000, 20_000]] as const) {
    group.pin(t0 + 3_600_000);
    group.arc(t0 + 3_600_000 + age + 600_000, span, positions, segments);
    const ms = t0 + 3_600_000 + age + 600_000;
    assert.ok(group.exact(0, ms, here) && group.exact(0, ms - span, there));
    const length = Math.hypot(here[0]! - there[0]!, here[1]! - there[1]!, here[2]! - there[2]!) * km;
    const drawn = Math.hypot(segments[3]! - segments[0]!, segments[4]! - segments[1]!, segments[5]! - segments[2]!) * km;
    assert.ok(Math.abs(drawn - length) < 1, `streak ${drawn.toFixed(1)} km against ${length.toFixed(1)} km`);
    assert.ok(Math.hypot(positions[0]! - here[0]!, positions[1]! - here[1]!, positions[2]! - here[2]!) * km < 1, "the dot is where SGP4 puts it, however long since the last pin");
  }
});

test("an old element set mixed with fresh ones is the only one dimmed", () => {
  const fresh = madeUp("gps", 2, "2026-11-03T00:00:00");
  const old = madeUp("gps", 1, "2026-10-10T00:00:00", 800_000);
  const group = createSatellites([...fresh, ...old] as unknown as ElementSet[]);
  const out = new Float32Array(group.count * 3);
  group.at(Date.parse("2026-11-03T12:00:00Z"), out);
  assert.equal(group.placed, 3);
  const names = group.sets.map((set) => set.NORAD_CAT_ID);
  assert.deepEqual(names.map((id, i) => (group.dimmed[i] === 1 ? id : 0)).filter(Boolean), [806_000]);
});

test("a slice of the group is pinned at a time, each satellite from its own pin, and the places are as good as pinning the whole group at once", () => {
  const group = createSatellites([...stations, ...starlink]);
  const km = 6371;
  const t0 = Date.parse("2026-11-02T18:00:00Z");
  const positions = new Float32Array(group.count * 3);
  const segments = new Float32Array(group.count * 6);
  const here = new Float64Array(6);
  // a clock at 3,600 times real time, about 60 frames a second: a slice of the group at every frame, each at its own moment
  const speed = 3600;
  const frame = 1000 / 60;
  let next = 0;
  let ms = t0;
  group.pin(ms);
  const eccentric = group.sets.filter((set) => set.ECCENTRICITY >= ECCENTRIC_FROM).length;
  let widest = 0;
  for (let i = 0; i < 90; i += 1) {
    ms += speed * frame;
    const plan = pinPlan(group.count, next, frame);
    const before = group.propagations;
    for (const [first, count] of plan.runs) group.pin(ms, first, count);
    widest = Math.max(widest, group.propagations - before);
    next = plan.next;
  }
  assert.ok(widest <= Math.ceil(group.count / 30), `at most a thirtieth of the group (${group.count}) in one frame, ${widest} were`);
  assert.ok(widest < group.count - eccentric, "never the whole group at once");
  // the same clock with the whole group pinned once a second, as it was: the same kind of error, since a pin is up to a second old either way (an hour of orbit at 3,600 times)
  const whole = createSatellites([...stations, ...starlink]);
  const wholeOut = new Float32Array(group.count * 3);
  let at = t0;
  for (let i = 0; i < 90; i += 1) {
    at += speed * frame;
    if (i % 60 === 0) whole.pin(at);
  }
  ms += speed * frame;
  at += speed * frame;
  group.arc(ms, speed * frame, positions, segments);
  whole.arc(at, speed * frame, wholeOut, segments);
  let worst = 0;
  let worstWhole = 0;
  for (let i = 0; i < group.count; i += 1) {
    assert.ok(group.exact(i, ms, here), `satellite ${i} can be placed`);
    worst = Math.max(worst, Math.hypot(positions[i * 3]! - here[0]!, positions[i * 3 + 1]! - here[1]!, positions[i * 3 + 2]! - here[2]!) * km);
    whole.exact(i, at, here);
    worstWhole = Math.max(worstWhole, Math.hypot(wholeOut[i * 3]! - here[0]!, wholeOut[i * 3 + 1]! - here[1]!, wholeOut[i * 3 + 2]! - here[2]!) * km);
  }
  assert.ok(worst <= worstWhole * 1.25 + 5, `the slices put the worst satellite ${worst.toFixed(0)} km off, the whole group pinned once a second ${worstWhole.toFixed(0)} km`);
  assert.equal(group.placed, group.count);
});

test("pin takes a range, ignores one outside the group, and a satellite never pinned is pinned by the first arc", () => {
  const group = createSatellites(stations);
  const ms = Date.parse("2026-11-02T18:00:00Z");
  const positions = new Float32Array(group.count * 3);
  const segments = new Float32Array(group.count * 6);
  const none = group.propagations;
  group.pin(ms, group.count, 5);
  group.pin(ms, 0, 0);
  assert.equal(group.propagations, none, "nothing in the range, nothing placed");
  group.pin(ms, 1, 2);
  assert.ok(group.propagations - none <= 2);
  // the others have no pin yet: arc pins them rather than leaving them out
  assert.equal(group.arc(ms, 60_000, positions, segments), group.count);
});

test("the slice of a frame is its share of a second, from one to the whole group, and the slices go round the group", () => {
  assert.equal(PIN_PERIOD_MS, 1000);
  assert.equal(pinSliceSize(0, 16), 0);
  assert.equal(pinSliceSize(17_000, 1000 / 60), 284, "a 60 Hz frame pins about a sixtieth");
  assert.equal(pinSliceSize(17_000, 1000 / 30), 567, "a 30 Hz frame about a thirtieth");
  assert.equal(pinSliceSize(17_000, 250), 4250, "four frames a second pin a quarter each");
  assert.equal(pinSliceSize(17_000, 5000), 17_000, "a second or more between frames pins the whole group, as it always did");
  assert.equal(pinSliceSize(10, 0), 1, "at least one");
  assert.equal(pinSliceSize(3, 100), 1, "a tenth of three is one");
  assert.equal(pinSliceSize(2, 100_000), 2, "never more than the group, however long the pause");
  // round the group: at 60 Hz every satellite is pinned within a second, in runs that wrap
  const count = 2251;
  const pinned = new Uint32Array(count);
  let next = 0;
  let frames = 0;
  while (frames < 61) {
    const plan = pinPlan(count, next, 1000 / 60);
    for (const [first, n] of plan.runs) for (let i = first; i < first + n; i += 1) pinned[i]! += 1;
    next = plan.next;
    frames += 1;
  }
  assert.ok([...pinned].every((n) => n >= 1), "every satellite pinned within a second");
  assert.ok([...pinned].every((n) => n <= 2), "and not more than twice in 61 frames");
  assert.deepEqual(pinPlan(10, 8, 300), { runs: [[8, 2], [0, 1]], next: 1 }, "a slice that reaches the end goes on from the start");
  assert.deepEqual(pinPlan(10, 99, 300), { runs: [[0, 3]], next: 3 }, "a place beyond the end starts again");
  assert.deepEqual(pinPlan(0, 0, 16), { runs: [], next: 0 });
});
