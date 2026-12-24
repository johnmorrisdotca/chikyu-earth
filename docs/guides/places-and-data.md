---
title: Your places and your own data
section: how-to
order: 34
description: The reader's location and favourite places, and your own data through the data door.
---

## You are here, and places on the Earth

`route` on `<chikyu-earth>`, `<chikyu-earth-realistic>` and `<chikyu-space>` draws a line between two places (`lon,lat,lon,lat`). `routeInfo` gives the accurate distance on the Earth's real shape, the great-circle distance, the bearings and the flight time at 900 km/h. The line is off until set, and nothing is drawn at rest. See the [routes guide](routes.md).

`places` on `<chikyu-space>` and `<chikyu-earth-realistic>` marks places on the Earth, each with a beam, pin or ring (`places-look`) that stands out from the ground, turns with the Earth, is hidden on the far side and is dimmer at night.

- `kind: "here"` is the reader's location (brighter, with a gentle pulse), and other places are quieter favourites. Each may have a `color`.
- Up to 5,000 places: the first 32 in view stand up with their names, the rest are rings drawn in one call, and crowds are grouped with a count.
- `goToPlace(id)` turns the view to a place. In the space view `flyTo(lat, lon, { height, phase })` crosses at the camera's current height and then descends to hover over the place (30 km over land with `tiles-finer`, otherwise 400 km). A new `flyTo` or `goToPlace` curves the current move without stopping it, user input stops it, and with reduced motion it jumps.
- Names never overlap, and nothing is drawn at rest.
- A place may have a `layer` (switched with `place-layers`), its own `size` or `look` and a `namePriority`, so a harbour can be a short mark whose name gives way to a city's.
- Pressing a place fires `chikyu-place-click` with its `id` and `kind`. So does `Enter` after `P` and `Shift`+`P` have moved between places from the keyboard (a ring shows which, and a screen reader announces its name).
- `here-city` (off by default) names a `here` place after the nearest city within 100 km, in the page's language. kuni is loaded only then.

The package never asks for the reader's location, and stores and sends nothing: your page asks when a button is pressed and rounds the location with `nearby` first. See the [places guide](places.md).

Your own list of marks (a site's fireballs, say) uses the same property: `places = [{ id, lat, lon, size, label, color }]`, where a numeric `size` is the ring's radius in CSS pixels (1.5 to 14), so you can size each mark by your own data. Nothing is drawn until you set the list. Every mark in view beyond the first 32 (labelled marks come first) is a ring in one draw call. A mark behind the Earth is neither drawn nor pressable, a press fires `chikyu-place-click` with its `id`, and names keep clear of city names and `keepOut`. See the [page marks guide](page-marks.md). `<chikyu-earth>` uses `attachMarkers` instead.

```html
<chikyu-space places='[{"id":"me","lon":-79.4,"lat":43.7,"label":"You are here","kind":"here"}]'></chikyu-space>
```

## Outside data: the data door

The package draws, and you can bring the data. `@johnmorrisdotca/chikyu-earth/door` takes a finer map of the Earth, or a list of satellite orbit data, as a **source**: a small object with its own licence and credit, so that the screen can always say whose data it shows. With no source nothing changes: the Earth is drawn from the package's own pictures and tiles (`OWN_SOURCES`, written from `NOTICE.md`, never non-commercial or share-alike). A source of yours may be either, and the credit line shows that beside the licence.

```js
import { createSourceBook, creditLine, mapKeys, mergeElementSets, ownCredit } from "@johnmorrisdotca/chikyu-earth/door";

// A map of your own: here a day picture with no pictures behind it, only the keys it would answer. A real one fetches tiles, and says whose they are and under what licence.
const info = (id, name) => ({
  id,
  name: { en: name, ja: "私のデータ" },
  credit: { en: `${name}, A. Person (2026)`, ja: `私のデータ（A. Person、2026年）` },
  licence: { name: "CC BY-NC 4.0", url: "https://creativecommons.org/licenses/by-nc/4.0/", nonCommercial: true },
  url: "https://example.org/mine",
  retrieved: "2026-11-11",
});
const myMap = {
  kind: "tiles",
  layer: "day",
  info: info("my-map", "My map"),
  need: (place, detail) => mapKeys(place, detail, undefined, "mine/"),
  load: async () => ({ width: 512, height: 512, image: { width: 512, height: 512 } }),
  bytes: (tile) => tile.width * tile.height * 4,
};

// An element keeps a book like this one: `earth.addSource(myMap)` is `book.addSource(myMap)`, and `passes.addSource(mine)` is the same for orbit data.
const book = createSourceBook();
book.addSource(myMap);
const mine = {
  kind: "records",
  info: info("my-orbits", "My orbits"),
  records: () => [
    { OBJECT_NAME: "ISS (ZARYA)", EPOCH: "2026-11-10T00:00:00", MEAN_MOTION: 15.49, ECCENTRICITY: 0.0007, INCLINATION: 51.6, RA_OF_ASC_NODE: 335.9, ARG_OF_PERICENTER: 339.3, MEAN_ANOMALY: 20.6, NORAD_CAT_ID: 25544, BSTAR: 0.0001, MEAN_MOTION_DOT: 0.0001, MEAN_MOTION_DDOT: 0 },
    { OBJECT_NAME: "Broken", EPOCH: "2026-11-10T00:00:00", MEAN_MOTION: Number.NaN, ECCENTRICITY: 0, INCLINATION: 0, RA_OF_ASC_NODE: 0, ARG_OF_PERICENTER: 0, MEAN_ANOMALY: 0, NORAD_CAT_ID: 1, BSTAR: 0, MEAN_MOTION_DOT: 0, MEAN_MOTION_DDOT: 0 },
  ],
};
book.addSource(mine);
await book.ready();
const sets = mergeElementSets(book.elementLists());
console.log(`${sets.length} element set kept, ${book.stats().records["my-orbits"].skipped} left out: ${sets[0].set.OBJECT_NAME}`);
console.log(`the day map answers ${book.mapSources("day")[0].need({ lonMin: -10, lonMax: 10, latMin: -5, latMax: 5 }, 8192).join(", ")}`);
const credits = [ownCredit("chikyu-pictures", 1), { source: myMap.info, own: false, used: 6 }];
console.log(creditLine(credits, "en"));
console.log(creditLine(credits, "ja"));

book.enableSource("my-map", false);
console.log(`${book.mapSources("day").length} day maps with the source off`);
```

`<chikyu-earth-realistic>` takes map sources and `<chikyu-passes>` takes orbit data, with these members:

- `sources` and `addSource(source)`, which checks the source at once and returns a function that removes it
- `removeSource(id)` and `enableSource(id, on)`
- `data="own"`, to ignore every outside source
- `credits()` and `chikyu-creditschange`, which report whose data was in the last frame drawn

`earthTiles(base)` is a tile folder as a source (what `tiles="..."` means), and `elementsFrom(url, info)` makes a source from a URL you choose, read politely. All tiles in a view share one 72 MB budget with six loads at a time, and nothing is sent at rest. All existing attributes and functions still work. See the [data door guide](data-door.md).
