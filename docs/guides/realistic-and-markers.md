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
