---
title: Examples, the code builder and the API
section: explanation
order: 37
description: Copy-paste examples, the code builder and what the package exports.
---

## Examples

Every `ts` block in this guide that is not marked `no-run` is type-checked and run against the package as npm packs it (`pnpm test:readme`).

```ts
import { COUNTRIES, countryList } from "@johnmorrisdotca/chikyu-earth";

COUNTRIES.features.length; // 177
countryList().find((country) => country.alpha2 === "CA")?.ja; // "カナダ"
```

A globe with a graticule, centred on Tokyo, as a string:

```ts
import { globe } from "@johnmorrisdotca/chikyu-earth";

const svg = globe({ size: 240, style: "thick", centre: { lon: 139.7, lat: 35.7 }, graticule: true });
if (!svg.startsWith("<svg")) throw new Error("not an SVG");
```

The Earth's rotation at a given time:

```ts
import { centreRotation, rotationAt, SIDEREAL_DAY_MS, spinAt } from "@johnmorrisdotca/chikyu-earth";

const tokyo = { lon: 139.7, lat: 35.7 };
console.log(centreRotation(tokyo), rotationAt(tokyo, SIDEREAL_DAY_MS / 2, 0), spinAt(SIDEREAL_DAY_MS / 4));
```

How a shared controller's camera maps to the projection:

```ts
import { HOME_VIEW, projectionView } from "@johnmorrisdotca/chikyu-earth";

const view = projectionView({ lon: 0, lat: 0 }, 400, { ...HOME_VIEW, zoom: 2 });
console.log(view.scale, view.translate);
```

A look that does not exist falls back to the default instead of throwing an error:

```ts
import { cleanStyle, STYLE_NAMES } from "@johnmorrisdotca/chikyu-earth";

console.log(STYLE_NAMES, cleanStyle("neon"));
```

A globe with a graticule and a realistic Earth, side by side in HTML:

```html
<chikyu-earth center="-79.38,43.65" look="line" graticule size="240"></chikyu-earth>
<chikyu-earth-realistic center="-79.38,43.65" time="2026-06-21T12:00Z" style="display: block; width: 240px"></chikyu-earth-realistic>
```

A page that cannot run scripts can use an iframe of the embed page:

```html
<iframe src="https://johnmorrisdotca.github.io/chikyu-earth/embed.html?look=thick&center=10,30&graticule=1" title="The Earth" width="320" height="320" style="border:0"></iframe>
```

## The code builder

[The code builder](https://johnmorrisdotca.github.io/chikyu-earth/builder.html) is a single screen, and the demo's "Put it in your page" is the same panel (the family's `<kazoku-embed-panel>`). Choose the centre, look, graticule and size, pick how your page is built (HTML from a CDN, a module, React, Vue, Angular, Svelte or an iframe) and copy the code. The picture beside the code is drawn from the same choices, with links to open the embed page and read the docs, and the credit line under it. It writes the same code as the guides.

<p align="center"><img alt="The code builder: the ten places, the three looks, the graticule, four sizes, seven tabs for each way a page is made, a picture of the globe and the code to copy" src="../images/builder-desk.png" width="640"></p>

## API

The reference is a website generated from the source's doc comments. Every export has a summary, its parameters, its return value and an example that runs when the site is built. [Open the reference](https://johnmorrisdotca.github.io/chikyu-earth/docs/).

| Entry point | What it provides |
| --- | --- |
| `@johnmorrisdotca/chikyu-earth` | The pure functions and data: `globe`, `COUNTRIES`, `countryList`, the looks, and the rotation and view maths. No browser needed. |
| `.../element` | `<chikyu-earth>`. |
| `.../realistic`, `.../realistic/element` | The Earth from space. The element needs `three`. |
| `.../markers` | `attachMarkers` and the pure projection, clustering and labels. |
| `.../space`, `.../space/element` | The Sun, the Moon and the planets; `astronomy-engine` and `three`. |
| `.../space/no-cultures`, `.../realistic/no-cultures` | The same two elements with only the IAU sky culture: nothing under `hoshi-stars/cultures` is in the build ([guide](sky-names.md)). |
| `.../satellites` | SGP4 for a group of satellites; `satellite.js`. |
| `.../meteors` | The year's meteor showers, and when and where their meteors appear. No DOM, no dependencies. |
| `.../door` | The data door: your own maps and orbit data as sources with their licence and credit, `creditLine` and the package's own sources. No DOM, no dependencies. |
| `.../passes`, `.../passes/element` | Satellite passes over a place, the sky dome and `<chikyu-passes>`. Needs `satellite.js`. |
| `.../flat`, `.../flat/define` | Facts and orbital planes of a group of satellites (no dependencies), and `<chikyu-flat>`, satellites on a flat world map. The element needs `satellite.js`. |
| `.../track`, `.../track/define` | One satellite's ground track and the night side, as numbers, and `<chikyu-track>`, a small flat map drawn by chizu. The element needs `satellite.js`. [Guide](ground-track.md). |
| `.../catalogue` | Pure functions for the Earth-orbit catalogue: orbit class from orbital elements, object kind, colours, legend, fleets and the packed file of up to 200,000 objects. No data, DOM or dependencies. |
| `.../sheets` | Printable SVGs for the globe, world map, countries, day and night, and seasons. |
| `.../place` | The country, continent, sea or nearest city at a point. |
| `.../photos` | NASA GIBS image addresses, days to try and credit lines. |
