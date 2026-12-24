---
title: "Borders on the Earth"
section: how-to
order: 20
description: "Draw country borders from chizu's outlines on the realistic Earth and the space view (finer when the Earth is large), plus chizu's provinces and states and their names once the Earth is large enough to tell them apart. Thin lines that turn with the Earth, visible by day and night, and loaded only when asked for."
---

`<chikyu-earth-realistic>` and `<chikyu-space>` can draw borders on the land as thin lines that turn with the Earth, above the clouds and below the atmosphere, visible on the day and night sides. Only borders between two shapes are drawn, not coastlines, which the picture already shows.

```html
<chikyu-earth-realistic borders="countries" style="width: 420px"></chikyu-earth-realistic>
```

| Attribute | Meaning |
|---|---|
| `borders="countries"` | Borders between countries, at any size. |
| `borders="regions"` | Borders between a country's regions (provinces, states, prefectures), once the Earth is large enough on screen. |
| `borders` | Both. Without the attribute, none. |
| `region-names` | The names of the regions, while the regions are drawn (see [Names](#names) below). |

The `borders` property reads and writes the same settings as `{ countries, regions }`.

- **Countries come from chizu.** They are from [chizu](https://github.com/johnmorrisdotca/chizu)'s `world-geo` entry (`@johnmorrisdotca/chizu/world-geo`): Natural Earth countries at 1:110m (public domain), the same outlines the line globe draws. They are loaded by a dynamic import the first time either set is switched on, so a page that never asks loads nothing, and a page that also shows the line globe already has them.
- **Finer when the Earth is large.** The 1:110m lines can be several kilometres off, which shows when the Earth is large. From a radius of 600 CSS pixels on screen (`BORDER_DETAIL_RADIUS`, about 10 km per pixel) country borders come from chizu's `world-geo-detail` (Natural Earth 1:50m) instead, loaded the first time the Earth gets that large. The coarse lines are then hidden, so no border is drawn twice, and they return when the Earth is smaller.
- **Regions come from chizu too.** The regions of 32 countries (Natural Earth admin-1 at 1:10m) come from chizu's `divisions-geo` entry, one file per country, so your page needs no loader, and the demo's Borders button shows them. A country without chizu regions gets only its borders with its neighbours.
  - To supply better regions, or those of another country, set `borderData.regions`, which replaces chizu's: a function that takes a country code and returns a GeoJSON `FeatureCollection` of its regions in longitude and latitude, or `null` if it has none.
  - `borderData.countries` and `borderData.detail` do the same for the two sets of countries.
  - Set `borderData` before switching `borders` on.

```js no-run
const earth = document.querySelector("chikyu-earth-realistic");
earth.borderData = {
  regions: async (code) => (code === "JP" ? (await fetch("/regions/jp.json")).json() : null),
};
earth.borders = { countries: true, regions: true };
```

- **Regions appear when you can tell them apart.** They are drawn once the Earth's radius on screen is 900 CSS pixels or more (`BORDER_REGIONS_RADIUS`, about 7 km per pixel). Only the countries in view are loaded (in the space view, those within its horizon), each once. Zooming out hides them again. Country borders show at any size.
- **Disputed borders.** Natural Earth draws borders as they are held on the ground (de facto), not as any country claims them, and says so. These lines are the same, and they take no position on any claim.
- **Not installed.** When the shapes cannot be loaded (chizu is missing, or your `borderData.countries` fails), `chikyu-borders-unavailable` fires with the reason, no line is drawn and the Earth carries on as before. A three.js build without `LineSegments` is reported the same way.

## Names

Country names come from `country-names` (see [the grid and country names](grid-and-country-names.md)). Region names come from `region-names`, the equivalent layer for regions:

```html
<chikyu-earth-realistic borders region-names country-names style="width: 420px"></chikyu-earth-realistic>
```

- **Only while regions are drawn.** `region-names` names the regions of the countries that have loaded, so it shows nothing until `borders` includes regions and the Earth is large enough for them (900 CSS pixels, as above). Its names are hidden along with the lines when you zoom out or turn regions off. It loads nothing itself: it names what the borders loaded. A bare attribute allows up to 40 names, and a number (1 to 120) that many.
- **Page language.** Each region is named in the page's language: in Japanese on a Japanese page where chizu has the name, otherwise in English as spelled by Natural Earth (not in capitals, unlike country names).
- **No overlaps.** A name is placed at the middle of the visible part of its region, sized to that part, and only where it fits, largest regions first. Region names are laid out after place, city, sea and country names, and avoid all of them and your page's `keepOut` boxes, so a name moves to another point in its region or is left out rather than overlap another.
- **Style.** Set `--chikyu-region-font`, `--chikyu-region-weight`, `--chikyu-region-colour`, `--chikyu-region-halo` and `--chikyu-region-halo-width`. Where a page sets none of these, the country styles (`--chikyu-country-*`) apply, so the two look alike until you say otherwise. The text is smaller, 9 to 13 pixels.
- **State.** `stats.regionNames` has `on`, `max`, `countries` (the regions passed in), `names` (shown at the last draw) and `renders` (how many times they were laid out).

The pure functions need no browser: `regionShapes` turns a country's regions into the shapes that names are made from, and `countrySpots` and `layoutCountryNames` (with `capitals: false`) lay them out.

## Cost

Measured on 2026-11-26 with chizu 1.17.1 (minified and gzipped, level 9) and in Chromium over Germany:

| | Size |
|---|---|
| The borders' code in each element | 4.4 kB minified, 2.1 kB gzipped |
| The region names' code, on top of the country names' that it shares | 1.3 kB minified, 0.8 kB gzipped |
| chizu's `world-geo`, loaded when a set is first switched on | 166 kB minified, 44.3 kB gzipped |
| chizu's `world-geo-detail`, loaded once the Earth is 600 pixels in radius | 1.38 MB minified, 410 kB gzipped |
| chizu's regions of one country, loaded when the view first shows it | 4 to 176 kB gzipped: Germany 14 kB, Japan 21 kB, Russia 176 kB |
| The countries' lines on the GPU | 3,012 segments (72 kB); from the finer world 16,823 segments (404 kB, instead of the coarse ones) |
| The regions' lines on the GPU | 31,472 segments (755 kB) with the 14 countries round Germany loaded |

Each set is one batch of lines: one draw call for countries (coarse or fine) and one for regions, however many countries there are. The lines are built once, when the shapes arrive. Nothing is drawn at rest, and the arrival of a set requests one draw. The names are a few text boxes (40 at most by default) moved with a transform, laid out again when a draw has moved the view or regions arrive, never at rest.

`stats.borders` has `countries`, `detail` and `regions` (segments), `shown`, `loaded` (the countries whose regions have arrived), `builds` and `failed`. The freeze test (`e2e/freeze.demo.ts`) checks that the regions and their names cause no draw and no layout at rest, use one context and leave nothing behind when you zoom out again.

The pure functions `sharedEdges`, `shapeBoxes`, `codesNear` and `readBorders` in `@johnmorrisdotca/chikyu-earth/realistic` find the borders of any set of shapes, and which of them a view can reach, without a browser.
