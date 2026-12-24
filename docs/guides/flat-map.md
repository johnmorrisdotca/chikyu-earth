---
title: Satellites on a flat map of the world
section: how-to
order: 10
description: Show groups of satellites on a flat world map with the <chikyu-flat> element, coloured by group or orbital plane, with day and night, footprints, a ground track, a clock like the 3D view's and facts about a group calculated from its elements alone.
---

`<chikyu-flat>` draws satellites on a flat world map at the positions SGP4 calculates for the time shown, and they move across the map as the clock runs, as on the 3D view. It draws on a canvas, with no DOM element per dot, so all of Starlink (eleven thousand dots) moves smoothly. The package also exports `groupFacts` (how many satellites, how high, how inclined, how fast and how many orbital planes) and `clusterPlanes`, which need no browser and no dependencies. A build step can use them to write "GPS: 6 planes, 20,200 km, 55 degrees, 11 h 58 min" into a page before any script runs.

## Install

```sh
npm install @johnmorrisdotca/chikyu-earth satellite.js
```

`satellite.js` (MIT, version 6) is an optional peer dependency, as for the satellites. Only the element needs it, not the facts. The package fetches no orbit data: your page passes it in (see [Satellites on the globe](satellites.md) for where to get it and the rules).

## Facts about a group

```js
import { clusterPlanes, groupFacts } from "@johnmorrisdotca/chikyu-earth/flat";

// Six GPS satellites from one downloaded list, two in each of three planes: the same facts on a server as in a page, from the elements alone.
const gps = (RA_OF_ASC_NODE) => ({ MEAN_MOTION: 2.00563, ECCENTRICITY: 0.0102, INCLINATION: 55.1, RA_OF_ASC_NODE });
const sets = [gps(24), gps(26), gps(144), gps(146), gps(264), gps(266)];
const facts = groupFacts(sets);
const planes = clusterPlanes(sets).planes.map((plane) => `${plane.id}:${plane.count}`).join(" ");
console.log(`${facts.count} satellites, ${Math.round(facts.meanAltitudeKm)} km up, ${Math.round(facts.meanInclinationDeg)} degrees, ${facts.planeCount} planes (${planes})`);
```

`groupFacts(sets)` returns `count`, `meanAltitudeKm`, the lowest and highest points (`minAltitudeKm`, `maxAltitudeKm`), `meanInclinationDeg` (with its range), `periodMinutes`, `speedKmS`, `planeCount`, `planes` and `newestEpochMs`. Heights are above the mean Earth radius of 6,371 km, as in the satellite readout.

`clusterPlanes(sets)` sorts the satellites into orbital planes by the right ascension of their ascending node: it sorts the nodes around the circle and splits them at every gap wider than 10 degrees (`gapDeg`). GPS comes out as 6 planes, Galileo and GLONASS as 3, Iridium as 6 and OneWeb as 12. The planes are lettered `A`, `B`, `C` going east from 0 degrees.

- A cluster with fewer than 2 satellites, or less than a quarter the size of the largest (`minShare`), counts as spares or strays and goes into `other` (such as the two Galileo satellites that were put into the wrong orbit).
- An orbit within 5 degrees of the equator (`minInclination`) has no meaningful node, so the geostationary belt has no planes.
- **When the nodes form one continuous spread, as Starlink's do, `clustered` is `false`: there are no planes to show, and a page should not claim any.**

## The element

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>GPS satellites on a flat map</title>
  </head>
  <body>
    <script type="module" src="https://cdn.jsdelivr.net/npm/@johnmorrisdotca/chikyu-earth/flat/define/+esm"></script>
    <!-- Your page chooses where the orbit data come from (its own file, or a source whose terms it has read); this address is an example. -->
    <chikyu-flat group="gps" colour-by="plane" center="0" home-lon="139.69" home-lat="35.69" elements-src="https://example.org/gps.json"></chikyu-flat>
  </body>
</html>
```

Import `@johnmorrisdotca/chikyu-earth/flat/define` (or its `/+esm` address from a CDN) to register the tag. `@johnmorrisdotca/chikyu-earth/flat` has the pure functions and can be imported on a server. Supply orbital elements in one of three ways: `setGroup(id, sets)` for each group, the `elements` property for one group, or `elements-src`, a URL that is read once and politely. The IDs in `SATELLITE_GROUPS` (such as `gps` and `starlink`) have built-in names in English and Japanese and built-in colours. Any other ID takes a `style` of `{ colour, label, labelJa }`.

```js no-run
import "@johnmorrisdotca/chikyu-earth/flat/define";

const flat = document.querySelector("chikyu-flat");
flat.setGroup("gps", gpsElements); // your page's own element sets
flat.setGroup("galileo", galileoElements);
flat.setGroup("mine", mySets, { colour: "#ffffff", label: "My satellites", labelJa: "私の衛星" });
flat.addEventListener("chikyu-flat-pick", (event) => console.log(event.detail.name, event.detail.plane));
```

### The map and its centre

The map uses a plate carrée projection (equal widths for equal degrees of longitude and latitude), with country outlines, a graticule, and day and night from the real Sun. The day side is a little lighter. The night side darkens in four steps from the sunrise and sunset line towards midnight. That line, where the Sun is on the horizon, 90 degrees from the point below the Sun, is drawn in amber. Over the photo, night is darkened too and the line is drawn on top. The key names day, night and the line.

- **Centre.** `center` is the longitude in the middle, 0 (Greenwich) by default. Any value works, and the map wraps cleanly at the date line. The built-in **Greenwich** button returns to 0.
- **The reader's place.** Pass their saved location in `home-lon` and `home-lat` to show a marker there and a **My place** button that centres on it. **The element never asks the browser for a location**: your page reads the saved one and sets these attributes.
- **Shape.** A box taller than 2:1 (on a phone) is filled, and the map wraps around its sides.
- **Zoom and pan.** Zoom with the + and − buttons, Ctrl or Command with the mouse wheel (or a trackpad pinch), two fingers, or the + and − keys. Drag to pan.

### What is shown

| Attribute | What it does |
|---|---|
| `group` | Which groups to show: `all` (default), one ID, or several separated by commas. |
| `off` | Groups that start hidden when `group` names none, such as `starlink`. They are loaded, and one tap on their chip shows them. |
| `colour-by` | `group` (default) or `plane`. With `plane`, each plane of a group has its own colour (twelve, in order). |
| `plane` | A plane letter (`A`): show only that plane of the single group shown. |
| `footprint` | Draw the coverage circle of the selected satellite, or of every satellite shown when there are 80 or fewer. `footprint-elevation` is the minimum angle above the horizon used for the circle (25, as for the 3D beam). |
| `track` | Draw the selected satellite's ground track: one orbit, dashed behind it and solid ahead, **amber where the satellite is in sunlight and blue where it is in the Earth's shadow**, with a key. It follows the clock. |
| `selected` | The NORAD number of the selected satellite. |
| `airports` | Show the world's large and medium airports with scheduled service (3,245, from OurAirports, public domain). The larger ones show when the whole world is in view, more appear as you zoom in, and IATA codes appear from zoom 4. Off by default, and the data (about 200 kB) is loaded only when it is on. Pointing at or tapping an airport names it (`Tokyo Haneda International Airport (HND), Japan`), and a tap fires `chikyu-flat-airport` (`{ iata, name, country, lon, lat, tier, text, via }`). The key names them. |
| `shade` | `off` removes the night side, the day tint and the sunrise and sunset line. |
| `look` | `map` (default, the drawn map of countries) or `photo` (NASA's picture of the Earth, below). |
| `borders` | `off` hides the country borders over the photo, which are thin pale lines by default. |
| `texture-base` | Where the pictures are served from, as on `<chikyu-earth-realistic>`. By default, the package's `textures/` folder next to the code. |
| `max-texture` | The widest picture to use, at most 4096 (2048 on a device that reports 2 GB of memory or less). |
| `dot-size` | The dot width in pixels. |
| `controls` | `none`, or any of `centre zoom footprint track chips key look airports`: the built-in buttons, filter chips, key, Map / Photo pair and Airports button. All are included by default except `look` and `airports`. A page with its own controls sets `none` and uses the attributes. |
| `lang` | `en` or `ja`. The page's language by default. |

The filter chips also serve as the legend. When two or more groups are loaded there are group chips, each a toggle showing the number of satellites. When one group is shown and coloured by plane there are plane chips (`All`, `A`, `B` and so on, with counts). Tapping a chip fires `chikyu-flat-filter` with `{ groups, plane }`, so a page can load a group the reader asks for. The `planes` property lists the planes of every loaded group (`group`, `id`, `count`, `raanDeg`, `colour`), and `chikyu-flat-planes` fires when they change. `facts(id)` returns `groupFacts` for a loaded group, and `groups` lists the loaded ones.

### The clock

`time`, `speed` and `paused` work as on `<chikyu-space>` and can be set as attributes or properties:

- `time` is `now` or an ISO date. Without it the map is live. Set the property to a number of milliseconds (or a `Date`) to jump, and the dots move at once.
- `speed` is 1 for real time, 0 to stop, 86400 for a day a second, and negative to run backwards.
- `paused` stops the clock and keeps the speed. Nothing is drawn while it is stopped.
- `chikyu-timechange` has `{ time, running, paused }` and fires at most four times a second.

While time runs, the map draws a frame whenever a satellite would move half a pixel, up to 60 times a second and at least once a second. With reduced motion it draws once a second.

- Up to 60 times real time, SGP4 places every dot (the whole group in one batch once a second, interpolated in between).
- Faster than that, SGP4 cannot run for every frame, so each dot is advanced along its orbit from a recent SGP4 position (recalculating a slice of the group each frame) and drawn as a **streak** ending at the satellite, so that you see a trail instead of flicker. `trails="off"` draws plain dots. The selected satellite is always placed by SGP4 in every frame.
- Nothing is drawn at rest, off screen or in a hidden tab. A stopped clock, a scrolled-away page and a hidden tab request no frames, and the map draws once when it comes back. The element sets no timer while the clock is stopped.

### Selecting a satellite

Hovering over a dot, tapping or clicking it, or using the keyboard fires `chikyu-flat-pick` with `{ id, index, group, name, plane, altitudeKm, sunlit, bearingDeg, ascending, via }`. `via` is `hover`, `tap` or `key`. A tap on empty map sends `id: null` and clears the selection.

The canvas takes keyboard focus: the arrow keys move from dot to dot, left to right across the map, Page Up and Page Down jump ten, Enter selects and Escape clears. The dot's name is announced through a live region and written beside it.

`pick(id)` selects a satellite from code, without firing the event. `placeOf(id)` returns its position on screen. `stateOf(id)` and `selectedState` return its position over the ground, direction and lighting, `{ lat, lon, heightKm, bearingDeg, ascending, sunlit }`, placed exactly by SGP4 for the time shown. The event carries the same values.

### The key and the labelled marks

A key under the map (the `key` control) names each mark that the map is showing, with a small picture of it, in English or Japanese:

| Mark | Meaning, and when it is listed |
| --- | --- |
| **The Sun overhead** | The yellow dot, where the Sun is directly overhead. Listed while the night side is shown. |
| **My place** | The white diamond. Listed when `home-lon` and `home-lat` are given. |
| **A satellite** | A dot for each one. The key also says whether colour shows the group or the orbital plane. |
| **A faint satellite** | Its orbit data is old, so its position is an estimate. Listed only while there is one. |
| **The satellite you chose** | Its ring. |
| **The footprint** | The area that can see the satellite. Listed while it is on. |
| **Ground track in sunlight and in the Earth's shadow** | Listed while the track is on. |
| **The night side** | In the photo look it reads "darker, with city lights". |

The key is a row of words under the map, never over it. It is open on a map at least 600 px wide and closed on a narrower one (a phone) until the **Key** button is pressed. The `keyOpen` property sets it from code. While it is open it shows the track's two colours, so the separate track key over the map is hidden. `controls="centre zoom"` (without `key`) removes it.

The two marks painted into the map itself have labels of their own:

- **The Sun's dot** says "The Sun is overhead here: over the Atlantic Ocean, 23°S 15°W" (in Japanese, `ここは太陽が真上にある場所です`), and **My place** says "My place: Japan, 36°N 140°E". The place is the country that contains the point (using the Natural Earth outlines as drawn), or else the nearest ocean, sea, gulf or bay. Coordinates are whole degrees.
- **Hover, tap and keyboard.** Hovering shows the label beside the mark. A tap or click keeps it shown (since touch has no hover) until you tap elsewhere or press Escape, and announces it. Tab moves from the map to the Sun's dot and then to My place, and Enter presses one. Each is a button over the mark that ignores the pointer, so a drag that starts on a mark still pans the map.
- **`chikyu-flat-mark`** fires on a press with `{ mark: "sun" | "home", name, text, lon, lat, place, via }`. `via` is `tap` or `key`, and `place` is the name of what the point is over, or `null`. A page can use it to centre the map there, for example.

Both marks stay readable on the photo: the Sun's dot has a dark edge and a pale ring, and the diamond a dark edge.

### Sunlight and shadow

The ground track has two colours, **amber where the satellite is in sunlight and blue where it is in the Earth's shadow**, over a dark edge so that it shows on dark sea and light sea alike. The part behind the satellite is dashed and the part ahead solid, and a key under the map names the colours while the track is on. Amber and blue differ in lightness as well as hue, so readers with red-green colour blindness can tell them apart. The shadow is modelled as a cylinder rather than a cone (see [Riding along](ride-along.md) for what that means and how it is tested), so a satellite is either lit or not, with no penumbra. Set `--chikyu-flat-track-sun` and `--chikyu-flat-track-shadow` to change the colours. `groundTrack(set, from, to)` in `/passes` also marks every point of a track `sunlit`, for pages that draw their own.

### The photo look

`look="photo"` shows NASA's picture of the Earth (Blue Marble) in place of the drawn countries. `look="map"`, or no attribute, is the drawn map, so a page that does not ask for the photo is unaffected. The `look` property does the same, and `controls="centre look"` adds **Map / Photo** buttons to the map's row (not included by default). `lookState` reports the state, and `chikyu-flat-look` fires with `{ look, state }` when either changes.

| `lookState` | Meaning |
| --- | --- |
| `map` | the drawn map |
| `loading` | the drawn map is shown while the picture loads |
| `photo` | the picture is shown |
| `failed` | the picture could not be fetched, so the drawn map stays |

```js no-run
const flat = document.querySelector("chikyu-flat");
flat.setAttribute("look", "photo"); // back to the drawn map: flat.setAttribute("look", "map")
flat.setAttribute("texture-base", "/textures/"); // where you serve the package's textures/ folder from
```

- **The same pictures as the 3D Earth.** The day and night pictures are the files that `<chikyu-earth-realistic>` loads (`textures/day-*.webp` and `night-*.webp`: NASA Earth Observatory's Blue Marble and Black Marble, public domain; see `NOTICE.md`), so a page that has one has the other. While the photo is on, a one-line credit appears at the bottom edge of the map: in full on a map at least 600 px wide, and `Earth: NASA` on a narrower one (a phone), where a tap shows the full line. The key also has the full line.
- **Aligned with the map.** The picture uses the map's projection (plate carrée, with longitude -180 at its left edge) and follows the centre, zoom and date line wrap to the pixel, so satellites, footprints, the ground track and the Sun and My place marks are where they are on the drawn map. Satellites have a dark rim and footprints a dark edge, so they show against cloud and desert.
- **Day and night.** On the night side the day picture is darkened and the night picture's city lights appear across the terminator, between a Sun 15 degrees above the horizon and 7 degrees below it, for the time the clock shows. `shade="off"` shows the day picture everywhere.
- **Cost.** Pictures are fetched only with `look="photo"`, one size of each at a time: 1024, 2048 or (day only) 4096 pixels wide, the smallest with at least one pixel for each screen pixel of the world at the current zoom. A larger size is fetched at once, and a smaller one after you have stayed zoomed out for 4 seconds. They are freed when you return to `map` or the element is removed. Canvases are limited to 6 million pixels and 4096 a side. The map is redrawn only when the view or the Sun's position (by half a degree) changes, never at rest, off screen or with the clock stopped. With reduced motion it draws at most once a second while time runs.

### Style

These custom properties set the appearance:

| Property | Sets |
| --- | --- |
| `--chikyu-flat-sea`, `--chikyu-flat-land`, `--chikyu-flat-line` | sea, land and outline colours |
| `--chikyu-flat-night`, `--chikyu-flat-day` | the shade of each of the four steps of night, and the day side's tint |
| `--chikyu-flat-terminator` | the sunrise and sunset line |
| `--chikyu-flat-track-sun`, `--chikyu-flat-track-shadow` | the track's two colours |
| `--chikyu-flat-button-radius` | buttons and chips (999px, a pill) |
| `--chikyu-flat-button-padding` | 3px 12px |
| `--chikyu-flat-button-min-height` | 32px (44px for touch) |
| `--chikyu-flat-button-border` | a full border value (default `1px solid` in 35% of the text colour) |
| `--chikyu-flat-tip-font-size`, `--chikyu-flat-key-font-size` | the size of the name beside a satellite or mark, and of the key (.85em) |
| `--chikyu-flat-key-inset` | space kept at the left of the key, for a card over the left side of the map (0) |
| `--chikyu-flat-aspect`, `--chikyu-flat-aspect-narrow` | the map's shape (2 / 1, and 4 / 3 under 600 px wide) |
| `--chikyu-flat-radius` | the map's corners |

The same parts are exposed to the page's CSS: `button` (every button and chip), `tip` (the name beside a satellite or mark), `key` (the key under the map, and the track key over it) and `msg` (the message in the middle of an empty map), for example `chikyu-flat::part(button) { border-radius: 4px; }`. If you set nothing, nothing changes. Give the element a height and the map fills it.

## Cost

Everything runs in the browser from the elements you pass in: no requests, no server and no timer while the clock is stopped. Whatever the screen, each of the two canvases is limited to 6 million pixels and 4096 a side. On the Mac used to build it, 11,000 Starlink satellites plus the other groups (12,000 dots) took about 6 to 9 ms a frame at 600 times real time and 60 frames a second, with streaks, in a browser drawing on the CPU.
