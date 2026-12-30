---
title: The realistic Earth and markers
section: how-to
order: 7
description: Show the Earth from space and mark any place on either globe, with the limits that keep both light.
---

Both are optional, with their own entry points, and cost nothing unless you import them.

## The Earth from space

`<chikyu-earth-realistic>` draws the day and night sides lit by the real Sun at a time you choose, with city lights, sun glint on the sea, clouds and the atmosphere at the rim. It uses [three.js](https://threejs.org) through kazoku-ui's shared renderer, which keeps one WebGL context for the whole page, so install the optional peer `three` (kazoku-ui is installed with the package):

```sh
npm install three @johnmorrisdotca/kazoku-ui
```

```ts no-run
import type { ChikyuEarthRealistic } from "@johnmorrisdotca/chikyu-earth/realistic/element";

const earth = document.createElement("chikyu-earth-realistic") as ChikyuEarthRealistic;
earth.setAttribute("center", "139.7,35.7");
earth.setAttribute("time", "2026-06-21T03:00Z");
earth.setAttribute("texture-base", "/textures/");
document.body.append(earth);
```

`texture-base` is the folder that holds the package's pictures. Copy `node_modules/@johnmorrisdotca/chikyu-earth/dist/textures/` to your site. The Earth pictures are 1.6 MB in all, and each is loaded at the size the zoom needs and freed when no longer needed. For a CDN, see [in a plain HTML page](html-and-cdn.md#the-realistic-earth).

To zoom in more than about 5 times without blur, add `tiles` (a folder of map tiles, see [Sharp Earth maps, cut into tiles](earth-tiles.md)). The element then loads only the tiles in view, and you can allow a zoom of 40.

To ship less JavaScript, pass the element only the parts of three.js that it uses:

```ts no-check
import { setThreeLoader } from "@johnmorrisdotca/chikyu-earth/realistic/element";

setThreeLoader(() => import("./three-subset"));
```

where `three-subset.ts` re-exports `BackSide`, `BufferAttribute`, `BufferGeometry`, `ClampToEdgeWrapping`, `Group`, `LinearFilter`, `LinearMipmapLinearFilter`, `Mesh`, `OrthographicCamera`, `RepeatWrapping`, `Scene`, `ShaderMaterial`, `Texture`, `Vector3` and `WebGLRenderer` from `"three"`. For details and the budget, see [docs/realistic.md](../realistic.md).

For a globe used as a background, draw no more finely than the screen needs: `max-ratio="1"` (or `0.5`, which draws at half size and scales it up) limits the canvas for the whole page. It is read when the element connects.

The elements write their styles as constructable stylesheets, so a page with `style-src 'self'` needs no hash for them. If your page already draws other things with kazoku-ui's shared renderer, pass it in before the first element connects, and the page keeps one WebGL context:

```ts no-run
import { createSharedRenderer } from "@johnmorrisdotca/kazoku-ui/renderer";
import { setSharedRenderer } from "@johnmorrisdotca/chikyu-earth/realistic/element";

setSharedRenderer(createSharedRenderer({ load: () => import("three") }));
```

## Markers

Mark any `[lon, lat]` on either look with a label, colour or icon, in groups that you can show or hide. Chikyu includes no places. Your markers move with the globe, fade on the far side, make room for their labels, cluster when crowded and fire hover, click and keyboard events with your own data.

```ts no-run
import "@johnmorrisdotca/chikyu-earth/element";
import { attachMarkers, type MarkerEventDetail } from "@johnmorrisdotca/chikyu-earth/markers";

const earth = document.querySelector("chikyu-earth")!;
const markers = attachMarkers(earth);
markers.add({ id: "tokyo", lon: 139.69, lat: 35.69, label: "Tokyo", group: "Cities" });
earth.addEventListener("chikyu-marker-click", (event) => {
  const { marker } = (event as CustomEvent<MarkerEventDetail>).detail;
  console.log("chose", marker?.label);
});
```

Thousands of markers are drawn in one canvas pass, with a pool of at most 24 buttons for the labels. On the realistic Earth, marker labels keep clear of the element's own place names and markers, and city, star and constellation names keep clear of marker labels. See [attachMarkers](api:attachMarkers) in the reference and [docs/markers.md](../markers.md).

## Areas, lines and time zones

Colour parts of the Earth, or draw lines on it, under the markers. This works on both globes, and the shapes turn with the globe.

```ts no-run
import { attachAreas, type AreaClickDetail } from "@johnmorrisdotca/chikyu-earth/areas";
import { loadZoneAreas, offsetColor, utcOffset } from "@johnmorrisdotca/chikyu-earth/time-zones";

const earth = document.querySelector("chikyu-earth")!;
const areas = attachAreas(earth);
const zones = await loadZoneAreas();
areas.set(zones.map((zone) => ({ id: zone.id, shape: zone.shape, fill: offsetColor(utcOffset(zone.zone, new Date())), data: zone })));
earth.addEventListener("chikyu-area-click", (event) => {
  const { lon, lat, area } = (event as CustomEvent<AreaClickDetail>).detail;
  console.log(area?.id ?? "the sea", lon, lat);
});
```

- **Any GeoJSON shape works:** a polygon with a `fill`, or a line with a `line` colour and a `width`. The demo's plate edges are `PLATE_EDGES` of `@johnmorrisdotca/chizu/plates`, drawn this way.
- **A globe can have two layers:** the newer is on top, and a press gives an event from each, with its layer in `detail.areas`.
- **Time zones need `@johnmorrisdotca/kuni`,** which knows the zone each country, state and province keeps. The browser works out the time, daylight time included.
- **The borders are simplified,** so a town near the edge of a zone may be coloured as its neighbour. Indonesia, the Democratic Republic of the Congo and Mongolia are cut along a straight line near the real one.
- **China is one zone,** the one it keeps by law. At sea, `seaZone(lon)` gives the zone a ship keeps.

## 3D objects that stand on the Earth

Put any three.js object on the ground of the realistic Earth, far larger than life: a tower, a house, a flag. It turns with the globe, and the Earth hides it on the far side.

```ts no-run
import { BoxGeometry, Mesh, MeshStandardMaterial } from "three";
import { attachStanding, type StandingClickDetail, type StandingElement } from "@johnmorrisdotca/chikyu-earth/standing";

const earth = document.querySelector("chikyu-earth-realistic") as StandingElement;
const standing = attachStanding(earth, { apartPixels: 15 });
standing.add({
  id: "tower",
  lon: 2.2945,
  lat: 48.8583,
  height: 0.15, // in Earth radii: about 950 km
  tall: 4, // the object's own height, in its own units
  object: () => new Mesh(new BoxGeometry(1, 4, 1).translate(0, 2, 0), new MeshStandardMaterial({ color: "#c96" })),
});
earth.addEventListener("chikyu-standing-click", (event) => {
  const { id } = (event as CustomEvent<StandingClickDetail>).detail;
  standing.set({ first: id }); // the chosen one is drawn even where it is crowded
});
```

- **They lean.** Straight up from the middle of a globe, only a roof would show, so there they tip towards the top of the screen. `lean: 0` turns that off.
- **They make room.** Of two that are too near each other, the first one added is drawn. Closer in, they stop growing and move apart.
- **They are always lit from your side,** so you can see them on the night side too.
- **A trimmed three.js needs lamps.** If you pass your own parts with `setThreeLoader`, include `AmbientLight` and `DirectionalLight`.
- **The keyboard cannot reach them.** Add [markers](#markers) or a list with the same places.
