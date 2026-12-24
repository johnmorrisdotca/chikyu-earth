---
title: Satellites, passes, riding along and sheets
section: how-to
order: 35
description: Satellites, ISS passes, riding along and printable sheets.
---

## Satellites

`<chikyu-space>` draws the ISS, a space station or thousands of Starlink satellites at the positions SGP4 calculates for the date and time shown. A group is one draw call, however many satellites it has. Press a satellite to see its name, height and speed, and to draw its orbit.

Chikyu fetches nothing: your page passes in orbital elements (CelesTrak's JSON, within its usage policy). satellite.js (MIT, an optional peer dependency) does the calculations about once a second, and the frames in between are interpolated.

- `fetchElements(url)` reads OMM JSON, CSV or TLE from a URL you choose, politely (HTTPS only, not again within two hours, and it stops on any response other than 200).
- A satellite whose elements are more than 14 days from the time shown is drawn dimmer. One more than 30 days away is left out.
- When the clock runs faster than 60 times real time, satellites are drawn as short streaks along their orbits.
- `nearest` and `within` find the satellites closest to a place, a direction in the sky or another satellite, and `closeApproach` finds when two of them pass closest within a time span. Each call places every satellite once and does not repeat by itself.
- `ringSatellites` rings the satellites you name.
- `createSatelliteHistory(sets, { launch, decay })` gives one satellite a history. It is placed at any time from the element set closest to that time, but not before launch or after re-entry (`describe(ms)` says when those were). After the newest element set, it is shown as a faded prediction with a stated uncertainty that grows with time (`uncertaintyKm`, checked against NASA/JPL Horizons). `altitudeSeries(sets)` returns the mean height at each epoch, for a chart.
- On `<chikyu-space>`, `setSatelliteHistory(id, history)` draws a history, and `observe(id, { orbits })` opens the Observe view: from outside the satellite, with the Earth turning and a trail of its recent orbits ([guide](satellite-history.md)).
- A small catalogue (`SATELLITE_GROUPS`, `CATALOGUE`, `findInCatalogue`) names fourteen groups (stations, weather, GPS, Galileo, OneWeb and more) and about forty satellites worth following. It contains no elements.

The [satellites guide](satellites.md) has the rules for getting elements and the performance budget, and [docs/satellites.md](../satellites.md) lists the test for each budget rule.

<p align="center"><img alt="The ISS, ringed, over South Africa on 3 November 2026, with its orbit and the stations' orbits" src="../images/space-sat-iss.png" width="420"></p>

```ts no-run
import "@johnmorrisdotca/chikyu-earth/space/element";
import { createSatellites, type ElementSet } from "@johnmorrisdotca/chikyu-earth/satellites";

const elements: ElementSet[] = await (await fetch("/my-celestrak-copy.json")).json();
document.querySelector("chikyu-space")!.setSatellites("stations", createSatellites(elements), { orbits: true });
```

### Find satellites by kind

Try `findInCatalogue("low Earth orbit")`, `findInCatalogue("robotic space telescope")` or `findInCatalogue("静止軌道")` (geostationary orbit), imported from `.../satellites`. The named satellites, groups and `catalogueRows()` have sorted tag IDs, including broader categories. `TAGS` has the English and Japanese labels, readings and search words. Use `findCatalogueTags` to look up a category for your own list, and `catalogueFacets` to count all matching named satellites. See the [satellites guide](satellites.md).

`readCatalogueRecords` and the packed catalogue reader derive tags from each object's type and orbit class. `findCountries("South American countries")` searches the globe's outlines by Chizu's geographic groups as well as by name or code. See the [catalogue guide](catalogue.md).

## Passes: when can I see the ISS?

<p align="center"><img alt="The passes page on a desk: a place, the satellite, the days and the sky to choose; the list of passes; the sky dome with the pressed pass drawn across it; and the same path on a small globe" src="../images/passes-desk.webp" width="760"></p>

`findPasses(elements, place, { from, to })` returns a satellite's next passes over a place: when it rises, peaks and sets (in UTC, with the direction (compass point and degrees) and height above the horizon at each), how bright it looks and whether it can be seen. To be seen, the satellite must be in sunlight while the observer's sky is at civil twilight or darker (each pass says which). It is a pure function that uses the same SGP4 as the rest, with no DOM and no clock.

- `skySvg` draws a pass across the sky as an SVG string.
- `groundTrack` returns the path below the satellite, for a globe.
- `<chikyu-passes>` lists the passes and draws the sky dome, in English and Japanese.

The ISS, Tianhe and Hubble have standard magnitudes estimated from their size and an assumed albedo. Pass better ones in `magnitudes`.

```ts
import { findPasses } from "@johnmorrisdotca/chikyu-earth/passes";

const iss = {
  OBJECT_NAME: "ISS (ZARYA)",
  EPOCH: "2026-11-09T04:58:46.240896",
  MEAN_MOTION: 15.49270212,
  ECCENTRICITY: 0.00072974,
  INCLINATION: 51.6321,
  RA_OF_ASC_NODE: 302.4538,
  ARG_OF_PERICENTER: 5.2479,
  MEAN_ANOMALY: 354.8585,
  NORAD_CAT_ID: 25544,
  BSTAR: 0.0001553356,
  MEAN_MOTION_DOT: 8.201e-5,
  MEAN_MOTION_DDOT: 0,
};
const from = Date.UTC(2026, 10, 10);
const tokyo = { latitude: 35.69, longitude: 139.69 };
const [next] = findPasses(iss, tokyo, { from, to: from + 5 * 86_400_000 });
console.log(next ? `${new Date(next.highest.ms).toISOString()}: ${next.highest.compass}, ${Math.round(next.highest.altitude)} degrees, ${next.sky}` : "none");
```

A pass is only as accurate as its orbit data is recent. Each pass reports the age of its elements, and the ISS's elements change with every reboost. Predictions were checked against Skyfield (249 passes: every time within a second and every direction within 0.06 degrees), and by hand against a sky-watching site's published predictions (all found, with times within two seconds). Brightness is modelled from the satellite's size and is good to a magnitude or two. The [passes guide](passes.md) has the figures and rules. The demo page [Passes over me](https://johnmorrisdotca.github.io/chikyu-earth/passes.html) has a map, a search, "My location" (requested only when pressed) and code for every way of building such a page.

## Riding along

<p align="center"><img alt="Riding along with the ISS, tipped towards the horizon: the Earth's curve and atmosphere, and the orbits of the other stations in the sky" src="../images/space-ride-horizon.png" width="420"></p>

`space.ride({ group: "stations", index: 0 }, { look: "horizon" })` puts the camera on the ISS (or a Starlink satellite, the Moon or a planet), at its real position for the time shown, looking at the Earth, which passes beneath as the body moves along its orbit. You can ride from the body or follow it from a distance, look straight down or towards the horizon, and run time faster or slower.

- **Switching rides.** The camera glides to the new body. Between satellites it follows the great circle around the Earth, at least 100 km above the ground and never through the Earth, keeping its facing level. So a satellite on the far side is one smooth flight away, and Back is the same flight reversed.
- **Viewpoint.** By default a ridden satellite is in the picture: the camera is a little behind and above it, and if your page has no model, a simple drawing (not to scale) stands in. `ride-viewpoint="inside"` (property `rideViewpoint`, option `viewpoint`) puts the camera at the satellite instead.
- **Dragging** turns the view at the camera, like turning your head, so the satellite leaves the picture as you look away. `ride-drag="orbit"` (property `rideDrag`, option `drag`) moves the camera around the satellite instead, as before.
- **From above**, the model shrinks as the ride climbs and becomes the ordinary mark by 2,000 km. `ride-model-size="fixed"` (property `rideModelSize`, option `modelSize`) keeps one size at every height. `ride-up="north"` (property `rideUp`, option `up`) puts north at the top of the view above a satellite, so you see which way it really moves.
- **Compass and heading.** A small compass shows north and the heading (`compass="off"` hides it). `compass-place` chooses the corner (`top-left` by default) and `compass-offset="x,y"` the distance from it in pixels (8,8 by default); the properties are `compassPlace` and `compassOffset`. `rideTrack` and `chikyu-ride-track` give the heading, the point on the ground and whether the satellite is sunlit. The selected orbit is amber in sunlight and blue in the Earth's shadow (`path-light="off"` for one colour).
- **Framing.** `ride-model-share`, `ride-model-seat` and `ride-zoom` frame and zoom the ridden satellite (properties `rideModelShare`, `rideModelSeat`, `rideZoom`).
- **Facing.** `face("ahead")` (also behind, left, right, down, up; keys W, S, A, D, F, R) turns a ride from or following a satellite that way. The view above a satellite looks down at it and has no facings, so there `face()` returns `false` and the camera does not move.
- **Above ground.** In every view the camera is held at least 1 km above the ground.

A ride animates continuously, so it has the same budget as the rest: at most 30 frames a second (one a second with reduced motion), and nothing drawn while paused, off screen or hidden. See the [ride-along guide](ride-along.md) and [docs/ride-along.md](../ride-along.md).

## Printable sheets

`@johnmorrisdotca/chikyu-earth/sheets` draws five printable sheets, for children and everyone else, as SVG strings measured in millimetres, with no browser and no dependencies:

- the globe to colour (continents in thick outlines, with the continents and oceans named; three sides)
- a world map
- a "my country" sheet (the outline, the capital as a star and a box to draw the flag in)
- day and night for a date and time (the dividing line comes from the package's own Sun position, and night is hatched so that it prints well in black and white)
- the seasons (the Earth at the March and September equinoxes and the June and December solstices, tilted 23.4 degrees, with the length of the day at 45 degrees north)

They come in A4, US Letter, A3 or Tabloid, in English or Japanese, with thick lines and large type (`kid`) or thin lines and small type (`normal`). The demo's [sheets page](https://johnmorrisdotca.github.io/chikyu-earth/kids.html) adds kazoku-ui's header (brand, title, a Name box) and footer (credits, version, a QR code) and has Print / save PDF. The Pages build also makes [PDFs ready to print](https://johnmorrisdotca.github.io/chikyu-earth/pdf/). See the [guide](printable-sheets.md).

```ts
import { dayNightSvg, globeSheetSvg, terminator } from "@johnmorrisdotca/chikyu-earth/sheets";

const room = { widthMm: 184.6, heightMm: 180 };
console.log(globeSheetSvg("americas", { ...room, lang: "en" }).includes("North"));
console.log(dayNightSvg(Date.UTC(2026, 5, 21, 12), room).includes('data-sun="0.'), terminator(Date.UTC(2026, 5, 21, 12), 12).length);
```
