---
title: One satellite on a small flat map
section: how-to
order: 11
description: A small flat world map of one satellite, with its current position, the ground track of its next orbit split at the date line, and the night side. The land comes from chizu. No WebGL.
---

`<chikyu-track>` draws one satellite on a flat world map: the point below it now, its ground track for one orbit (the part already flown and the part still to come, in two tones, split where the track crosses the date line) and the night side at the time you give. The land and sea are [chizu](https://github.com/johnmorrisdotca/chizu)'s world map: this package calculates the latitudes and longitudes and passes them to chizu. There is no WebGL.

The calculations have their own entry point, with `trackPicture` and `nightSide`, which needs no map or browser.

## Install

```sh
npm install @johnmorrisdotca/chikyu-earth satellite.js
```

chizu is already a dependency of this package. `satellite.js` (MIT, version 6) is an optional peer, as it is for passes, and only the element and `trackPicture` need it, not `nightSide`.

## Calculating the track

```js
import { nightSide, trackPicture } from "@johnmorrisdotca/chikyu-earth/track";

const iss = {
  OBJECT_NAME: "ISS (ZARYA)",
  EPOCH: "2026-11-02T10:25:21.580320",
  MEAN_MOTION: 15.49150046,
  ECCENTRICITY: 0.0007139,
  INCLINATION: 51.6332,
  RA_OF_ASC_NODE: 335.9757,
  ARG_OF_PERICENTER: 339.3739,
  MEAN_ANOMALY: 20.6961,
  NORAD_CAT_ID: 25544,
  BSTAR: 0.00012,
  MEAN_MOTION_DOT: 0.0001,
  MEAN_MOTION_DDOT: 0,
};
const noon = Date.UTC(2026, 10, 3, 12);
const picture = trackPicture(iss, noon, 90);
const mark = picture.some((item) => item.kind === "mark");
const night = nightSide(noon).length > 3;
console.log(`${mark ? "mark" : "none"} ${night ? "night" : "day"}`);
```

`trackPicture` returns the night ring, then one line for each run of the track (a run ends at the date line), then the marker. A line's `part` is `past` or `coming`. The night ring's longitudes continue beyond the date line, so that a fill does not wrap the wrong way across the map. The window is `span` minutes centred on the given time, or one orbit if you leave it out.

## The element

```html
<script type="module">
  import "@johnmorrisdotca/chikyu-earth/track/define";
  const track = document.querySelector("chikyu-track");
  track.satellite = iss;
</script>
<chikyu-track span="90" theme="dark"></chikyu-track>
```

Import `@johnmorrisdotca/chikyu-earth/track/define` to register the tag. `time` is `now` (the default) or an ISO date. A live clock redraws every ten seconds, only while the element is on screen and the tab is visible. The `satellite` attribute is the catalogue number, and the orbital elements themselves go in the `satellite` property. `span` is the window in minutes, and `theme` is `light` or `dark`.

The map is 240 pixels wide, with land and sea only and no country names. A page that never imports this entry does not load it.
