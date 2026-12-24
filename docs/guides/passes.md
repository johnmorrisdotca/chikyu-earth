---
title: When can I see the ISS? Satellite passes over a place
section: how-to
order: 9
description: Find when the ISS, Tiangong, Hubble or any satellite crosses the sky over a place, which way to look, how bright it is and whether it can be seen, with a sky dome, a built-in element and a comparison with Skyfield.
---

`findPasses` calculates a satellite's next passes over a place: when it rises, peaks and sets, its direction at each moment, how bright it looks and whether it can be seen (which requires the satellite to be sunlit while the observer's sky is dark). It uses the same SGP4 as `createSatellites`, is a pure function with no DOM and no clock, and runs on a server. The package also has `skySvg` (the path across the sky, as an SVG string), `groundTrack` (the path over the Earth, for a globe) and the `<chikyu-passes>` element, which lists the passes and draws the sky dome.

## Install

```sh
npm install @johnmorrisdotca/chikyu-earth satellite.js
```

`satellite.js` (MIT, version 6) is an optional peer dependency, as for the satellites. The package fetches no orbit data: your page passes it in (see [Satellites on the globe](satellites.md) for where to get it and the rules).

## One call

```js
import { findPasses } from "@johnmorrisdotca/chikyu-earth/passes";

// When the ISS crosses the sky over London, from one downloaded element set: the same answer on a server as in a page.
const iss = {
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
};
const day = Date.UTC(2026, 10, 3);
const [pass] = findPasses(iss, { latitude: 51.5074, longitude: -0.1278 }, { from: day, to: day + 3 * 86_400_000 }, { all: true });
console.log(`${pass.name}: highest ${Math.round(pass.highest.altitude)} degrees in the ${pass.highest.compass}, ${pass.reason}`);
```

`findPasses(sets, observer, window, options)` takes one element set or several, a place (`latitude`, `longitude`, `heightM`), a time span (`from` and `to`, in milliseconds since the Unix epoch) and options. A pass is listed when its highest point is in the span. By default only visible passes are listed. `all: true` lists all passes and says why each invisible one cannot be seen.

## What a pass contains

- `start`, `highest` and `end`: each has the time in UTC (`ms`), the direction (`azimuth` in degrees from north, and `compass`, one of the sixteen compass points such as `SSE`), the `altitude` above the horizon in degrees and the distance. A pass is the time spent above `minAltitude`, 10 degrees by default, because below that there are trees, buildings and haze (sky-watching tables use 10 too). Set `minAltitude: 0` to start at the horizon. Altitudes are geometric, with no refraction.
- `visible`: the visible part of the pass, with its own `start`, `highest` and `end`, or `undefined` when there is none. It begins when the satellite is lit, the sky is dark enough, the satellite is bright enough and it is above the minimum altitude, and ends when any of these stops being true. The ISS often goes into the Earth's shadow part way through a pass, so the visible part ends before the pass does.
- `reason`: why the pass is or is not visible.

  | `reason` | Meaning |
  | --- | --- |
  | `visible` | it can be seen |
  | `daylight` | the sky is too bright for the whole pass |
  | `shadow` | the sky is dark, but the satellite is in the Earth's shadow for the whole pass |
  | `faint` | it is lit and the sky is dark, but it is too faint |
- `sky` and `sunAltitude`: how dark the observer's sky is, from the Sun's altitude: `day`, `civil` twilight (Sun up to 6 degrees below the horizon), `nautical` (6 to 12), `astronomical` (12 to 18) or `night`. By default a pass counts as visible in civil twilight or darker, and the pass says which it was. Use `sky: "nautical"` to require a darker sky, as some sky-watching tables do. The Sun position is the package's own low-precision one, accurate to about 0.02 degrees. Day ends when the Sun's centre is 0.833 degrees below the horizon.
- `sunlit`: the satellite is in sunlight for at least part of the pass. The Earth's shadow is modelled as a cylinder with the equatorial radius.
- `magnitude`: the brightest it gets during the visible part (or, if no part is visible, during the lit part). Smaller is brighter: Sirius, the brightest star, is about -1.5, and Venus at its brightest about -4.6.
  - It is calculated from the satellite's standard magnitude (its brightness at 1,000 km with half of it lit), the distance and the Sun-satellite-observer angle, treating the satellite as an evenly reflecting sphere.
  - For the ISS, Tianhe and Hubble the package estimates the standard magnitude from a rough cross-section (`ESTIMATED_CROSS_SECTIONS`: about 2,000, 200 and 70 square metres, from sizes published by the space agencies) and an assumed albedo of 0.2 (`standardMagnitude`, using a solar magnitude of -26.74). This gives -0.8, 2.3 and 2.9 (`STANDARD_MAGNITUDES`).
  - This is a model, not a measurement. A real satellite is not a sphere (the station is mostly solar panels, which can flash), so the brightness is only good to a magnitude or two. To give better figures, from your own observations or a table you may use, pass `magnitudes: { 25544: -1.8 }`.
  - A satellite with no known standard magnitude has no `magnitude` and is never treated as too faint. A satellite fainter than `limitingMagnitude` (4 by default) counts as not visible.
- `elementEpochMs`, `elementAgeDays` and `stale`: the age of the orbit data at the time of the pass.

`satelliteAt(set, observer, ms)` gives the same information for a single moment, `passPath` gives a pass's track across the sky and `groundTrack` the points directly below the satellite.

## Passes depend on fresh orbit data

A prediction is only as good as its elements. SGP4's error grows by a few kilometres a day, and each time the station is reboosted (every month or two) it moves much further than that at once, so elements from before a reboost are wrong. Every pass therefore reports the age of its elements (`elementAgeDays`), `stale` is true after two weeks (`DEFAULT_DIM_AFTER_DAYS`) and a pass more than 30 days from its elements (`maxAgeDays`) is left out. The demo shows the date its orbit data was downloaded next to the list. For the ISS, download new elements at least every few days, and follow the source's rules.

## Accuracy

The same element sets, downloaded from CelesTrak on 9 November 2026, were run through Skyfield, which shares no code with this package or satellite.js. The results are kept in `test/recorded/` with their source and date.

- **Skyfield** 1.55 with the Python `sgp4` package and NASA's DE421 (generated by `scripts/passes-reference.py`): 249 passes of the ISS, Tianhe and Hubble over London, Sydney, Quito and Tokyo across ten days. Every rise, peak and set is within 1 second of Skyfield's (the worst was 0.3 s), and the number of passes is the same. At the times Skyfield gives, the direction is within 0.06 degrees (not compared straight overhead, where a tiny movement changes it a lot), the altitude within 0.005 degrees, the distance within 50 metres and the Sun's altitude within 0.005 degrees. Of 747 moments, one differs on sunlight: it is within seconds of the edge of the Earth's shadow, which Skyfield models as a cone and this package as a cylinder.
- **By hand**, the results were also compared on 9 November 2026 with the published predictions of a popular sky-watching site (none of its data is in this package). All 249 passes above 10 degrees were found, with times within 2 seconds (the site shows whole seconds) and the same compass directions. Brightness has no such check: it comes from the model above.

Times are UTC from SGP4, with the Earth's rotation given by Greenwich mean sidereal time. The small difference between UTC and the Earth's actual rotation (under a second) is not corrected, which amounts to a few hundred metres at most.

## On a page: the element

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Passes of the ISS over Tokyo</title>
  </head>
  <body>
    <script type="module" src="https://cdn.jsdelivr.net/npm/@johnmorrisdotca/chikyu-earth/passes/element/+esm"></script>
    <!-- Your page chooses where the orbit data come from (its own file, or a source whose terms it has read); this address is an example. -->
    <chikyu-passes latitude="35.69" longitude="139.69" days="5" time-zone="Asia/Tokyo" elements-src="https://example.org/elements.json"></chikyu-passes>
  </body>
</html>
```

`<chikyu-passes>` lists the passes (the visible ones, or all with `show="all"`), draws the sky dome and shows details of the pass you press, in English or Japanese (`lang`).

| Attribute | Meaning |
| --- | --- |
| `latitude`, `longitude`, `height` | the observer |
| `days` | 1 to 14 |
| `sky` | how dark the sky must be |
| `satellite` | a NORAD number, to list one of several sets |
| `from` | the start time, read once (by default, when the page first needs it) |
| `min-altitude` | the minimum altitude |
| `time-zone`, `utc-offset` | the time zone to show (`Asia/Tokyo`), or a fixed offset. The browser's zone by default. UTC is always shown too. |

Orbit data comes from the `elements` property or from `elements-src`, a URL read once when the element is added to the page, with the politeness rules of `fetchElements` (nothing is requested again within two hours, and a source that failed is left alone). The element never polls. It fires `chikyu-pass-select` with the pass when one is pressed, so a page can draw its own picture (the demo draws the ground track on a globe). A `<div slot="ground">` inside the element is shown next to the dome.

The demo page [Passes over me](https://johnmorrisdotca.github.io/chikyu-earth/passes.html) has a map, a search, a "My location" button (the browser is asked only when it is pressed, never on load) and code for every way of building such a page: a script tag, an ES module, React, Vue, Angular, Svelte and an iframe of `passes-embed.html`.

## The budget

Nothing runs on a timer. A list is calculated when something it shows changes: ten days of the ISS take a few tens of milliseconds, and three satellites a little longer. The element reads the clock once and fetches at most once when it is added to a page.
