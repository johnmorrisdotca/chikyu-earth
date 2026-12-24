---
title: The Earth from space, the planets and meteors
section: how-to
order: 32
description: The realistic Earth, the Sun, Moon and planets, and meteors.
---

## The Earth from space

This is an optional second look for a page with room for a real picture: day and night by the real Sun, city lights, sun glint on the sea, a cloud layer and the atmosphere at the rim, drawn with three.js through kazoku-ui's shared renderer. It has its own entry point, so a page that draws only the line globe pays nothing extra for it.

<p align="center"><img alt="The Earth from space: Asia and the Pacific by day, with clouds and the sun glint" src="../images/realistic-desk.png" width="560"></p>

```html
<script type="module">
  import "@johnmorrisdotca/chikyu-earth/realistic/element";
</script>
<chikyu-earth-realistic center="139.7,35.7" time="2026-06-21T03:00Z" texture-base="/textures/"></chikyu-earth-realistic>
```

It needs the optional peer `three` and the NASA pictures in `dist/textures/`. The package installs `@johnmorrisdotca/kazoku-ui` for the shared renderer and controls. It draws nothing while nothing changes, and at most 30 times a second while something does, in one WebGL context, with textures that grow as you zoom and are freed afterwards.

- `tiles="/tiles/"` (a folder of NASA map tiles, see [how](earth-tiles.md)) loads only the finer tiles in view, so you can zoom in 40 times and stay sharp.
- `tiles-finer="gibs"` (off unless set) also asks NASA's imagery service for a daily picture, only when you are closer than those tiles reach, and the credit line names it while it is on screen.
- `speed="86400"` (a day a second; `<chikyu-space>` uses the same name) runs the clock on from the date shown, and the Sun, the night side and the clouds follow it ([guide](time-and-play.md)).
- `immersive` fills the window, `camera="space"` keeps the camera fixed against the stars so that the Earth turns beneath it, and it can draw every satellite group you give it at once ([guide](full-screen-and-camera.md)).

[docs/realistic.md](../realistic.md) covers all of this, with the budget and the tests. Enable [Aurora](aurora.md) on either 3D Earth to show the current NOAA SWPC forecast.

## The Sun, the Moon and the planets

`<chikyu-space>` (`@johnmorrisdotca/chikyu-earth/space/element`) places the Earth, the Moon, the Sun, the planets and Pluto where they are at a date and time (the real ones, with their moons, when [wakusei-planets](https://github.com/johnmorrisdotca/wakusei-planets) is installed: [guide](the-real-planets.md)). It shows the Moon's phase and the Earth's day side from the light. You can use a compressed, readable scale or a true one that shows how empty space is, run time forwards or backwards (Play, Pause and Back in the demo, and a `chikyu-timechange` event for a date box to follow: [guide](time-and-play.md)) and zoom from the Earth to the whole solar system. astronomy-engine (MIT) computes positions locally in the browser. See [docs/space.md](../space.md). The solar system belongs to wakusei-planets, so this view is moving there, and this package keeps the Earth and its satellites ([why two packages](two-packages.md)).

<p align="center"><img alt="The solar system on 2 November 2026 in the compressed scale: orbits round the Sun, the planets named" src="../images/space-solar.png" width="420"></p>

## Meteors

`<chikyu-earth-realistic meteors>` and `<chikyu-space meteors>` draw meteors as they look from space: short streaks 80 to 120 km up, only on the dark side and in twilight, with more of them under an active shower's radiant, and only while the clock runs. Each streak's place and time are random, and the element says so under the picture. The number of meteors, where they fall, their height and the showers' dates are real. `meteors-strength` (0 to 1, the property `meteorsStrength`, default 1) makes them subtler, with fewer and fainter streaks and none at 0. The real figures do not change. The showers are the International Meteor Organization's working list for 2026 (37 of them), each linked by IAU code to its parent body and checked against the IAU Meteor Data Center's lists. They have their own entry point with the rate functions, which needs no browser. See the [guide](meteors.md).

```js
import { activeShowers } from "@johnmorrisdotca/chikyu-earth/meteors";

// The showers active on the night of the Geminids' maximum, strongest first.
for (const { shower, zhr } of activeShowers(Date.UTC(2026, 11, 14, 8))) console.log(`${shower.name}: ${zhr.toFixed(1)} an hour`);
```
