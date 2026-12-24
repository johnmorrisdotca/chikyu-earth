---
title: Riding along with a satellite or a planet
section: how-to
order: 9
description: Put the camera on the ISS, a Starlink satellite, the Moon or a planet and watch the Earth turn and slide past from there, within a performance budget.
---

`<chikyu-space>` can ride along: the camera is placed on a moving body, at its real position for the time shown, and looks at the Earth. From the ISS the Earth passes beneath you and you circle it about every 93 minutes. From the Moon it is a ball ten Earth radii away (sixty at true scale) that turns once a day. Riding along needs the space view and, for a satellite, a group of satellites (see [Satellites on the globe](satellites.md)).

## Ride one

The page:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Riding along with the ISS</title>
  </head>
  <body>
    <chikyu-space time="2026-11-02T12:00Z" speed="60" texture-base="/textures/" style="width: 420px"></chikyu-space>
    <script type="module" src="./main.ts"></script>
  </body>
</html>
```

Then its script. `ride` takes a body's name (`"Moon"`, `"Mars"`, ...) or a satellite (`{ group, index }`), and options:

```ts no-run
import "@johnmorrisdotca/chikyu-earth/space/element";
import { createSatellites, type ElementSet } from "@johnmorrisdotca/chikyu-earth/satellites";

// One downloaded element set of the ISS (see the satellites guide for where to get them).
const iss: ElementSet = {
  OBJECT_NAME: "ISS (ZARYA)",
  OBJECT_ID: "1998-067A",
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

const space = document.querySelector("chikyu-space")!;
space.setSatellites("stations", createSatellites([iss]));
// The camera sits at the ISS, tipped towards the horizon, and the Earth goes by beneath it a minute a second.
space.ride({ group: "stations", index: 0 }, { view: "from", look: "horizon" });
space.addEventListener("chikyu-ride-lost", () => console.log("the elements are too old for this date"));
```

- `view: "from"` (the default) puts the camera at the body, looking at the Earth, with the direction of travel at the top of the picture. `view: "follow"` keeps the camera a fixed distance behind and looks at the body instead. The distance is `distanceKm` (3,000 for a satellite); for a planet it follows the zoom, as in the demo's "Look at" row.
- `view: "above"` puts the camera on the line from the Earth's centre through a satellite, `distanceKm` above it (3,000 by default, divided by the zoom, so zooming changes the height). It looks straight down with the direction of travel at the top, or north with `up: "north"` (see [North up](#north-up-the-compass-and-the-light)). It works only for satellites; a body is followed instead.
  - The satellite stays in the middle of the picture while it moves along its orbit and the Earth turns beneath.
  - A sideways drag turns the picture about the satellite. A drag up or down tips the camera back or forward, at most 80 degrees either way, so the camera never looks along the horizon.
  - With a satellite model set, the model is drawn, as in the follow view.
  - The view glides to and from the other views (it jumps if the reader asked for reduced motion). It redraws as often as the picture moves, at most 30 times a second, and not at all while paused or out of sight.
  - `aboveAxes` in `/space` gives the camera's position and up direction for a satellite's position and velocity.
  - You cannot face a direction in this view, because it looks down at the satellite: `face()` returns `false` and leaves the camera as it was, and a `face` option is ignored.
- `look: "down"` (the default) looks at the Earth's centre. `look: "horizon"` tips the camera forward until the horizon is a little above the middle.
  - Dragging looks around from there, like turning your head: a drag to the right turns the camera left and a drag up tips it down, so the ground follows the pointer.
  - With `horizon` the camera stays level. A sideways drag turns it through 360 degrees around the local vertical (the line from the Earth's centre through the satellite). A drag up or down only tips it, from straight down to 20 degrees above the horizon, without rolling.
  - A ride that starts with `face: "up"` can tip from straight up to straight down, and one with `face: "down"` from straight down to 20 degrees above the horizon. `rideTiltLimits(distance, look, zoom, face)` returns the useful tilt range for each facing.
  - Zoom narrows the field of view. The element handles its own drag, pinch, wheel and keys. While riding a body it limits zoom to 0.5 to 40; the previous range returns when the ride stops, and a `zoom-min` or `zoom-max` that you set is left alone.
- `viewpoint: "outside" | "inside"` sets where the camera is. **`outside` is the default**, so a ride shows the satellite.
  - With `view: "from"` and `look: "horizon"`, the camera is 25 km behind and above the satellite on its track. The satellite is at the bottom middle of the picture, partly below the edge, as if you were riding on it and looking ahead, with the Earth and horizon beyond.
  - With `look: "down"`, the camera is 25 km straight above, and the satellite looks small against the ground in the middle, with its solar panels oriented as in the model.
  - A drag turns the view from the camera's position (`drag: "head"`, below), so the satellite leaves the picture as you look away. Zoom does not move the camera.
  - The satellite is drawn from the page's model if it has one (`setSatellitePainter`). Otherwise the package draws a simple shape for its type: a bus with two panels, a dish for a communications satellite, one long panel for a constellation satellite, or a row of modules for a station. These are boxes and cylinders, not copied artwork.
  - A satellite is really only a few metres across, so it is drawn far larger, about a fifth of the picture's height: **not to scale**. The page says so under the picture, as the demo does.
  - `inside` puts the camera at the satellite, as rides used to, and draws no satellite.

  The attribute `ride-viewpoint="inside"` and the property `rideViewpoint` set the same thing, as the default for the next `ride`. Changing it during a ride moves the camera between the two in one eased 1.2 second glide (a jump with reduced motion), and keeps the ride and the clock. A body (the Moon or a planet) is always ridden from inside. The `follow` and `above` views are already outside: there, `outside` adds the package's drawing where the page has no model, and `inside` leaves a dot as before.
- `drag: "head" | "orbit"` sets what dragging does in an outside ride from a satellite (`view: "from"`).
  - **`head` (default):** the view turns at the camera, like turning your head, both in `horizon` (looking along the direction of travel) and in `down` (from straight above). The camera stays 25 km behind and above the satellite, and the Earth, horizon and stars turn around it. Look away and the satellite leaves the picture; look back and it returns.
  - **`orbit`:** the behaviour up to 0.51. The camera goes around the satellite, which stays in the same place in the picture while the scene turns around it, so you can see it from every side. A full drag around puts the camera in front of it.

  It has no effect inside the satellite (`viewpoint: "inside"`), in the `follow` and `above` views (where the camera always goes around the satellite), or when riding a body. The attribute `ride-drag="orbit"` and the property `rideDrag` set the same thing for the next `ride`. Changing it during a ride moves the camera in one eased glide (a jump with reduced motion) and keeps the ride and the clock.
- `modelSize: "distance" | "fixed"` sets how large the satellite's model is drawn as a ride above it climbs.
  - **`distance` (default):** up to 150 km, the model keeps its size at the lowest height (a radius of 17% of the picture's height). Above that it shrinks in inverse proportion to the height. From 1,000 km it fades down smoothly to nothing at 2,000 km, where the satellite is an ordinary mark again (the ring and name return once the model is no bigger than a ring, about 10 pixels in radius). From 6,000 km a satellite is drawn as a point. The page's model is told the smaller size through `update({ radiusPx })`.
  - **`fixed`:** the model has the same share of the picture at every height, as in 0.46.1.

  The attribute is `ride-model-size` and the property `rideModelSize` (the default for the next `ride`; setting it during a ride changes the current one). `stats.followModel` reports the radius (`radiusPx`) and box. While the model is drawn, the selected satellite's ring and name stay off it in both modes. They return at the handover (`distance`) or when the ride ends. The package's built-in drawings (a bus with two framed panels, a dish for a communications satellite, one long panel for a constellation, modules for a station, a slim box with short panels for a cubesat such as FLOCK, DOVE or LEMUR) stay entirely inside the model's disc, so nothing is drawn outside the box in `stats.followModel`.

  While the model is drawn, the package keeps its own names (places, cities, seas, countries, stars) clear of its box. The element fires `chikyu-ride-model` with `detail: { box, radiusPx, x, y }`, in CSS pixels from the element's top left (`box` is `null` when no model is drawn), whenever the box moves by more than a pixel, appears or disappears. A page can use it to keep its own labels clear too. Nothing is sent while the box is still.
- **Camera distance.** `outsideKm` (an option of `ride`; the attribute `ride-outside-km` and the property `rideOutsideKm` on the element) is how far an outside ride keeps the camera from the satellite, in kilometres: 25 by default (`OUTSIDE_KM`), and never more than half the satellite's height. Changing it during a ride glides over 0.8 s. The pure function `outsidePose(pose, look, low, rest, km)` takes the distance as its last argument.
- **Glide length.** `glide` (an option of `ride`) is a duration in milliseconds (1200 by default), or `{ minMs, maxMs }` to base the duration on how far the camera has to move. The pure function `rideGlideMs(km, minMs, maxMs)` goes from `minMs` (800 by default) for a hop of 10 km or less to `maxMs` (4000) for 30,000 km or more, adding the same amount for each tenfold of distance. A 25 km hop takes about 1.2 s and a 3,000 km hop about 3 s. Between two satellites, the distance is measured along the great circle (`satelliteGlideKm`).
- **Framing the model.** `ride-model-share` (property `rideModelShare`, option `modelShare`) is the model's radius as a share of the picture's height, 0.02 to 1.2. The default is 0.22 along the direction of travel, 0.17 above the satellite (its size at the lowest height; `ride-model-size="distance"` still shrinks it as the ride climbs) and 0.10 looking straight down. `ride-model-seat` (property `rideModelSeat`, option `modelSeat`) is where the model's middle is along the direction of travel, as a share of the picture's height from the top, 0.5 (the middle) to 1.4 (1 is the bottom edge). The default is 0.86, so with the default radius the model covers 0.64 to 1.08 of the height: the body and much of a wing in the lower part of the picture and a little below the edge. For a close view in the lower part of the picture, use `ride-model-share="1"` with `ride-model-seat="1"`. You can set both during a ride: they glide over 0.4 s (at once with reduced motion), cost one draw for the change and nothing at rest. `stats.followModel` reports the `share` and `seat` in use, plus `radiusPx`, `box` and `weight` (1 outside, falling to 0 as the model fades out).
- **Zoom in a ride.** `ride-zoom` (property `rideZoom`) is the shared controls' zoom, 0.5 to 40. The field of view is 60 degrees divided by it (1.5 degrees at 40), and pinch, wheel and keys change it too. Setting it during a ride glides over 0.4 s. The model keeps its share of the picture, so it stays framed as the ground comes closer. `stats.ride.groundKm` is `{ across, tall }`, the kilometres of ground the picture spans directly below the satellite (height above ground times the vertical field of view, assuming flat ground), so a page can stop zooming where its tiles stop being sharp.
- **Changing viewpoint fades.** Setting `ride-viewpoint="inside"` during a ride glides the camera to the satellite and fades the model out over 0.4 s (`stats.followModel.weight` falls from 1 to 0). Setting `outside` does the reverse. With reduced motion it jumps.
- Calling `ride` again **switches smoothly**: the camera glides from where it was in a little over a second (`glide` sets the duration; `smooth: false` or reduced motion makes it jump). `ride(null)` stops.
- **Between two satellites, the glide goes around the Earth.** The camera follows the great circle around the Earth's centre. Its height changes evenly from one ride's to the other's and never drops below 100 km above the ground (`GLIDE_FLOOR_KM`), so it never passes through the Earth, even to a satellite on the far side.
  - The view turns with the local vertical along the way and blends from the first look to the second. A facing (ahead, down and so on) stays level, nothing rolls over, and the view turns once towards where it ends.
  - The glide back is the same flight reversed.
  - For a satellite in sight, the great circle is almost a straight line (about 10 m from it halfway along a 25 km hop), so both use the same glide.
  - `glide` sets the duration as for any glide. With `{ minMs, maxMs }`, it follows the distance along the circle.
  - Every other change of ride (to or from a body, another view of the same satellite, a facing, the viewpoint) glides in a straight line.
  - The maths is in the pure functions `satelliteGlide(from, to, ease)` and `satelliteGlideKm(from, to)` in `/space`.
- Time follows the page's clock: `speed` runs it faster, slower or backwards. A ridden satellite is positioned exactly (one SGP4 call per frame), so it is correct at any speed, even at speeds where the other satellites are drawn as streaks.
- `chikyu-ride` tells the page what changed. `chikyu-ride-lost` means the satellite could not be placed on this date (its elements are too old), and the normal camera is back. `element.riding` returns what is being ridden.

The space view has no markers. The places added with `attachMarkers` appear only on the line globe and the realistic Earth.

## Follow a satellite as a model

`space.ride(ref, { view: "follow" })` already keeps its distance from a satellite and watches it, with the Earth turning and sliding beneath. With a model, the satellite is more than a dot. **The package includes no models**: your page supplies them. A followed satellite that has a model is drawn with it, fixed in the middle of the picture at a readable size, pointing the way it really flies and lit by the real Sun. A satellite without a model stays a dot.

```ts no-run
import { setSatellitePainter } from "@johnmorrisdotca/chikyu-earth/space/element";
import type { SatellitePainter } from "@johnmorrisdotca/chikyu-earth/space";

const painter: SatellitePainter = {
  has: (norad) => norad === 25544, // the ISS
  make: async (three, norad) => {
    const group = new three.Group(); // your model, scaled to a radius of 1 about the origin
    return { object: group, light: (toSun) => undefined, dispose: () => undefined };
  },
};
setSatellitePainter(painter);

const space = document.querySelector("chikyu-space")!;
space.ride({ group: "stations", index: 0 }, { view: "follow" });
console.log(space.largeSatellites().map((one) => one.name), space.followNext()?.name);
```

- **The model's axes.** A model has a radius of 1 around its centre. Its long axis (the direction of flight) is +x, its top (the side facing space) +z, and its left +y. The view turns it to the satellite's real direction of flight (`satelliteAxes`) and places its centre on the satellite.
- **Its size.** Its radius on screen is 17% of the view's height at any camera distance (`MODEL_RADIUS_SHARE`, `modelRadius`), but never smaller than its true size, so a camera that comes close sees it at actual size.
- **The Sun.** At every draw, `light(toSun)` receives the unit vector from the satellite to the Sun in the scene's axes (x towards the vernal equinox, y north). The model's rotation is in `object.matrix` (set by the view, with `matrixAutoUpdate` off), so a model that needs the Sun's direction in its own axes can get it from the matrix columns.
  - **A model must not add lights to the scene.** The scene always has one Sun light, which lights the model. three.js compiles a separate program of each lit material for each number and type of lights in a draw, so a model with its own light would change the program of every lit material in the scene (clouds, plain bodies) the first time a ride showed it, and the extra programs would stay until released.
  - A directional, point, spot, hemisphere or area light in a model is switched off when the model is added. While the model is shown, the scene's Sun takes on that light's colour and intensity, aimed at the Sun. Ambient lights are left alone, because they change no program.
  - To keep your look, light your materials with the scene's Sun and ambient light (`MeshLambertMaterial` or `MeshStandardMaterial` do this automatically, with one directional light in the model to set the Sun's colour and intensity). Give a part that should glow its own `emissive`, and move any light aimed at a part into that part's material. Changing your own light in `light(toSun)` is harmless but has no effect.
  - `update({ toSun, ms, radiusPx })` gives the radius in pixels, for a model that wants to fetch a sharper texture.
- **Which satellites.** `has(noradId)` says whether there is a model, by NORAD number (`25544` is the ISS, `48274` Tiangong, `20580` Hubble). `make` may return immediately or return a promise, and `null` means no model. A model for a satellite that is no longer followed is released.
- **Listing and switching.** `space.largeSatellites()` lists the satellites in the current groups that have a model, with names in the page's language. `space.followNext(step = 1)` follows the next one (or with `-1` the previous one), wrapping around, and returns it. `stats.followModel` has the position of the model's centre on screen as of the last draw, or `null` when no model is drawn.
- **The above view.** In the `above` view (`ride(ref, { view: "above" })`) the model is drawn the same way at any height, including 150 km: in the middle of the picture, seen from straight above, nose in the direction of travel. With `tiles` set (see the tiles guide), the ground below uses the finer map at the level needed for that height.
- **Nothing at rest.** The model is part of the picture, so nothing is drawn while the clock is stopped and the view is still. The glide to the next satellite takes a little over a second (a jump with reduced motion).

So that you can see the follow view, the demo draws placeholder models (`demo/station-models.ts`), boxes and cylinders shaped like the ISS, Tiangong and Hubble. They do not show what the real spacecraft look like. You can supply NASA's public domain ISS model, your own model, or one under a licence that your page can pass on.

## North up, the compass and the light

**Which way is up.** In the view above a satellite, the direction of travel is at the top, so the picture turns as the heading changes and you cannot see the real direction: the ISS heading south-east looks the same as heading north-east. `up: "north"` in the options of `ride` (the attribute `ride-up="north"`, the property `rideUp`) puts north at the top instead, so the satellite moves the way it really moves over the ground. `"travel"` is the default and matches the old behaviour. The option applies to the `above` view. `from` and `follow` always have the direction of travel at the top.

```ts no-run
const space = document.querySelector("chikyu-space")!;
// north at the top of the picture, the ISS seen to go the way it really goes over the ground
space.ride({ group: "stations", index: 0 }, { view: "above", up: "north" });
// and back, while riding: the picture turns to the new up in a glide, and a reader who asked for less motion sees it jump
space.rideUp = "travel";
```

- **Near a pole.** Within **3 degrees of a pole**, north-up switches to travel-up, because north swings round too fast to follow there and is undefined at the pole itself. Between 3 and 6 degrees from the pole the two are blended smoothly, so the picture turns without jumping, and beyond 6 degrees it is north up. A satellite in a polar orbit crosses those 12 degrees of arc over the pole in about three minutes. An orbit that never comes within 6 degrees of a pole (the ISS reaches 51.6 degrees) is always north up. `NORTH_UP_POLE_DEG`, `NORTH_UP_BLEND_DEG` and `northUpYaw(position, velocity)` in `/space` expose these values.
- **Dragging.** A drag turns the picture from its current up direction. With `north`, it turns the picture away from north by the angle you drag (a 30 degree drag puts north 30 degrees from the top), and the compass shows where north is. Setting the yaw back to 0 puts north at the top again.
- **Switching during a ride.** Setting `ride-up` turns the picture to the new up direction over 0.8 s (a jump with reduced motion). The ride and clock continue.

**The compass.** In a ride from, following or above a satellite, a small compass shows an arrow pointing north with an **N** beyond its tip, a yellow dot on the rim for the direction of travel, and the heading in words below, such as "Heading SE 128°". It is a few DOM nodes in the element's shadow root, not part of the WebGL picture. It updates only on a draw that changes what it shows by at least half a degree (a whole degree for the words), so a still picture changes nothing. `compass="off"` removes it, `compass="north"` shows the arrow without words, and `--chikyu-compass-colour` and `--chikyu-compass-travel` change its colours. Its text is in English or Japanese to match the page's language.

**Where the compass sits.** By default it is in the top-left corner, 8 pixels in. `compass-place` is `top-left` (default), `top-right`, `bottom-left` or `bottom-right`. `compass-offset` is its distance in pixels from that corner, written `x,y` (`x` from the side, `y` from the top or bottom) or as one number for both. A page with its own card at the top left can move the compass out of the way:

```html
<chikyu-space compass-place="top-right" compass-offset="16,96"></chikyu-space>
```

```ts no-run
const space = document.querySelector("chikyu-space")!;
// the same as the attributes, and read back as the page's own values
space.compassPlace = "bottom-left";
space.compassOffset = { x: 16, y: 96 };
```

- **Live.** Changing either during a ride moves the compass at once, without waiting for a draw. Removing an attribute restores its default.
- **Bad values.** An unknown corner is treated as `top-left`. An offset that is not one or two non-negative numbers (`-4,10`, `16,x`, `1,2,3`) is treated as `8,8`. The two are read separately, so a valid offset is kept when the corner is invalid. `readCompassPlace` and `readCompassOffset` in `/space` do the same parsing.
- **Always inside.** The compass is kept inside the picture: an offset too large for the picture leaves it against the far edge, so it is fully visible even on a narrow phone.

**The heading as numbers.** The element's `rideTrack` property (also `stats.ride.track`) gives the ridden satellite's position and motion as of the last draw: `lat`, `lon`, `heightKm`, `bearingDeg` (the direction of its ground track, in degrees clockwise from north, with the Earth's rotation removed), `ascending` (heading north), `sunlit`, and `northDeg` and `travelDeg` (where north and the direction of travel are in the picture, in degrees clockwise from the top). The element fires `chikyu-ride-track` with the same object when the heading's whole degree, `ascending` or `sunlit` changes, and at no other time. A page can print "heading SE 128°" without any maths of its own, at no cost while the clock is stopped.

**On a server, with no browser.** `groundTrackState(elements, ms)` in `/passes` runs SGP4 and returns the same state for any time. `trackStateOf(position, velocity, ms)` in `/flat` computes it from a position and velocity that you already have, and needs no dependencies:

```js
import { compassPoint } from "@johnmorrisdotca/chikyu-earth/flat";
import { groundTrackState } from "@johnmorrisdotca/chikyu-earth/passes";

// The ISS from one downloaded element set: where it is over the ground, which way it is going and whether the Sun lights it, with no browser and no maths of your own.
const iss = {
  OBJECT_NAME: "ISS (ZARYA)",
  OBJECT_ID: "1998-067A",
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
const state = groundTrackState(iss, Date.UTC(2026, 10, 3, 12));
console.log(`Heading ${compassPoint(state.bearingDeg)} ${Math.round(state.bearingDeg)} degrees, going ${state.ascending ? "north" : "south"}, ${state.sunlit ? "in sunlight" : "in the Earth's shadow"}.`);
```

**In the shadow.** The Earth's shadow is modelled as a **cylinder**: a satellite is in shadow when it is on the night side of the Earth's centre and closer to the Sun-Earth line than the Earth's equatorial radius, 6,378.137 km (`inEarthShadow`, `SHADOW_RADIUS_KM`). The true umbra is a cone that narrows by about 0.26 degrees (the Sun's apparent radius less the Earth's parallax). Where the ISS enters the shadow, its edge is about 11 km inside the cylinder, a difference of a few seconds of orbit. The penumbra (under a minute at that height) is not drawn: a satellite is either lit or not. Tests check the model against the geometry: at 420 km with the Sun in the plane of the orbit, the satellite is in shadow for 38.7% of the orbit (35.6 of 92 minutes), and for the recorded ISS elements the code's share matches `acos(sqrt(1 - (Re/r)^2) / cos beta) / pi` to within about 1 percentage point at four different angles between the Sun and the orbit.

**The orbit on the globe.** On `<chikyu-space>` and `<chikyu-earth-realistic>`, the selected satellite's orbit is drawn **amber where the satellite is in sunlight and blue where it is in the Earth's shadow**. `path-light="off"` (the property `pathLight`) draws it in one colour, and `--chikyu-path-sun` and `--chikyu-path-shadow` change the two colours. They differ in lightness as well as hue, so readers with red-green colour blindness can tell them apart. Width, opacity and dash still come from the `selected` style, and your own paths are not coloured by sunlight.

## Face a direction

During a ride, `space.face("ahead" | "behind" | "left" | "right" | "down" | "up")` turns the camera that way and keeps the zoom. Ahead is the direction of travel and behind is the opposite. Left and right are sideways as you face ahead. Down is straight at the Earth and up is straight away from it. The camera glides there in half a second, or at once with reduced motion. `space.facing` holds that direction until the view is turned or tipped, and `chikyu-ride-face` fires with `{ face }` (`null` when it is cleared).

With the element focused, the keys are W (ahead), S (behind), A (left), D (right), R (up) and F (down). The arrow keys still belong to the view controls, holding a key does not repeat it, and keys typed in a field or editable text are ignored.

When following a planet or the Moon, or in the view above a satellite, you cannot face a direction: `face()` returns `false` and nothing turns. When following a satellite, ahead, behind, left and right look past it in that direction from the ride's distance, along the ground, with the sky at the top. The demo's Face row has these six, and the page address keeps `face=ahead` (or `behind`, `left`, `right`, `down`, `up`).

**Never under the ground.** In every view, facing, drag and glide, the ride camera stays above ground. If it would be lower than 1 km (a satellite that has come down, a camera following one from the far side of the Earth, a facing that would put it below the satellite, or a straight-line glide), it is held at 1 km. A camera looking at a satellite moves in towards it along its line of sight, so the satellite stays in the same place in the picture. Otherwise the camera moves out along the line from the Earth's centre.

## The camera, as numbers

`ridePose` is a pure function that computes where the camera looks, with no browser. This example is for a camera 420 km up, moving along -z and tipped towards the horizon:

```js
import { ridePose } from "@johnmorrisdotca/chikyu-earth/space";

// Where a camera riding along with the ISS looks: 420 km up over the +x axis, going along -z, tipped towards the horizon.
const pose = ridePose({ position: [1.066, 0, 0], velocity: [0, 0, -7.66], look: "horizon", yaw: 0, tilt: 0, zoom: 1 });
console.log(`The horizon is ${pose.earthRadiusDegrees.toFixed(0)} degrees from straight down; the camera looks ${pose.forward.map((n) => n.toFixed(2)).join(", ")}.`);
```

## The budget

A ride animates continuously, so each of these rules is tested (`e2e/ride.gl.ts`):

- Frames follow the motion. Up to 60 times real time, a frame is drawn each time the ridden spacecraft, the camera or the fastest thing in view has moved half a pixel, at least once a second and at most `smooth-fps` (15 by default, 1 to 30), so a ride at real time does not move in one-second steps. Faster than real time, it also draws at least once for each pixel moved, up to 30 times a second, so it can go over `smooth-fps`. Faster than 60 times real time, a frame is drawn as often as the picture moves a pixel, 1 to 30 times a second. At rest (paused, or after a glide), nothing is drawn and no frame is requested.
- With reduced motion, the picture updates once a second and jumps instead of gliding.
- Nothing is drawn when the view is off screen or the tab is hidden, however fast the clock runs.
- A glide lasts about 1.2 seconds by default (or follows the distance with `glide: { minMs, maxMs }`), and its frames are limited to the same rate.
- There is one WebGL context, riding creates no new buffers or textures, everything is freed when the ride stops or the element is removed, and a lost context is restored with the ride.

The numbers are in [docs/ride-along.md](https://github.com/johnmorrisdotca/chikyu-earth/blob/main/docs/ride-along.md).
