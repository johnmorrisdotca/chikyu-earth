---
title: "The grid and country names on the Earth"
section: how-to
order: 21
description: "Draw meridians and parallels on the realistic Earth and the space view, with the equator, tropics, polar circles and prime meridian highlighted, and name the countries in view in the page's language without overlapping other names."
---

`<chikyu-earth-realistic>` and `<chikyu-space>` can draw a grid of meridians and parallels on the Earth, and name the countries in view. Both are off by default, and both turn with the Earth.

```html
<chikyu-earth-realistic grid country-names borders="countries" style="width: 420px"></chikyu-earth-realistic>
```

| Attribute | Meaning |
|---|---|
| `grid` | Draw meridians and parallels. Without it (or with `grid="off"`), none. |
| `country-names` | Name the countries in view, at most 40. |
| `country-names="12"` | The same, at most 12 (1 to 120). Without the attribute (or with `country-names="off"`), none. |

The `grid` property reads and writes the same setting as `true` or `false`, and `countryNamesStyle` sets the look of the names.

## The grid

- **Every 15 or 30 degrees.** While the Earth is small on screen (a radius under 220 CSS pixels, `GRID_FINE_RADIUS`) there is a line every 30 degrees, and once it is larger, every 15. Parallels run from 75 degrees south to 75 north, and meridians reach the poles.
- **Special lines.** The equator is the brightest. The tropics (23.4393 degrees north and south, the Earth's tilt, `EARTH_TILT`) and the polar circles (66.5607 degrees) are bright. The prime meridian (0 degrees, through Greenwich) is in a warm colour.
- **On the ground, under the clouds.** The lines are just above the ground and below the clouds, so bright clouds cover them. They are light on the day side and dim on the night side, and hidden on the far side.

## The country names

- **Placed where the country is in view.** Each name is put in the middle of the visible part of the country (on land, never at sea), so a country cut off by the edge of the view or the horizon is named where you can see it. A country with several parts, such as islands, is named on the largest visible part.
- **Sized by what you see.** The larger a country appears, the larger its name (10 to 16 pixels unless you set `smallest` and `largest`), and larger countries are named first. A country too small on screen for its name is left out, so there are few names while the Earth is small and more as it grows.
- **In the page's language.** On a Japanese page (from the element's nearest `lang`), countries have their Japanese names, and on an English page their English names in capitals. The family's language picker changes them at once.
- **No overlaps.** A name never overlaps another country name, city names (`city-names`), place names (`places`), your markers on the realistic Earth (`attachMarkers`, their labels and dots) or, in the space view, the names of the Sun, Moon and planets. Names stay inside the Earth's disc, so they never meet star names (`star-names`), which are kept off the Earth. A name with no room is left out.
- **Not on the far side.** A country on the far side, or so near the edge that it is seen almost side on, is not named.

```js no-run
const earth = document.querySelector("chikyu-earth-realistic");
earth.countryNamesStyle = { font: "Georgia, serif", colour: "#fff3d6", smallest: 11, largest: 18 };
earth.setAttribute("country-names", "30");
```

The CSS custom properties `--chikyu-country-font`, `--chikyu-country-weight`, `--chikyu-country-colour`, `--chikyu-country-halo` and `--chikyu-country-halo-width` set the same look from a style sheet. Names are measured in the font they are drawn in, so a fallback font with wider letters or taller lines does not make them overlap.

## Where the names come from

The outlines and names are [chizu](https://github.com/johnmorrisdotca/chizu)'s `world-geo` entry (`@johnmorrisdotca/chizu/world-geo`): Natural Earth countries at 1:110m (public domain), with chizu's English and Japanese names (from kuni, Unicode CLDR and Wikidata). The line globe and `borders` use the same outlines. They are loaded by a dynamic import the first time `country-names` is set, so a page that never asks loads nothing. This package decides where the names go from the outlines, using about 48 points spread over each country's land, computed once when the outlines arrive.

If the outlines cannot be loaded, `chikyu-country-names-unavailable` fires with the reason, no name is shown and the Earth carries on as before. A three.js build without `LineSegments` cannot draw the grid, and `chikyu-grid-unavailable` fires.

## Cost

Measured on 2026-11-12 with esbuild (minified, gzip level 9) and in Chromium:

| | Size |
|---|---|
| The grid's and the names' code in each element | 11.7 kB minified, 3.7 to 3.9 kB gzipped |
| chizu's `world-geo`, loaded when `country-names` is first set | 166 kB minified, 44.3 kB gzipped (shared with `borders` and the line globe) |
| The grid's lines on the GPU | 3,240 segments (1,800 while the Earth is small): one buffer of 95 kB (positions and colours) |
| The names' points | 4,647 points: 73 kB |

The grid is one batch of lines (one draw call) at either spacing: the extra lines for 15 degrees are at the end of the same buffer and are drawn or not according to its draw range. The lines are built the first time `grid` is set, and never again. The names are a few labels over the picture, laid out again only when the picture is drawn, which takes about a millisecond. Nothing is drawn at rest. `stats.grid` has `shown`, `fine` (every 15 degrees), `segments`, `builds` and `failed`, and `stats.countryNames` has `on`, `max`, `countries`, `names`, `renders` and `failed`.

The pure functions `gridLines`, `readGrid`, `countrySpots`, `layoutCountryNames`, `countryNameText` and `readCountryNames` in `@johnmorrisdotca/chikyu-earth/realistic` build the grid and lay out names for any view, without a browser.
