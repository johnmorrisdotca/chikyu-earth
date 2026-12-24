---
title: The real Sun, planets, Pluto and moons
section: how-to
order: 10
description: Draw the Sun, the planets, Pluto and their moons in the space view with wakusei-planets, in a realistic or painted look, with one WebGL context for the page.
---

By default `<chikyu-space>` draws the Sun, the planets and Pluto as plain spheres in the right colours. With [wakusei-planets](https://github.com/johnmorrisdotca/wakusei-planets) (an optional peer dependency, 0.5.0 or later, and 0.31.0 or later for everything below), each is drawn from its own surface picture at every zoom: banded Jupiter, Saturn with its rings, Mars with its dark and light ground, the Sun with its glow, the Moon and, when you zoom in on a planet, its moons where they are on the date shown.

```ts no-run
import "@johnmorrisdotca/chikyu-earth/space/element";
import { setBodyPainter } from "@johnmorrisdotca/chikyu-earth/space/element";
import { painter } from "@johnmorrisdotca/wakusei-planets/painter";

setBodyPainter(painter);
```

Call `setBodyPainter` before the first `<chikyu-space>` connects, then choose the look with `bodies`:

```html
<chikyu-space time="2026-11-02T12:00Z" speed="0" bodies="painted"></chikyu-space>
```

- `bodies="realistic"` (the default with a painter): every body with a surface picture is drawn from it (the view asks the painter for that with `mapped`), and the few without one (Phobos, Deimos, the moons of Uranus) are shaded from their real colours and features.
- `bodies="painted"`: also uses the surface pictures, with Saturn's rings from Cassini. A body has the shaded look until its picture arrives.
- `bodies="plain"`: plain spheres and no moons, even with a painter.

**Finer tiles up close.** The view tells each drawing which camera sees it and how big the view is, so a planet or the Moon that fills much of the screen gets wakusei-planets' finer map tiles for the visible part, where it has them (Mars and the Moon), and releases them a few seconds after it is small again. Give the painter the tile folder: `createPainter({ textureBase: "/planets/", tiles: "https://johnmorrisdotca.github.io/wakusei-planets/tiles/" })` (wakusei-planets' own site, which any page may read), or your own copy. `element.stats.bodies.tiles` reports how many bodies have tiles.

**The Moon** is also drawn by the painter when there is one, like the planets, and gets its tiles. With `bodies="plain"`, with no painter, or until the painter's Moon arrives, it is the view's own Moon from its NASA map.

**Credit.** Some of the pictures are licensed CC BY 4.0, so they must be credited where they are seen.

- A painter may have `credit: { en, ja }`. The view writes it under the picture, in the element's or page's language, while the painter draws the bodies. `bodies-credit="off"` removes the line, for a page that writes the credit itself.
- wakusei-planets' painter (0.39 and later) has its own `credit` for the pictures of the bodies it has made, so pass the painter as it is. Spreading it into a new object (`{ ...painter }`) would read `credit` only once.
- The view asks the painter for a body (and so loads and keeps its pictures) only when the body is in view and at least 6 pixels in radius. A smaller body, or one out of view, is a plain sphere of the right colour (for the Moon, the view's own Moon). Its pictures are released after four seconds out of view, or below 3 pixels.
- The view reads `credit` again whenever a body it drew asks for a redraw (a picture arrived, or finer tiles changed), and rewrites the line only when the text changes, not every frame. The line therefore follows the pictures the painter holds: an Earth view with no CC BY body shows no CC BY line, going to Jupiter adds Nestaeric's credit, going to the Sun adds Solar System Scope's, and coming back removes them. No line is written while the painter holds no picture.
- A page that writes the credit itself (`bodies-credit="off"`) gets `chikyu-bodies-credit` when the painter's credit changes, with `detail` `{ en, ja }` or `null`:

```ts no-run
import { setBodyPainter } from "@johnmorrisdotca/chikyu-earth/space/element";
import { createPainter } from "@johnmorrisdotca/wakusei-planets/painter";

setBodyPainter(createPainter({ textureBase: "/planets/" }));
```

The moons appear around a planet once it is a few pixels across and disappear when the camera moves away. `element.zoomFor("Jupiter-moons")` returns the zoom that shows a planet with its nearer moons (also `Saturn-moons`, `Mars-moons`, `Uranus-moons`, `Neptune-moons` and `Pluto-moons`). Set `element.body = "Jupiter"` first. Riding along with a planet or the Moon shows the same bodies.

The view keeps to its budget. The painter creates its objects with the three.js that your page passed in (the shared renderer, one WebGL context), draws only when the view asks, fetches a sharper picture only for a body that is large on screen and releases it when it is not, releases moons four seconds after they leave the view and frees everything when the element is removed. `element.stats.bodies` reports:

| Field | Meaning |
| --- | --- |
| `painted` | bodies the painter has created |
| `moons` | moons showing |
| `held` | moons held (shown, or gone for less than four seconds) |
| `moon` | whether the Moon is the painter's |
| `tiles` | bodies that have finer tiles |

The three.js subset that you pass to `setThreeLoader` needs the parts that wakusei-planets uses (`AdditiveBlending`, `DataTexture`, `NoColorSpace`, `PlaneGeometry`, `RGBAFormat`, `RingGeometry`, `SphereGeometry`, `TextureLoader` and `Vector2`, as well as those the space view uses). The demo's `three-subset.ts` has the list.

## Your own painter

`setBodyPainter` accepts any `BodyPainter`:

| Member | Meaning |
| --- | --- |
| `make(three, name, context)` | returns an object of radius 1, or a promise of one. `context.mapped` asks for the surface picture in every look. |
| `update({ toSun, ms, radiusPx, view })` | optional, on the object. `view` is the camera and the view's size, a `BodyView`. |
| `tiles`, `billboard`, `dispose` | on the object |
| `moons(planet, ms)` | optional: the positions of a planet's moons, in planet radii |
| `looks` | the values that `bodies` may have |
| `credit` | written under the picture |

The view positions, sizes and lights the objects. The painter only draws.
