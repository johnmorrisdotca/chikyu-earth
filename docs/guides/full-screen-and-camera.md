---
title: Full screen, the camera in the stars and every satellite
section: how-to
order: 9
description: Fill the window with the realistic Earth, hold the camera among the stars so that the Earth turns beneath it with the day and night line where the real Sun puts it, and show every satellite group at once within the frame budget.
---

`<chikyu-earth-realistic>` is the Earth from space. This guide covers three things for a page where it fills the window: full-screen mode, how the camera is held and drawing satellites on it. All three are optional and cost nothing until you use them. The demo's `fullscreen.html` does all of it in 150 lines (`demo/fullscreen.ts`).

## Full screen: `immersive`

```html
<style>
  chikyu-earth-realistic { position: fixed; inset: 0; width: 100%; height: 100%; }
  body { margin: 0; background: #04060c; }
</style>
<chikyu-earth-realistic immersive camera="space" texture-base="/textures/"></chikyu-earth-realistic>
```

- The element fills a box of any shape. The Earth and its glow fit the shorter side, so the glow is never cut off at Fit, on a wide screen or a narrow phone.
- The mouse wheel alone zooms instead of scrolling the page. A drag anywhere on the element turns the view, including a one-finger drag on a touch screen, which therefore does not scroll. Ctrl, Command or Alt with the wheel, pinch, keys and the other controls work as usual (they come from kazoku-ui). The only thing `immersive` gives up is panning with the wheel.
- Without `immersive` nothing changes: the element is square, the wheel alone scrolls the page at Fit, and a drag inside the square turns the view.
- Add a `<kazoku-view-controls for="...">` for a control bar, and pass the bar's `kazoku-viewchange` to `setView`, as the demo does. Wheel zoom goes to whichever control has the view, so the bar's limits and readout stay consistent.

The demo page also keeps the family's other defaults: its clock starts running from now (`speed="3600"`, an hour a second), a reader who prefers reduced motion gets a still view with Play ready, and the time shown is the device's own.

## The camera: `space` (the default), `ground` or `sun`

The `camera` attribute (and property) sets how the camera is held. `center` is where it looks.

| `camera` | The camera is held | What you see |
|---|---|---|
| `space` (default) | among the stars, looking at where `center` is when the camera is set | the Earth turns beneath the camera as the clock runs, 360 degrees in 23 hours 56 minutes; the day and night line is where the Sun really is, and moves a degree a day |
| `ground` | above the place on the ground named by `center` | the Earth stays still and the clock moves the light and night side across it |
| `sun` | on the Sun's side: `center` is the longitude and latitude relative to the point where the Sun is overhead (`0,0` faces noon) | the day and night line stays in place on screen while the Earth turns beneath it |

The camera among the stars is set when the element opens and again when `time` or `center` is set, so a page that jumps to another date looks at `center` as it is on that date. A drag turns the view from the camera's position, and Centre restores it.

```ts no-run
import "@johnmorrisdotca/chikyu-earth/realistic/element";
import type { ChikyuEarthRealistic } from "@johnmorrisdotca/chikyu-earth/realistic/element";

const earth = document.querySelector<ChikyuEarthRealistic>("chikyu-earth-realistic")!;
earth.setAttribute("center", "139.7,35.7");
earth.camera = "space";
earth.speed = 3600;
console.log(earth.camera);
```

`cameraCentre` and `greenwichSidereal` (from `@johnmorrisdotca/chikyu-earth/realistic`) are the pure functions behind it: how far the Earth has turned against the stars at a given moment, and the point the camera looks at.

In every mode the light follows the real Sun at the real time: only the camera moves. The clouds are a single snapshot, not a forecast, so they stay as in the picture and turn with the Earth. `cloud-drift="1.5"` makes them drift east by that many degrees an hour, to look alive; it says nothing about the weather.

**The space view full screen.** `<chikyu-space immersive>` works the same way: it fills a box of any shape, the Earth and its glow fit the shorter side, the wheel alone zooms and a drag anywhere turns the view around the Earth. You can zoom out past the Moon to the Sun and planets (to a millionth of Fit) and back in to 2.5 times, so a reader can wheel out to the Moon and back. Give a control bar the element's own range (`zoom-min="0.000001" zoom-max="2.5"`). The demo's `fullscreen.html?look=space` is such a page, with pictures of the planets (see the real planets guide) and their credit under the title. The canvas is the window's size in CSS pixels, and the shared renderer lowers the pixel ratio so that it never exceeds 6 million pixels or 4096 a side, even on a 5K screen.

`<chikyu-space>` takes the same `camera` attribute (before 0.24 it was always `ground`). It also has `earth-size` (the share of the shorter side filled by the Earth's disc at Fit, 0.9 by default so that the glow is never cut off) and `earth-x` and `earth-y` (where the Earth's centre is in the view; 0.5 and 0.5 is the middle). Both elements fill boxes of any shape, so the demo's panel, Wide mode and the embed frame draw edge to edge, with no square inside.

## A share of the Earth's turn: `follow`

`follow` on `<chikyu-space>` is a number from 0 to 1. With 0, the default, the view stays fixed to the stars and the Earth turns beneath the camera, as with `camera="space"`, so a page that does not set it is unaffected. With 1 the view turns with the Earth, so the longitude in the middle of the view stays the same. A value in between takes that share of the rotation. It follows the clock, whether fast, reversed or paused (at speed 0 the view does not turn).

Changing `follow` does not make the longitude in the middle jump. `follow-ease` is the duration of the change in seconds: 0.4 by default, so that the change can be seen, or 0 for none. With reduced motion the change is immediate. Your page no longer needs to add a share of the Earth's rotation to the yaw each frame. Nothing is drawn while the clock is stopped and `follow` is not changing.

```ts no-run
import "@johnmorrisdotca/chikyu-earth/space/element";

const space = document.querySelector("chikyu-space")!;
space.follow = 1;
space.followEase = 0;
console.log(space.centreLongitude, space.shownTime);
```

## How the Earth looks

The realistic Earth is shaded from the NASA pictures that are already in the package (Blue Marble, Black Marble, the cloud map and the water mask; see `NOTICE.md`), with no other data:

- **The atmosphere.** Single scattering through a shell 100 km thick is computed for each pixel in the shader, on the realistic Earth and in the space view. Rayleigh scattering gives the blue haze that thickens towards the limb on the day side, and Mie scattering the glow towards the Sun. Along the day and night line the sunlight has taken a long, low path, so there is a reddened band, and from the night side, looking towards the Sun, a thin bright ring shows around the dark Earth. None of this is painted on: it comes out of the calculation. The surface underneath is dimmed by what the air removes from the light.
  - `air="full"` takes 12 samples along the view ray and 4 towards the Sun at each. `air="light"`, the default on a small or slow device (4 cores or fewer, 4 GB of memory or less, or a touch screen with no mouse), takes 6 and 2. The samples are concentrated where the air is dense, so neither shows banding. There is no cost at rest: nothing is drawn while the clock is stopped, and never more than 30 frames a second.
  - **Drawn thicker so that you can see it.** The real shell is 100 km thick on a globe 12,742 km across, which at whole-Earth zoom is a line a pixel or two wide, and thinner on a phone. So by default the elements draw it 3 times as thick. `air-thickness="3"` is the default, `air-thickness="1"` is the true thickness, and any value from 1 to 5 is allowed. Only the height changes: the same air is spread over the thicker shell, so it scatters the same light in the same colours, and the glow at the limb is three times as wide. Above 1, each element says so in a line under the picture, "The air is drawn 3 times its real thickness so it can be seen." (`air-label="off"` removes the line, for a page that writes it itself, as the demo's full-screen page does). In the demo, "True air thickness" draws it at its real thickness.
- **The terminator.** The sunlight reddens as the Sun gets low, with a warm band on the lit side and a blue hour beyond the line.
- **The ocean.** A clearer blue, with a hard glint below the Sun, a broad sheen around it and the sky reflected at grazing angles. Clouds hide the glint.
- **Clouds** cast shadows on the ground, longer as the Sun gets low.
- **Night.** City lights are warm and softly spread, and clouds dim them.

`light="lit"` and `light="boost"` work as before. Changing `light` to or from `lit` is a short cross-fade (300 ms: the night lights go out and, in the realistic view, the light turns to the camera's side, over a few frames, after which nothing more is drawn). With reduced motion it switches at once. `stats.lightFade` reports `{ mix, fading }`, where `mix` is 0 for the true light and 1 for `lit`.

## Every satellite group at once

The realistic Earth draws satellites with the same calls as the space view: create a group with `createSatellites` from elements your page has fetched (see the satellites guide for sources) and pass it to `setSatellites`.

```ts no-run
import { createSatellites } from "@johnmorrisdotca/chikyu-earth/satellites";
import type { ChikyuEarthRealistic } from "@johnmorrisdotca/chikyu-earth/realistic/element";

const earth = document.querySelector<ChikyuEarthRealistic>("chikyu-earth-realistic")!;
const sets = await fetch("elements/starlink.json").then((response) => response.json());
earth.setSatellites("starlink", createSatellites(sets), { color: "#7fd4ff", size: 2.5 });
earth.addEventListener("chikyu-satellite-click", (event) => {
  console.log((event as CustomEvent).detail.info?.name);
});
```

- **One draw call per group**, however many satellites it has, so every group in the catalogue can be shown at once (the demo's "All satellites": about 4,000 satellites in 14 groups).
- **The frame budget.** At most 30 draws a second (fewer on a small device or a low battery). Up to 60 times real time, a frame is drawn when the fastest dot has moved half a pixel, at most `smooth-fps` (15 by default) and at least once a second while satellites are shown. Faster than real time, it also draws at least once for each pixel moved, up to 30 times a second, so it can go over `smooth-fps`. SGP4 runs about once a second of clock time, with positions interpolated in between. Nothing is drawn while the clock is stopped or the element is off screen, and the page uses one WebGL context. Above `MAX_SATELLITE_SPEED` each satellite is drawn as a short streak along its orbit instead of a blurred interpolation. `element.stats.satellites` reports how many were placed, how many streaks, the time of the newest element set and how long a draw spent on them.
- **Behind the Earth.** A satellite behind the Earth is hidden by it, and cannot be pressed.
- `showSatellites(group, on)`, `satelliteGroups`, `selectSatellite(ref)` (with a ring and its orbit), `selectedSatellite`, `satelliteInfo(ref)` and the `chikyu-satellite-click` event work as on the space view.
- Elements go stale, as the satellites guide explains: satellites whose elements are more than 14 days from the time shown are dimmer.
- Your `three` build must export `Points`, and `LineSegments` for the streaks above `MAX_SATELLITE_SPEED` (the demo's `three-subset.ts` lists the parts needed). Without `Points` no satellites are drawn and `chikyu-satellites-unavailable` fires. Without `LineSegments` they are drawn only as dots above 60 times real time, with one console warning.

The demo's Satellites row is also on the realistic look, and `fullscreen.html?sats=all` shows every group on the full-screen dark view.
