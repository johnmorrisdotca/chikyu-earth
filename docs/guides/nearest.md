---
title: "Satellites nearest a place"
section: how-to
order: 21
description: "Find the satellites nearest a place, a direction in the sky or another satellite, and when two of them pass closest."
---

`nearest` and `within` in `@johnmorrisdotca/chikyu-earth/satellites` use exact positions from SGP4 (`exact`). Each call calculates each satellite's position once. Nothing runs again by itself, and nothing is drawn until your page asks.

```js no-run
import { nearest, within } from "@johnmorrisdotca/chikyu-earth/satellites";

const date = Date.now();
const near = nearest(stations, { place: { lon: -0.13, lat: 51.51 } }, { date, by: "space", count: 5 });
console.log(near[0].name, near[0].distance.kilometres.toFixed(0));
const overhead = nearest(stations, { place: { lon: -0.13, lat: 51.51 } }, { date, by: "sky", count: 3 });
console.log(overhead[0].angle.toFixed(1));
```

| | Default | Meaning |
|---|---|---|
| `by` | `"space"` | `"space"` returns kilometres. `"sky"` returns the angle in degrees. |
| `count` | 5 (`NEAREST_COUNT`) | How many to return, nearest first. |
| `within` | no limit | Drop anything farther than this, in kilometres, or degrees when `by` is `"sky"`. |
| `date` | required | The time, in milliseconds since the Unix epoch. |

- **A place.** `{ place: { lon, lat } }` with `by: "space"` gives the slant range. For a satellite directly overhead, that is its height. `by: "sky"` gives the angle from straight up.
- **A direction.** `{ azimuth, elevation, observer }` with `by: "sky"` gives the angle from that direction. Azimuth is in degrees clockwise from north.
- **Another satellite.** `{ satellite: index }` with `by: "space"` gives the distance between them. `by: "sky"` gives the angle seen from `observer`, or from the ground under the target when there is no observer.
- **Uncertainty.** `distance.uncertaintyKm` is 1 km at the elements' epoch, plus 1 km for each day of their age. It is the package's own rough figure, not a published error.
- **Closest approach.** `closeApproach(group, a, b, from, to)` samples every 60 seconds (or the step you give, at least 1 second), then refines the closest sample between its two neighbours to a tenth of a second. Each sample takes two SGP4 calls, and with the default step the refinement takes about 37 more samples. The uncertainty combines the two satellites' own uncertainties, which grow with the age of their elements.
- **Cost.** Each call takes one SGP4 position per satellite. One satellite (the ISS, with elements of 2026-11-09) took 0.15 ms, and a catalogue of a few thousand takes about a second. Do not call it on a timer.
- **On the globe.** `ringSatellites` on `<chikyu-space>` rings and names the satellites you pass, with the same rings as a labelled group, and keeps the list. A satellite outside the picture is ringed on the next draw that shows it, and nothing is drawn at rest just to wait for it. `placeSatellite` says which edge it is beyond (`edge`) and whether it is behind the camera (`behind`), so your page can mark the edge itself. When you pick a satellite, the demo lists the five nearest and rings them.
