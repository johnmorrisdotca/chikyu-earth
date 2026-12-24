---
title: "A beam from a satellite to the ground"
section: how-to
order: 22
description: "Draw a soft beam of light in the space view from the chosen satellite to the ground below it: a cone ending in a lit footprint, sized from the satellite's height, with optional spot cells, also during a ride."
---

`<chikyu-space>` can draw a beam of light from the chosen satellite to the ground below it. It is off until you ask for it. The chosen satellite is the one marked with `selectSatellite` (or by pressing it), or the one you are riding.

```html
<chikyu-space look="space" beam beam-cells="19" style="width: 420px"></chikyu-space>
```

```ts no-run
import type { ChikyuSpace } from "@johnmorrisdotca/chikyu-earth/space/element";

const space = document.querySelector<ChikyuSpace>("chikyu-space")!;
space.selectSatellite({ group: "stations", index: 0 });
space.beam = true;
console.log(space.stats.beam.radiusKm);
```

| Attribute | Property | Meaning |
|---|---|---|
| `beam` | `beam` | Draws the beam for the chosen satellite. Without it (or with `beam="off"`), no beam. A bare attribute or `beam="selected"` turns it on. |
| `beam-elevation` | `beamElevation` | The minimum elevation, in degrees, at which the satellite counts as visible: 0 to 80, default 25. |
| `beam-cells` | `beamCells` | The number of spot cells inside the footprint: up to 91, default none. |
| `beam-cell-size` | `beamCellSize` | A cell's radius on the ground in kilometres, at most what fits. The default, 0, uses the size that fits. |
| `beam-color` | `beamColor` | The beam's colour, any CSS colour. The default is a pale blue. |
| `beam-strength` | `beamStrength` | The strength of the beam, from 0 to 1. The default is 0.6. |

## What is drawn

- **The cone.** A soft, translucent cone from the satellite to the ground, brightest at the satellite and fading towards the ground. It is added to the picture, so it lights the night side and the day side alike. The limb of the Earth cuts it off, as it does everything behind the Earth.
- **The footprint.** A lit ring on the surface with a faint fill. It bounds the area from which the satellite is above the elevation you set (25 degrees by default). It is calculated from the satellite's height at the time shown: the angle at the Earth's centre is `acos(R cos(e) / (R + h)) - e`. This is the real size: a radius of about 750 km for the ISS, 940 km for a Starlink satellite and 6,350 km for a geostationary one. `footprintAngle` and `footprintKm` return the same numbers on their own.
- **The cells.** With `beam-cells`, the footprint contains that many spot cells, packed in hexagonal rings, each with a thin shaft of light from the satellite. They are **an illustration** of a satellite that serves the ground in cells, drawn to fit inside the footprint. They are not any operator's beam plan, and their number and size are only what your page asks for.

## In a ride

In Ride along and Ride above, the beam belongs to the satellite you are riding. From the satellite you look down the cone, and the footprint lies on the ground below. The cone fades out near the camera, so that it does not dazzle.

## Reading the beam's state

`stats.beam` reports:

- `shown`: whether the last draw included the beam
- `heightKm`: the satellite's height
- `radiusKm` and `angleDegrees`: the footprint's radius along the ground and its angle at the Earth's centre
- the elevation used
- `cells` and `cellRadiusKm`: the number of cells drawn and a cell's radius in kilometres
- `builds`: how many times the geometry was built
- `failed`: whether it could not be built. The element also sends `chikyu-beam-unavailable` when the three.js that you passed in has no `AdditiveBlending`.

## Cost

The beam is drawn in the same pass that moves the satellite: nothing is drawn at rest or while the clock is paused. Its shapes are built once (and again only when the number of cells changes), and the graphics card calculates them from a few numbers, so a step of the clock changes numbers and rebuilds nothing. There is no shimmer: a reader who prefers reduced motion sees the same still beam.
