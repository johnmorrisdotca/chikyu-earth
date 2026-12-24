---
title: "A satellite's history, and the Observe view"
section: how-to
order: 24
description: "Launch and decay dates, a series of element sets that places a satellite at any past moment, a faded prediction after the newest set with its uncertainty, the mean height at each set for a chart, and the Observe view from outside the satellite with a trail of its recent orbits."
---

A satellite has many element sets over its life. `createSatelliteHistory(sets, options)` in `@johnmorrisdotca/chikyu-earth/satellites` takes all of them, with the launch and decay dates, and places the satellite at any time from the set **closest to that time** (with SGP4, from satellite.js, an optional peer dependency). **Chikyu fetches nothing:** your page supplies the sets (see [Satellites on the globe](satellites.md) for where to get them and the sources' rules). It runs on a server.

## Where it is at a given time

```js
import { altitudeSeries, createSatelliteHistory } from "@johnmorrisdotca/chikyu-earth/satellites";

// One satellite's history on a server: two element sets a week apart (your page brings them; chikyu fetches nothing), its launch and decay, and where it stands on four dates.
const set = (epoch, meanMotion, meanAnomaly) => ({
  OBJECT_NAME: "ISS (ZARYA)",
  OBJECT_ID: "1998-067A",
  EPOCH: epoch,
  MEAN_MOTION: meanMotion,
  ECCENTRICITY: 0.0007139,
  INCLINATION: 51.6332,
  RA_OF_ASC_NODE: 335.9757,
  ARG_OF_PERICENTER: 339.3739,
  MEAN_ANOMALY: meanAnomaly,
  NORAD_CAT_ID: 25544,
  BSTAR: 0.00012,
  MEAN_MOTION_DOT: 0.0001,
  MEAN_MOTION_DDOT: 0,
});
const sets = [set("2026-11-02T10:25:21.580320", 15.49150046, 20.6961), set("2026-11-09T10:25:21.580320", 15.50, 200)];
const history = createSatelliteHistory(sets, { launch: "1998-11-20", decay: "2031-01-01" });
for (const day of ["1998-01-01", "2026-11-05", "2026-11-20", "2031-06-01"]) {
  const now = history.describe(Date.parse(`${day}T12:00:00Z`));
  console.log(`${day}: ${now.status}${now.uncertaintyKm > 0 ? `, within ${Math.round(now.uncertaintyKm)} km` : ""}`);
}
console.log(altitudeSeries(sets).map((point) => `${new Date(point.epochMs).toISOString().slice(0, 10)} ${Math.round(point.altitudeKm)} km`).join(", "));
```

`history.describe(ms)` says, with no SGP4 call, which of six states a moment is in:

| `status` | The moment is | The satellite is |
| --- | --- | --- |
| `before-launch` | before launch | not drawn |
| `backcast` | after launch, before the oldest set | placed from the oldest set, propagated back |
| `tracked` | between the oldest and newest sets | placed from the closest set |
| `predicted` | after the newest set | placed from it and **drawn faded** |
| `decayed` | after its decay date | not drawn (`decayedMs` says when it came down) |
| `unplaceable` | a time SGP4 cannot handle (no usable set, or the satellite fell into the atmosphere) | not drawn |

The launch and decay dates come from `options.launch` and `options.decay` (a date such as `2026-11-02`, a date and time, or milliseconds), otherwise from the sets' `LAUNCH_DATE` and `DECAY_DATE`, otherwise (launch only) the start of the launch year in `OBJECT_ID`. `launchExact` says whether the launch was a given date. A decay date without a time means the end of that day. Sets that SGP4 cannot start from are left out and listed in `history.refused`, and the rest are sorted by epoch.

`history.exact(ms, out)` writes the position and velocity (in Earth radii and km/s, in the space view's axes) into `out` and returns the status. `history.trailInto(ms, orbits, out)` and `history.trail(ms, orbits, points)` return the satellite's path over its last `orbits` orbits, with each point computed from the set closest to its own time.

## How accurate a position is

Every placed moment has an `uncertaintyKm`, the stated uncertainty of the position given its distance `d` in days from the closest set: `baseKm + kmPerDay * d + kmPerDaySquared * d * d`. The defaults are 1 km, 3 km per day and 1.5 km per day squared (`DEFAULT_UNCERTAINTY`, `predictionUncertaintyKm(days, model)`; change them with the `uncertainty` option). It grows with time from a set, before or after, and is the **same** in both directions.

The defaults come from a comparison with NASA/JPL Horizons. The ISS, placed from the single recorded set of 2 November 2026, was 25, 59, 108 and 168 km from the Horizons ISS at 5.6, 7.6, 9.6 and 11.6 days (in right ascension, declination and distance from the Earth's centre; the default uncertainty is 1.4 to 2.5 times each measured error). The ISS is in a low orbit with a lot of drag, so for a higher orbit the figure is an upper bound rather than a forecast. A satellite that was reboosted or manoeuvred is further off, which no element set can predict.

## The space view

`setSatelliteHistory(id, history)` on `<chikyu-space>` takes the result of `createSatelliteHistory` (the element does not import satellite.js itself) and adds the satellite as the group `history:<id>`, a single satellite at index 0. At any time on the clock it is placed from the closest set. It is left out before launch and after it has come down, and **drawn faded after its newest set** (faded like an estimate, with `estimated` true in `info`, `placeSatellite` and the events). `satelliteHistory(id)` returns the history, for `describe(ms)`, so a page can say "launched", "predicted, within 40 km" or "came down on 2024-03-02". `setSatelliteHistory(id, null)` removes it.

## The Observe view

`observe(id, options)` puts the camera **outside the satellite** (the follow view, 3,000 km back by default, with your model if you set one) while the Earth turns and slides beneath, and draws the satellite's **trail over its last `orbits` orbits** (0.25 to 20, 3 by default) as one line behind it.

- The trail is the satellite's own path, computed with the same SGP4 from the set closest to each of its moments. It therefore runs back at any clock speed, and is shorter where the satellite had not yet launched.
- It is drawn from past points kept on a grid of 96 per orbit, so a frame costs one SGP4 call plus the points that have entered the window, never the whole trail. It is rebuilt only when the clock moves, and **nothing is drawn at rest or off screen**.
- `observe(null)` stops, as does any other `ride`. `element.observing` says what is shown.
- Any satellite in any group can be observed (`observe({ group, index })`, or its NORAD number): a history is not required.

Here is the same example on a page:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>The Observe view: outside a satellite, with its trail</title>
  </head>
  <body>
    <chikyu-space time="2026-11-02T20:00Z" speed="0" texture-base="/textures/" style="width: 420px"></chikyu-space>
    <script type="module" src="./main.ts"></script>
  </body>
</html>
```

```ts no-run
import "@johnmorrisdotca/chikyu-earth/space/element";
import { createSatelliteHistory, type ElementSet } from "@johnmorrisdotca/chikyu-earth/satellites";

// The ISS's element sets (see the satellites guide for where to get them: your page brings them, chikyu fetches nothing).
const sets: ElementSet[] = [
  {
    OBJECT_NAME: "ISS (ZARYA)",
    OBJECT_ID: "1998-067A",
    EPOCH: "2026-11-02T10:25:21.580320",
    MEAN_MOTION: 15.49150046,
    ECCENTRICITY: 0.0007139,
    INCLINATION: 51.6332,
    RA_OF_ASC_NODE: 335.9757,
    ARG_OF_PERICENTER: 339.3739,
    MEAN_ANOMALY: 20.6961,
    NORAD_CAT_ID: 25544,
    BSTAR: 0.00012,
    MEAN_MOTION_DOT: 0.0001,
    MEAN_MOTION_DDOT: 0,
    LAUNCH_DATE: "1998-11-20",
  },
];

const space = document.querySelector("chikyu-space")!;
// The history places it from the set nearest each moment, not before its launch, shaded (a prediction) after its newest set.
const history = createSatelliteHistory(sets);
space.setSatelliteHistory(25544, history);
// Observe: the camera outside the satellite, the Earth turning beneath, and its path over its last 3 orbits behind it.
space.observe(25544, { orbits: 3 });
const now = history.describe(Date.parse("2026-11-02T20:00:00Z"));
console.log(now.status, `within ${Math.round(now.uncertaintyKm)} km`); // predicted within 2 km
```

## Mean height at each set

`altitudeSeries(sets)` returns one point `{ epochMs, altitudeKm, noradId }` for each usable set, oldest first: the height averaged over one revolution around the set's epoch (SGP4 at 24 moments), above the mean Earth radius of 6,371 km. In a chart, a station's reboosts appear as steps and a satellite's slow decay as a slope. The example above prints one. Your page draws the chart.

## Limitations

A series of element sets is not a measured track. Before the oldest set, after the newest and between two sets far apart, SGP4 propagates a model forward or back, and `uncertaintyKm` says how far to trust it. The package gives no position for a satellite after it has decayed, and fetches nothing.
