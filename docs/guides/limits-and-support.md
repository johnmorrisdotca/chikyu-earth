---
title: Limits, accessibility and support
section: explanation
order: 38
description: What the package does not do, accessibility, supported browsers, languages and the architecture.
---

## Limits

Chikyu Earth is made for learning, teaching, drawing and finding a satellite in the sky with your own eyes. It is not made for pointing an antenna or a telescope, for navigation, or for any work that needs a satellite's place to better than a few kilometres. It says where each number stops:

- **Outlines.** Natural Earth 1:110m: good for a globe, not for a street map. `COUNTRIES` has 177 features, Antarctica included. Three places have no two-letter code (`alpha2` is `null`), and Kosovo is `XK`.
- **The pictures of the Earth.** The land, the oceans and the clouds of the realistic look are fixed NASA pictures (Blue Marble of September 2004 and its clouds, the city lights of 2016), not today's weather or today's coast. What follows the date is the light: the Sun's place comes from NOAA's low-precision formulas, tested against the almanac to 0.05 degree, so the direction of the light is right to about 0.05 degree, and the dusk is drawn as a soft band; it is not a table of sunrise or twilight times.
- **Satellite places.** They are SGP4's, from orbital elements you supply, which are only a snapshot: the error grows by a few kilometres a day, the ISS is moved by a reboost every month or two, and elements more than 14 days from the date shown are drawn dimmer and past 30 days left out. Good for a picture.
- **Passes.** Times, directions and heights matched Skyfield on 249 passes, every time within a second and every direction within 0.06 degree away from straight overhead (the [passes guide](passes.md#how-well-it-matches) has the numbers), but a pass is only as good as the elements are new, and the brightness is a model good to a magnitude or two, not a measurement.
- **The Sun, the Moon and the planets** come from astronomy-engine in the space view. On the compressed scale the distances are squeezed and the bodies drawn larger than life, and between two lookups the Moon is placed by interpolation within 0.1 degree. The [accuracy guide](accuracy.md) gives the measured agreement with published references for the realistic Earth's Sun and the package's SGP4 calculations.
- **WebGL.** The Earth from space and the space view need it; without it the line globe is drawn.
- **Data terms.** [NOTICE.md](../../NOTICE.md) gives the terms of every source. CelesTrak states no licence or credit rule for its element sets: the demo uses them as a snapshot, within its usage policy and with credit, and never fetches them for a visitor; NOTICE.md says so.

```ts
import { countryList } from "@johnmorrisdotca/chikyu-earth";

console.log(countryList().filter((country) => country.alpha2 === null).map((country) => country.name));
```

## Accessibility

- A reader who prefers reduced motion gets a still globe, and the riding-along camera draws at most one frame a second.
- The view takes the keyboard through the shared controls, and the markers' labels are real buttons.
- With `<chikyu-space>` or `<chikyu-earth-realistic>` focused, `P` and `Shift`+`P` move between the places in the picture, a ring shows which one, a screen reader hears its name (in English or Japanese), and `Enter` sends `chikyu-place-click`: [guide](places.md).
- Names are available in English and Japanese.

```html
<div id="globe" tabindex="0" role="group" aria-label="The Earth"><chikyu-earth size="420"></chikyu-earth></div>
```

## Browser and runtime support

- The package needs Node 24 or later. The pure side runs in Node and in any current browser; the elements need a current browser.
- The Earth from space and the space view need WebGL and `three` `>=0.160.0` (an optional peer); the space view also needs `astronomy-engine`, and satellites `satellite.js`:

```sh
npm install three astronomy-engine satellite.js
```

- The tests run the demo in Chromium and WebKit at a phone's width and a desk's, with WebGL drawn in software.

## Languages

The countries have English and Japanese names (`countryList()` gives `name` and `ja`), the demo is in both, and every guide in [docs/guides](.) has a Japanese twin in [docs/guides/ja](ja/getting-started.md), one language to a page.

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
