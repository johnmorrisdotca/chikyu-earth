# The space view

The solar system belongs to [wakusei-planets](https://github.com/johnmorrisdotca/wakusei-planets); this view is moving there, and this package keeps the Earth and its satellites. [Why two packages](guides/two-packages.md) has the rule.

`@johnmorrisdotca/chikyu-earth/space/element` registers `<chikyu-space>`: the Earth, Moon, Sun and planets in their places for a date and time, with the Moon's phase and the Earth's sunlit side produced by the lighting, not looked up in a table. You can zoom from the Earth out to the whole solar system and back, and run time forwards or backwards. It is an optional entry point: the line globe and the Earth from space need neither it nor its ephemeris library.

![The Earth, the Moon and Venus on 2 November 2026: the Moon at last quarter](images/space-moon.png)

## Install

```sh
npm install @johnmorrisdotca/chikyu-earth three @johnmorrisdotca/kazoku-ui astronomy-engine
```

`three` and `astronomy-engine` ([MIT](https://github.com/cosinekitty/astronomy), Don Cross) are optional peers, and only this entry point uses `astronomy-engine`. `@johnmorrisdotca/kazoku-ui` is installed with the package.
The pictures are the Earth's and the Moon's (`dist/textures/`, 1.85 MB in all); the planets are plain colours.

```html
<script type="module">
  import "@johnmorrisdotca/kazoku-ui/view-controls/define";
  import "@johnmorrisdotca/chikyu-earth/space/element";
</script>
<chikyu-space id="sky" tabindex="0" time="2026-11-02T14:00Z" speed="0" texture-base="/textures/"></chikyu-space>
<kazoku-view-controls for="sky" address tilt-max="90"></kazoku-view-controls>
<script type="module">
  const sky = document.querySelector("chikyu-space");
  document.querySelector("kazoku-view-controls").addEventListener("kazoku-viewchange", (e) => sky.setView(e.detail));
</script>
```

The element has drag, pinch, wheel and keyboard controls built in, with a zoom range of one millionth to 2.5 (0.5 to 40 while riding from a body), so the bar is only needed for buttons and a view saved in the address. `zoom-min` and `zoom-max` change the range. It can zoom out that far because the camera is `3.4 / zoom` Earth radii from the Earth's centre: zoom 1 shows the Earth, 0.1 the Moon's neighbourhood and 0.005 the planets. `sky.zoomFor("moon" | "sun" | "inner" | "solar-system" | "earth")` returns the zoom that shows each part of the sky at the current scale and time, and `controller.set({ zoom }, true, "jump")` goes there. Yaw and tilt turn the camera around the Earth (dragging right or up moves the Earth's surface right or up). The camera is fixed against the stars, so the Earth turns under it as time runs.

## The two scales

Space is mostly empty, so a picture at true scale shows two dots. The element offers both scales and says which is in use:

| `scale` | Distances | Sizes |
|---|---|---|
| `compressed` (default) | Every direction is real. The Moon is drawn 10 Earth radii away (really 60) and the Sun 44 (really 23,500). Each planet is drawn in its real direction from the Sun, at 44 radii times its distance in astronomical units to the power 0.45, so the Earth's own orbit is 44 and Neptune's about 200 (really 30 times as far as the Earth's) | the Sun 5, the Moon 0.9 and the planets 0.5 to 1.8 Earth radii (larger than life) |
| `true` | Real distances and sizes, in Earth radii | real: the planets are specks and the Sun is a dot with a glow, and names mark where they are |

The demo shows a line saying "Compressed scale: ..." under the controls whenever the compressed scale is on.

## Time

`time` is an ISO date (`2026-11-02T14:00Z`) or `now`. `speed` is in simulated seconds per second: `1` is real time, `0` is paused, `3600` an hour a second, `86400` a day a second, and negative values run backwards. The demo's Time row is the family's replay bar (kazoku-ui's `<kazoku-replay-bar>`: Play, Pause and Back to the date) with the speeds `1 3600 86400 -3600`, read as multiples of real time, and the date box follows the clock ([the guide](guides/time-and-play.md)). Setting `time` points the camera at the same place on the ground again. The Sun's position comes from `astronomy-engine` (apparent, with aberration), the Earth is turned by Greenwich sidereal time, the Moon shows its near side to the Earth (its libration, up to 8 degrees, is not drawn), and each planet is lit from the Sun, so Venus has its crescent and the Moon its quarter.

## Lighting

`element.light` (attribute `light`) is `sun`, `lit` or `boost`. `sun` (the default) is the true light, with a dark night side. `lit` lights the Earth as if by daylight from the camera's side (the day picture, no city lights, and never a black frame on the night side of a ride). `boost` keeps the true terminator and raises the night side so that land and coasts can be seen. The Sun, Moon and planets keep their true positions in every mode, and `<chikyu-earth-realistic>` takes the same attribute.

## Looking at a body, and choosing one

`element.body = "Jupiter"` points the camera at a body (Earth, Moon, Sun, Mercury to Neptune, or Pluto), which fills the view at zoom 1. The name beside each body is a button (Tab, Enter), and pressing a body without dragging fires `chikyu-body-click` (`chikyu-body-focus` for the keyboard) with `{ name, radiusKm, distanceKm }`. `element.bodyInfo(name)` returns the same. Your page decides what happens next: the demo looks at the body and prints a line about it.

## Drawing the bodies

The Earth and Moon use their own pictures here. A `BodyPainter` draws the Sun, the planets and Pluto (`@johnmorrisdotca/chikyu-earth/space` has `plainPainter`, `BodyPainter`, `BodyDrawing`, `BodyMoon` and `PaintContext`, and the element module has `setBodyPainter`). By default they are plain spheres in the right colours (with a glow for the Sun). With `@johnmorrisdotca/wakusei-planets/painter` (an optional peer) they are drawn realistically, in a `realistic` or `painted` look (`bodies="painted"`), with Saturn's rings and with moons around a planet once it is a few pixels across (`zoomFor("Jupiter-moons")`): see the guide [The real Sun, planets, Pluto and moons](guides/the-real-planets.md). The view decides where each body is, how big it is (the real ratios at true scale), how the Sun lights it and what it is called. A painter's `make(three, name, context)` returns an object of radius 1 (or a promise of one) with, optionally, `update({ toSun, ms, radiusPx })` (called at each draw), `light(toSun)`, `billboard: true` and `dispose()`. Its optional `moons(planet, ms)` returns the positions of a planet's moons in planet radii, and `looks` lists the values `bodies` may have.

## Satellites

`element.setSatellites("stations", createSatellites(elements))` (`createSatellites` comes from `@johnmorrisdotca/chikyu-earth/satellites`) draws satellites where SGP4 puts them, one draw call per group. `showSatellites`, `focusSatelliteGroup`, `selectSatellite`, `satelliteInfo`, the `chikyu-satellite-click` event and `stats.satellites` go with it. `focusSatelliteGroup` shows one group and dims or hides the others. Your page supplies the elements, and nothing is fetched. See [satellites.md](satellites.md).

## Riding along

`element.ride("Moon")` or `element.ride({ group, index })` puts the camera at the body, looking at the Earth, and `ride(null)` stops. See [ride-along.md](ride-along.md).

## Properties, events, stats

Attributes (each with a property of the same name in camel case where noted):

| Attribute | Meaning |
| --- | --- |
| `smooth-fps` | property `smoothFps`: the most draws a second at real time, 1 to 30, default 15; faster than that, up to 60 times real time, a picture that moves more pixels a second than this is drawn once a pixel, up to 30 a second |
| `camera` | `space` (default: fixed against the stars, so the Earth turns beneath it), `ground` or `sun` |
| `earth-size`, `earth-x`, `earth-y`, `cloud-drift` | the size and position of the Earth in the view, and the clouds' drift in degrees an hour |
| `cloud-fade` | the clouds fade out as their texels grow wider than a device pixel, and disappear at this many pixels (default 32), calculated for each point of the clouds from its distance to the camera, so the horizon keeps its clouds; `off` keeps them at any zoom ([tiles guide](guides/earth-tiles.md)) |
| `air-thickness` | how many times its real thickness the air is drawn, 1 to 5 (default 3), with a line under the picture that says so, which `air-label="off"` removes ([realistic Earth](realistic.md)) |
| `center`, `time`, `speed`, `scale` | where the view looks, the time, the clock's speed and the scale (see above) |
| `labels`, `orbits` | names beside the bodies, and the planets' paths round the Sun |
| `texture-base`, `max-texture` | where the pictures are, and the widest one to use |
| `ride-model-share` | property `rideModelShare`: the ridden model's radius as a share of the picture's height, 0.02 to 1.2 |
| `ride-model-seat` | property `rideModelSeat`: where its middle is, 0.5 to 1.4 of the height from the top |
| `ride-zoom` | property `rideZoom`: 0.5 to 40; `stats.ride.groundKm` is the width of ground the picture covers |
| `ride-up` | property `rideUp`: `travel` (default: in the view above a satellite, its direction of travel is at the top) or `north` (north is at the top, with a rule for the poles); see [riding along](ride-along.md) |
| `compass` | `off` removes the compass from a ride's picture, and `north` keeps the arrow without the words |
| `compass-place` | property `compassPlace`: the compass's corner, `top-left` (default), `top-right`, `bottom-left` or `bottom-right` |
| `compass-offset` | property `compassOffset`: distance in from the corner in pixels, `x,y` or one number for both (default 8,8, kept inside the picture) |
| `path-light` | property `pathLight`: `off` draws the chosen orbit in one colour, instead of amber in sunlight and blue in the Earth's shadow |
| `ride-drag` | property `rideDrag`: in an outside ride, `head` (default) turns the view where the camera is, and `orbit` moves the camera around the satellite |
| `ride-model-size` | property `rideModelSize`: `distance` (default: the model of a satellite seen from above shrinks as the ride rises and becomes its mark by 2,000 km) or `fixed` (the same size at every height) |
| `ride-viewpoint` | property `rideViewpoint`: `outside` (default: the ridden satellite is in the picture) or `inside` (the camera is at the satellite); see [riding along](ride-along.md) |

There is also the property `body`. `setView(view)` takes the shared controls' yaw, tilt and zoom (pan is not used).

Events: `chikyu-ready`, `chikyu-unavailable`, `chikyu-timechange` (`{ time, running }`: at most four a second while time runs, and once when it stops), `chikyu-time` (every step the clock takes, up to thirty a second), `chikyu-body-click`, `chikyu-body-focus` and `chikyu-ride-track` (while riding a satellite: `{ lat, lon, heightKm, bearingDeg, ascending, sunlit, northDeg, travelDeg }`, sent when the whole degree of the heading, `ascending` or `sunlit` changes; the property `rideTrack` and `stats.ride.track` have the same values).

`stats` has `state`, `draws`, `contexts`, `canvas`, `tiers`, `distance`, `time` and `lookups`.

## Performance budget and tests (`e2e/space.gl.ts`, `e2e/space.soak.ts`)

The same rules as for the Earth from space apply (one WebGL context through kazoku-ui's shared renderer, a canvas within 4096 a side and 6 MP, textures that follow the zoom and are freed, nothing drawn out of view, everything disposed of and a lost context recovered), plus these for time:

| | How | The test |
|---|---|---|
| Nothing at rest | `speed="0"`: no timer and no frames | 0 draw calls and 0 frame requests in 4 s |
| Real time with nothing fast on screen costs one draw a minute | the clock ticks once a minute at 1x | 0 draw calls in 6 s |
| Fast time is capped | one draw per pixel that the Earth's turn moves, 1 to 30 a second | a day a second: 29.4 draws a second, 1.00 days a second |
| Real time and slow time are smooth, and capped | a draw each time the fastest thing (the Earth's turn at this zoom, a satellite dot, the satellite and the camera in a ride) has moved half a pixel, 1 to `smooth-fps` (15) a second, and 1 a second with reduced motion | `e2e/freeze.demo.ts`: the whole Earth at real time with 2,252 satellites, 1 to 2 frames a second; more when zoomed in or riding; 1 with reduced motion |
| The ephemeris is calculated about once a second, not once a frame | two lookups per span of one simulated second, interpolated between (`createTrack`) | a day a second: 2.0 lookups a second for 29 draws a second; the interpolation is within 0.1 degree of the Moon's true position (unit test) |
| A running clock out of view draws nothing | the renderer pauses | 0 draws and 0 frames while scrolled away at a day a second |
| Disposal and recovery | as for the Earth | removal frees the element's textures, buffers and programs; a lost context is restored without error; one that the browser never restores is recreated on a new canvas, with the labels hidden meanwhile, and if none can be made `chikyu-unavailable` is sent |
| Soak | `pnpm test:soak` also runs `e2e/space.soak.ts`: Earth to solar system and back, speeds, scales, toggles | heap, GPU objects and draws compared with the start (figures in the changelog) |

The ephemeris module (`@johnmorrisdotca/chikyu-earth/space`: `frameAt`, `createTrack`, `orbitPath`, `compress`, `placeAround`) can be imported on a server and has unit tests: the Sun's distance and declination through the seasons, the Moon at new and full moon, the planets' positions around the Sun, the interpolation and both scales.
