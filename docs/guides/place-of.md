---
title: The place under a point
section: how-to
order: 22
description: Ask which country, sea, continent and city a longitude and latitude are over, and how that changes along a ground track.
---

`@johnmorrisdotca/chikyu-earth/place` answers "where is this?" for one point, or for a list of points that form a ground track. A page that never imports it does not load it. Nothing is drawn.

## One point

```js
import { alongTrack, placeOf } from "@johnmorrisdotca/chikyu-earth/place";

const paris = placeOf(2.35, 48.86);
const ocean = placeOf(-150, 0);
const cities = {
  nearest() {
    return { city: { id: "Q90", name: { en: "Paris", ja: "パリ" }, country: "FR", lat: 48.8566, lon: 2.3522 }, km: 0.5 };
  },
};
const named = placeOf(2.35, 48.86, { cities });
const track = alongTrack([
  { lon: -40, lat: 40, t: 0 },
  { lon: -3.7, lat: 40.4, t: 1 },
  { lon: 2.35, lat: 48.86, t: 2 },
]);
console.log(paris.country.code, paris.continent.id);
console.log(ocean.sea.id, ocean.country === null);
console.log(named.nearestCity.name, Math.round(named.nearestCity.bearingDeg));
console.log(track.map((row) => row.entering.id).join(" "));
```

`placeOf(lon, lat)` returns five fields:

- **country** is set when the point is inside a country outline, using the same Natural Earth 1:110m shapes as the line globe. `code` is the two-letter code, or null for the few outlines that have none. `name` and `nameJa` are the English and Japanese names.
- **near** is set instead when the point is outside every outline but within 50 km of one (`PLACE_COAST_KM`). An outline at that scale can be tens of kilometres from the real coast, so a point that close is not reported as inside a country. `distanceKm` is the distance to the outline. You can treat this as approaching that country.
- **sea** is set only when `country` is not. It is the nearest named sea, gulf, bay or ocean whose reference point is within that water's reach (`SEA_REACH_KM`). A smaller body of water has a nearer point, so the Mediterranean wins over the Atlantic where both would fit. Oceans are not simply assigned to the nearest reference point on the sphere: the Atlantic's is near the equator, so that rule would call the North Atlantic the Arctic. A point that no water reaches has `sea` null.
- **continent** follows the country, or the nearby country, and is null over open water. The names come from the sea-names list (Africa, Antarctica, Asia, Europe, North America, South America, Australia). Australia itself is reported on the continent Australia. For any other country that the outlines put in Oceania, the continent's `id` is `oceania`, its `name` is `Oceania` and `nameJa` comes from the outlines. Eastern Russia and French Guiana are far from the continent their country is filed under, so when another continent's point is at least 2,500 km nearer, that one is used.
- **nearestCity** is null unless you pass city lists. `cities` has the same shape that `here-city` uses (capitals, cities of a million, cities of 100,000). `towns` is read only when passed, and only for the one or two countries those tiers name. `maxKm` defaults to 100 and is limited to 20,000. `nameJa` is the short Japanese name, then the Japanese name, then the English name when neither is known. `bearingDeg` is in degrees clockwise from north, from the point to the city.

The outlines are indexed on a 15° grid. Once that index is built, a call takes about 0.14 ms, so calling it once a second is fine.

A `lon` outside -180 to 180 is wrapped. A latitude that is not between -90 and 90 returns every field null.

## Along a track

`alongTrack(points)` takes `{ lon, lat, t }` points in order and returns the changes. The first sample is included, with `leaving` null. Each later row is the sample at which the country, nearby country or sea changed. `t` is that sample's own time, not a time estimated between samples. `entering.kind` is `country`, `near` or `sea`. You can say "approaching" while the kind is `near`, and "leaving" from `leaving`.
