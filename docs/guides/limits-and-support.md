---
title: Limits, accessibility and support
section: explanation
order: 38
description: What the package does not do, accessibility, supported browsers, languages and architecture.
---

## Limits

Chikyu Earth is made for learning, teaching, drawing and finding a satellite in the sky with your own eyes. It is not made for pointing an antenna or a telescope, for navigation or for any work that needs a satellite's position to better than a few kilometres. These are the limits:

- **Outlines.** The outlines are Natural Earth 1:110m, which is good for a globe but not for a street map. `COUNTRIES` has 177 features, including Antarctica. Two places have no two-letter code (`alpha2` is `null`), and Kosovo is `XK`.
- **Pictures of the Earth.** The land, oceans and clouds in the realistic look are fixed NASA pictures (Blue Marble of September 2004 and its clouds, and the city lights of 2016), not today's weather or coastline. What follows the date is the light. The Sun's position comes from NOAA's low-precision formulas, tested against the almanac to 0.05 degree, so the direction of the light is accurate to about 0.05 degree. Dusk is drawn as a soft band and is not a table of sunrise or twilight times.
- **Satellite positions.** These come from SGP4 and the orbital elements you supply, which are only a snapshot. The error grows by a few kilometres a day, and a reboost moves the ISS every month or two. Elements more than 14 days from the date shown are drawn dimmer, and past 30 days they are left out. This is good enough for a picture.
- **Passes.** Times, directions and elevations matched Skyfield on 249 passes, every time within a second and every direction within 0.06 degree away from the zenith (the [passes guide](passes.md#accuracy) has the figures). A pass is only as accurate as the elements are new, and the brightness is a model that is accurate to a magnitude or two, not a measurement.
- **The Sun, Moon and planets.** In the space view they come from astronomy-engine. The compressed scale squeezes the distances and draws the bodies larger than life, and between two calculations the Moon's position is interpolated to within 0.1 degree. The [accuracy guide](accuracy.md) gives the measured agreement with published references for the realistic Earth's Sun and the package's SGP4 calculations.
- **WebGL.** The Earth from space and the space view need it. Without it, the line globe is drawn.
- **Data terms.** [NOTICE.md](../../NOTICE.md) gives the terms of every source. CelesTrak states no licence or credit rule for its element sets. The demo uses them as a snapshot, within CelesTrak's usage policy and with credit, and never fetches them for a visitor. NOTICE.md says so.

```ts
import { countryList } from "@johnmorrisdotca/chikyu-earth";

console.log(countryList().filter((country) => country.alpha2 === null).map((country) => country.name));
```

## Accessibility

- A reader who prefers reduced motion gets a still globe, and the camera that rides along draws at most one frame a second.
- The view can be controlled from the keyboard through the shared controls, and the marker labels are real buttons.
- With `<chikyu-space>` or `<chikyu-earth-realistic>` focused, `P` and `Shift`+`P` move between the places in the picture, a ring shows which one is selected, a screen reader announces its name (in English or Japanese), and `Enter` sends `chikyu-place-click`. See the [guide](places.md).
- Names are available in English and Japanese.

To make the line globe a labelled, focusable group, wrap it:

```html
<div id="globe" tabindex="0" role="group" aria-label="The Earth"><chikyu-earth size="420"></chikyu-earth></div>
```

## Browser and runtime support

- The package needs Node 24 or later. The pure functions run in Node and in any current browser, and the elements need a current browser.
- The Earth from space and the space view need WebGL and `three` `>=0.160.0` (an optional peer). The space view also needs `astronomy-engine`, and satellites need `satellite.js`:

```sh
npm install three astronomy-engine satellite.js
```

- The tests run the demo in Chromium and WebKit at phone and desktop widths, with WebGL drawn in software.

## Languages

The countries have English and Japanese names (`countryList()` returns `name` and `ja`), the demo is in both languages, and every guide in [docs/guides](.) has a Japanese version in [docs/guides/ja](ja/getting-started.md), with one language to a page.

```ts
import { countryList } from "@johnmorrisdotca/chikyu-earth";

console.log(countryList().find((country) => country.alpha2 === "JP"));
```

## Architecture

The core is a pure function that returns an SVG string. Separate entry points add the browser elements, other views and calculations. [Architecture](architecture.md) explains how they fit together.

```ts
import { DEGREES_PER_MS } from "@johnmorrisdotca/chikyu-earth";

console.log((DEGREES_PER_MS * 1000).toFixed(6), "degrees a second");
```
