---
title: Pictures of the ground under a point
section: how-to
order: 23
description: Build the address of a real NASA satellite picture of the ground under a point or a satellite, with other days to try when a picture is missing and the credit line to show.
---

`@johnmorrisdotca/chikyu-earth/photos` turns a latitude, longitude, size and day into the address of a real satellite picture (from NASA GIBS, the imagery behind Worldview), and returns the credit line that NASA asks for. It only builds strings: nothing is fetched or drawn, and a page that never imports it does not load it. The reader's browser fetches the picture straight from NASA. No key or account is needed, and the service answers any page.

## The address

```js
import { photoCredit, photoFallbacks, photoPieces, photoUrl } from "@johnmorrisdotca/chikyu-earth/photos";

const tokyo = { lat: 35.68, lon: 139.77, sizeKm: 200, date: "2026-11-10", widthPx: 512 };
const url = new URL(photoUrl(tokyo));
const fiji = photoPieces({ lat: -17.7, lon: 179.9, sizeKm: 200, date: "2026-11-10", widthPx: 512 });
const days = photoFallbacks(tokyo, 3).map((shot) => shot.date);
console.log(url.searchParams.get("LAYERS"), url.searchParams.get("TIME"));
console.log(fiji.length, fiji.map((piece) => piece.widthPx).join("+"));
console.log(days.join(" "));
console.log(photoCredit("en"));
```

`photoUrl({ lat, lon, sizeKm, date, widthPx })` returns a WMS GetMap request on the plain latitude and longitude grid (EPSG:4326, JPEG). The picture is a square box on the ground, `sizeKm` on a side (limited to between 1 and 4,000 km) and `widthPx` pixels wide and high (512 by default, at most 2,048). The date is `yyyy-mm-dd`, a `Date` or milliseconds, and means the UTC day. A number that is not finite, or an invalid date, throws a `RangeError`.

The shape of the address is:

```text
https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?SERVICE=WMS&REQUEST=GetMap&VERSION=1.1.1&LAYERS=<layer>&STYLES=&FORMAT=image%2Fjpeg&SRS=EPSG%3A4326&BBOX=<west>,<south>,<east>,<north>&WIDTH=<px>&HEIGHT=<px>&TIME=<day>
```

## Which layer, and which days

All the layers are daily true colour (what a camera would see), at about 250 m a pixel, with clouds included. `photoLayer(day)` names the layer used, which is the first of these that has the day:

- NOAA-20 VIIRS (every day from 2018-01-05 to the latest)
- Suomi NPP VIIRS (2015-11-24 to 2026-11-02, when it ends)
- MODIS Terra (2000-02-24 to the latest)

There is no picture before 2000-02-24, and `photoUrl` returns `null`. These date ranges are those listed in NASA's capabilities document on 2026-11-17. A day after the last listed day of a layer that is still running is requested anyway.

At 250 m a pixel you can see coasts, cities, rivers, islands, snow and cloud, but not buildings.

## The box

A degree of longitude is shorter away from the equator, so `photoBox` makes the box as many degrees wide as needed to be `sizeKm` wide on the ground. The picture is square, and the farther from the equator, the more degrees of longitude it spans.

- **The date line.** A box that crosses longitude 180 cannot be a single request. `photoPieces` returns it as two, left to right (`offsetPx` and `widthPx` say where each goes), so you can place them side by side and the point stays in the middle. `photoUrl` makes only one request and moves the box inside the world, so the point is then off centre.
- **The poles.** A box that would extend past a pole is moved back onto the Earth, so the pole is at its edge. Near a pole a degree of longitude is very short, so the box is about 115 degrees wide.

## When a day is missing

NASA produces a day's picture some hours after the day ends, and a day with no satellite pass over the box returns a black picture, not an error. `photoFallbacks(options, days)` lists the days to try, newest first (by default, the requested day and the two before it), each with its layer, address and pieces. Try the first, and if the picture is black or does not arrive, try the next. The demo draws the picture into a small canvas to check it, which works because the service allows it, and `samplesAreBlank` in `/door` detects a black picture.

```js no-run
import { photoUrl } from "@johnmorrisdotca/chikyu-earth/photos";

const image = new Image();
image.crossOrigin = "anonymous";
image.src = photoUrl({ lat: 35.68, lon: 139.77, sizeKm: 200, date: "2026-11-10" });
document.body.append(image);
```

## The credit

`photoCredit("en")` returns the short line to show beside a picture: it names NASA as the source and says that NASA does not endorse the page. `photoCredit("en", true)` returns the acknowledgement sentence NASA asks every client of GIBS to show, word for word. The Japanese version is this package's translation, because NASA publishes none. Show one of them wherever a picture is shown. NASA says its imagery is generally not subject to copyright in the United States. The terms, and the date they were read, are in `NOTICE.md`.

## In the demo

The flat map page has a panel called "The ground under it". Choose a satellite on the map, pick the width of the box (100, 300 or 1,000 km) and press the button to see a picture of the place under the satellite at that moment, with the credit line below it.
