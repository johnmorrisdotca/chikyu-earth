---
title: Markers, controls, the element and the data
section: how-to
order: 36
description: Markers, mouse, touch and keyboard controls, drawing to a string, the element's attributes and the data.
---

## Markers

Mark any `[lon, lat]` on either look with a label, colour or icon, in groups that you can show or hide. Chikyu includes no places. Your markers move with the globe, fade on the far side, make room for their labels, cluster when crowded and fire hover, click and keyboard events with your own data. Thousands are drawn in one canvas pass, with a pool of 24 buttons for the labels. See [docs/markers.md](../markers.md).

```ts no-run
import "@johnmorrisdotca/chikyu-earth/element";
import { attachMarkers } from "@johnmorrisdotca/chikyu-earth/markers";

const markers = attachMarkers(document.querySelector("chikyu-earth")!);
markers.add({ id: "tokyo", lon: 139.69, lat: 35.69, label: "Tokyo", group: "Cities" });
```

## Controls

The elements have the shared [kazoku-ui view controls](https://github.com/johnmorrisdotca/kazoku-ui) built in, so every live view can be zoomed, panned and turned without a control bar:

- drag to turn (and, once zoomed, to move)
- pinch on touch screens
- Ctrl with the mouse wheel to zoom (at Fit, the wheel alone scrolls the page)
- the arrow keys, `+`, `-` and `0` when the element is focused

`controls="none"` removes these, and `zoom-min` and `zoom-max` change the range. Chikyu has no zoom, rotate or drag controls of its own.

| Element | Zoom range | Why it stops there |
| --- | --- | --- |
| `<chikyu-earth>` | 0.1 to 20 times | Natural Earth 1:110m outlines, redrawn at each zoom. At 20 times the view is about 640 km across and a coast is a few straight segments. |
| `<chikyu-earth-realistic>` | 0.1 to 5 times; 40 when `tiles` are found (20 for tiles that stop at level 4) | the package's pictures are at most 4096 pixels across, and the finest tile level is up to 8 times that |
| `<chikyu-space>` | a millionth to 2.5 times; 0.5 to 40 when riding a body | zoom is the camera's distance (seeing the whole solar system needs a millionth), and close up the Earth's picture and textures stay sharp up to 2.5 |

See [Zoom, pan and turn](zoom-and-pan.md) for more. For buttons, a slider, Auto-turn and a view saved in the page URL, add the control bar for the element (give the element an `id` and a `tabindex`). The bar takes over the controls and your page applies its events:

```html
<chikyu-earth id="earth" size="420" tabindex="0"></chikyu-earth>
<kazoku-view-controls id="controls" for="earth" address grab-radius="fit" controls="advanced" tilt-max="90" speed="0.004178" autoplay></kazoku-view-controls>
```

```ts no-run
import "@johnmorrisdotca/chikyu-earth/element";
import "@johnmorrisdotca/kazoku-ui/view-controls/define";
import type { ViewChangeDetail } from "@johnmorrisdotca/kazoku-ui/view-controls/element";

const earth = document.querySelector("chikyu-earth")!;
document.getElementById("controls")!.addEventListener("kazoku-viewchange", (event) => {
  const { yaw, tilt, zoom, panX, panY, final } = (event as CustomEvent<ViewChangeDetail>).detail;
  earth.setView({ yaw, tilt, zoom, panX, panY }, final);
});
```

The mapping is `rotate([lambda0 + yaw, phi0 + tilt])`, `scale(baseScale * zoom)` and `translate([cx + panX, cy + panY])`, where `lambda0` and `phi0` are the home centre. Front returns to that view. Auto-turn's `0.004178` degrees a second is 360° per sidereal day. kazoku-ui leaves it off for readers who prefer reduced motion, and dragging or zooming does not stop or reset it.

## Draw the globe as a string

`globe()` returns SVG markup, so a server, build step or test can draw the same globe without a DOM:

```ts
import { globe } from "@johnmorrisdotca/chikyu-earth";

const svg = globe({ size: 320, rotation: [-139.7, -35.7], style: "line" });
```

The rotation is the pair that d3-geo's `rotate` takes: `[-longitude, -latitude]` centres that place. The helpers in `rotate.ts` do the time maths: `SIDEREAL_DAY_MS`, `spinAt(ms)`, `centreRotation(point)` and `rotationAt(centre, now, start)`.

## The element

| Attribute | What it does | Default |
| --- | --- | --- |
| `size` | Width and height of the square SVG, in pixels. | `320` |
| `center` | `"longitude,latitude"` to centre on. The element never asks the browser for the reader's location: a page that wants it asks when a button is pressed, then sets `center`. | `0,0` |
| `look` | `line` or `thick`. (`style` is the older name. Frameworks treat `style` as CSS, so use `look` with them.) | `line` |
| `graticule` | Draw a light graticule under the countries. | off |
| `controls` | `none` turns off the built-in drag, pinch, wheel and keys. | on |
| `zoom-min`, `zoom-max` | The zoom range, overriding the element's own (0.1 to 20). | 0.1, 20 |

`setView(view, final = true)` applies a shared controller's `{ yaw, tilt, zoom, panX, panY }`. Every call updates the state. A third argument, `live`, redraws the projection while the reader is moving the view (see [Getting started](getting-started.md)). Pass `final: false` for a cheap relative transform during a gesture and `final: true` for a full redraw of the projection. `projectionView(centre, size, view)` is the same mapping as a pure function: yaw is added to the home longitude, tilt is subtracted from its latitude, zoom multiplies the scale and pan offsets the translation. Front is therefore the home centre, and Fit is 1x with no pan.

## The data

Every country on the globe comes from [chizu](https://github.com/johnmorrisdotca/chizu)'s `world-geo` entry (`@johnmorrisdotca/chizu/world-geo`): **Natural Earth** 1:110m (public domain) in longitude and latitude, with chizu's English and Japanese names. Nothing is fetched at runtime. `COUNTRIES` is that GeoJSON (177 features, including Antarctica), and `countryList()` returns just the names and codes. `alpha2` is the two-letter code: `XK` for Kosovo, and `null` for Northern Cyprus and Somaliland, which have none:

```ts
import { countryList } from "@johnmorrisdotca/chikyu-earth";

countryList().find((c) => c.alpha2 === "JP"); // { name: "Japan", ja: "日本", alpha2: "JP" }
```

To get newer outlines, update `@johnmorrisdotca/chizu`. This repository has no data file.
