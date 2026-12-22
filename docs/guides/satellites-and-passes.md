---
title: Satellites, passes, riding along and sheets
section: how-to
order: 35
description: Satellites, when the ISS passes over, riding along and printable sheets.
---

## Satellites

The ISS, a space station or thousands of Starlink satellites at the places SGP4 puts them for the date and time shown, on `<chikyu-space>`: a group is one draw call however many it holds, press one to get its name, height and speed, and its orbit is drawn. Chikyu fetches nothing: your page passes in orbital elements (CelesTrak's JSON, within its usage policy), and satellite.js (MIT, an optional peer) does the maths about once a second, with every frame between interpolated. `fetchElements(url)` reads OMM JSON, CSV or TLE from an address you choose, politely (https, not again within two hours, stop on any answer that is not 200). A satellite whose elements are more than 14 days from the time shown is drawn dimmer, and one more than 30 days away is left out. A group is hidden while the clock runs faster than 60 times real time. `nearest` and `within` say which satellites are closest to a place, a direction in the sky or another satellite, and `closeApproach` the next time two of them pass; each call places every satellite once and does not run again by itself. `ringSatellites` rings the ones you name. `createSatelliteHistory(sets, { launch, decay })` gives one satellite a history: it is placed at any moment from the element set nearest that moment, not before its launch or after it has come down (`describe(ms)` says when), and after the newest set as a shaded prediction with its uncertainty stated and growing (`uncertaintyKm`, checked against NASA/JPL Horizons); `altitudeSeries(sets)` is the mean height at each set's epoch for a chart; on `<chikyu-space>`, `setSatelliteHistory(id, history)` draws it and `observe(id, { orbits })` is the Observe view, outside the satellite with the Earth turning and its trail over its last orbits ([guide](satellite-history.md)). A small catalogue (`SATELLITE_GROUPS`, `CATALOGUE`, `findInCatalogue`) names fourteen groups (stations, weather, GPS, Galileo, OneWeb and more) and about forty satellites worth following, with no elements in it. The guide has the rules for getting elements and the budget, each line tested: [satellites guide](satellites.md), [docs/satellites.md](../satellites.md).

<p align="center"><img alt="The ISS, ringed, over South Africa on 3 November 2026, with its orbit and the stations' orbits" src="../images/space-sat-iss.png" width="420"></p>

```ts no-run
import "@johnmorrisdotca/chikyu-earth/space/element";
import { createSatellites, type ElementSet } from "@johnmorrisdotca/chikyu-earth/satellites";

const elements: ElementSet[] = await (await fetch("/my-celestrak-copy.json")).json();
document.querySelector("chikyu-space")!.setSatellites("stations", createSatellites(elements), { orbits: true });
```

### Find satellites by kind

Try `findInCatalogue("low Earth orbit")`, `findInCatalogue("robotic space telescope")` or `findInCatalogue("静止軌道")` (geostationary orbit) from `.../satellites`. The named satellites, groups and `catalogueRows()` carry sorted tag IDs, including broader kinds. `TAGS` gives the English and Japanese labels, readings and search words. Use `findCatalogueTags` to look up a kind for your own list and `catalogueFacets` to count every matching named satellite. [Satellite guide](satellites.md)

`readCatalogueRecords` and the packed catalogue reader derive tags from each object's type and orbit class. `findCountries("South American countries")` searches the globe's outlines by Chizu's geographic groups as well as by name or code. [Catalogue guide](catalogue.md)

## Passes: when can I see the ISS?

<p align="center"><img alt="The passes page on a desk: a place, the satellite, the days and the sky to choose; the list of passes; the sky dome with the pressed pass drawn across it; and the same path on a small globe" src="../images/passes-desk.webp" width="760"></p>

`findPasses(elements, place, { from, to })` gives the next passes of a satellite over a place: when it comes up, is highest and goes down (UTC, with the compass word and degrees at each, and the height), how bright it looks, and whether it can be seen, which needs the satellite in sunlight while the watcher's sky is in civil twilight or darker (each pass says which). It is a pure function over the same SGP4 as the rest, with no DOM and no clock. `skySvg` draws a pass across the sky as an SVG string, `groundTrack` gives the path under the satellite for a globe, and `<chikyu-passes>` lists the passes and draws the dome, in English and Japanese. The ISS, Tianhe and Hubble have estimated standard magnitudes (from their size and an assumed albedo); give better ones with `magnitudes`.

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

Passes are only as good as the orbit data are new: each pass says how old its elements are, and the ISS's change with every reboost. Checked against Skyfield (249 passes: every time within a second, directions within 0.06 degree), and by hand against a sky-watching site's published predictions (all found, times within two seconds). Brightness is a model from the satellite's size, good to a magnitude or two. The guide has the numbers and the rules: [passes guide](passes.md). The demo's page [Passes over me](https://johnmorrisdotca.github.io/chikyu-earth/passes.html) has a map, a search, "My location" (asked for only when pressed) and the code for every way a page is made.

## Riding along

<p align="center"><img alt="Riding along with the ISS, tipped towards the horizon: the Earth's curve and atmosphere, and the orbits of the other stations in the sky" src="../images/space-ride-horizon.png" width="420"></p>

`space.ride({ group: "stations", index: 0 }, { look: "horizon" })` puts the camera on the ISS (or a Starlink satellite, the Moon, a planet) at its real place for the moment shown and looks at the Earth, which goes by beneath
as the body moves along its orbit; switch to another body and the camera glides there; from one satellite to another it glides round the Earth along the great circle, never through it and at least 100 km above the ground, with the facing kept level, so a satellite on the far side is reached in one smooth flight and Back is the same flight the other way. Straight down or toward the horizon, from the body or following it at a distance, time faster or slower. A ridden satellite is in the picture by default (the camera a little behind and above it, a small drawing of it where the page has no model, not to scale); `ride-viewpoint="inside"` (property `rideViewpoint`, option `viewpoint`) puts the camera at the satellite instead. A drag turns the view where the camera is, like turning your head (the satellite leaves the picture as you look away); `ride-drag="orbit"` (property `rideDrag`, option `drag`) takes the camera round the satellite as before. Seen from above, the model shrinks as the ride rises and hands over to the ordinary mark by 2,000 km; `ride-model-size="fixed"` (property `rideModelSize`, option `modelSize`) keeps one size at every height. `ride-up="north"` (property `rideUp`, option `up`) puts north at the top of the view above a satellite, so it is seen to go the way it really goes; a small compass on a ride shows north and the heading (`compass="off"` hides it; `compass-place` puts it in another corner, `top-left` by default, and `compass-offset="x,y"` sets the pixels in from that corner, 8,8 by default; properties `compassPlace` and `compassOffset`), `rideTrack` and `chikyu-ride-track` give the heading, ground point and whether the Sun lights it, and the chosen orbit is amber in sunlight and blue in the Earth's shadow (`path-light="off"` for one colour). `ride-model-share`, `ride-model-seat` and `ride-zoom` frame and zoom the ridden satellite (properties `rideModelShare`, `rideModelSeat`, `rideZoom`). `face("ahead")` (behind, left, right, down, up; the keys W, S, A, D, F, R) turns a ride from the satellite or following it that way; the view above a satellite looks down on it and has no facings, so there `face()` returns `false` and the camera stays as it was. In every view the camera is never under the ground: it is held at least 1 km above it. It animates continuously, so it keeps to the
same budget: at most 30 frames a second (one a second for reduced motion), nothing drawn while paused, out of sight or hidden. [Ride along guide](ride-along.md), [docs/ride-along.md](../ride-along.md).

## Printable sheets

`@johnmorrisdotca/chikyu-earth/sheets` draws five printable sheets for children and everyone as SVG strings measured in millimetres, with no browser and no dependency: the globe to colour (the continents in thick outlines, the continents and oceans named; three sides), a world map, a "my country" sheet (the outline, the capital as a star, a box to draw the flag), day and night for a date and time (the line between them from the package's own sun position, the night hatched so black and white prints well) and the seasons (the Earth at the March and September equinoxes and the June and December solstices, tilted 23.4 degrees, with the length of the day at 45 degrees north). A4, US Letter, A3 or Tabloid, English or Japanese, thick lines and big type (`kid`) or thin and small (`normal`). The demo's [sheets page](https://johnmorrisdotca.github.io/chikyu-earth/kids.html) puts kazoku-ui's header (the brand, the title, a Name box) and footer (credits, version, a QR code) round them and has Print / save PDF, and the Pages build makes [ready-made PDFs](https://johnmorrisdotca.github.io/chikyu-earth/pdf/). [Guide](printable-sheets.md).

```ts
import { dayNightSvg, globeSheetSvg, terminator } from "@johnmorrisdotca/chikyu-earth/sheets";

const room = { widthMm: 184.6, heightMm: 180 };
console.log(globeSheetSvg("americas", { ...room, lang: "en" }).includes("North"));
console.log(dayNightSvg(Date.UTC(2026, 5, 21, 12), room).includes('data-sun="0.'), terminator(Date.UTC(2026, 5, 21, 12), 12).length);
```
