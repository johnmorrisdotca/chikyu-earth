---
title: The Earth from space, the planets and meteors
section: how-to
order: 32
description: The realistic Earth, the Sun, Moon and planets, and meteors.
---

## The Earth from space

An optional second look, for a page with room for a real picture: day and night by the real Sun, cities' lights, a sun glint on the sea, a cloud layer and the
atmosphere at the rim, drawn with three.js through kazoku-ui's shared renderer. It is its own entry point, so a page that draws only the line globe pays nothing extra for it.

<p align="center"><img alt="The Earth from space: Asia and the Pacific by day, with clouds and the sun glint" src="../images/realistic-desk.png" width="560"></p>

```html
<script type="module">
  import "@johnmorrisdotca/chikyu-earth/realistic/element";
</script>
<chikyu-earth-realistic center="139.7,35.7" time="2026-06-21T03:00Z" texture-base="/textures/"></chikyu-earth-realistic>
```

Needs the optional peer `three` and the NASA pictures in `dist/textures/`. The package installs `@johnmorrisdotca/kazoku-ui` for the shared renderer and controls. It draws nothing while nothing changes,
at most 30 times a second while it does, in one WebGL context, with textures that grow as you zoom and are freed after. With `tiles="/tiles/"` (a folder of NASA map
tiles, [how](earth-tiles.md)) it loads only the finer tiles in view, so you can zoom in to 40 times and stay sharp. `tiles-finer="gibs"` (off unless set) also asks NASA's imagery service for a daily picture, only closer than those tiles, and the credit line names it while it is on screen. With `speed="86400"` (a day a second; the name `<chikyu-space>` uses) its clock runs on from the date shown and the Sun, the night side and the clouds follow it ([guide](time-and-play.md)). `immersive` fills the window, `camera="space"` holds the camera in the stars so the Earth turns beneath it, and it draws every satellite group at once ([guide](full-screen-and-camera.md)). All of it, the budget and the tests:
[docs/realistic.md](../realistic.md). Enable [Aurora](aurora.md) on either 3D Earth to show the current NOAA SWPC forecast.

## The Sun, the Moon and the planets

`<chikyu-space>` (`@johnmorrisdotca/chikyu-earth/space/element`) places the Earth, the Moon, the Sun, the planets and Pluto (the real ones, with their moons, when [wakusei-planets](https://github.com/johnmorrisdotca/wakusei-planets) is installed: [guide](the-real-planets.md)) where they are at a date and time, with the Moon's phase and the Earth's day side
from the light, a compressed scale you can read (and a true one that shows how empty it is), time that runs forwards or backwards (Play, Pause and Back in the demo, and a `chikyu-timechange` event for a date box to follow: [guide](time-and-play.md)), and a zoom from the Earth to the solar system. Positions are
computed locally in the browser by astronomy-engine (MIT). [docs/space.md](../space.md). The solar system is wakusei-planets' to own, so this view is moving there; this package keeps the Earth and its satellites ([why two packages](two-packages.md)).

<p align="center"><img alt="The solar system on 2 November 2026 in the compressed scale: orbits round the Sun, the planets named" src="../images/space-solar.png" width="420"></p>

## Meteors

`<chikyu-earth-realistic meteors>` and `<chikyu-space meteors>` draw meteors as they look from space: short streaks 80 to 120 km up, only on the dark side and in twilight, more of them under an active shower's radiant, and only while the clock runs. Each streak's place and moment are drawn at random, and the element says so under the picture; how many there are, where they fall, their height and the showers' dates are real. `meteors-strength` (0 to 1, the property `meteorsStrength`; 1 when you say nothing) makes them subtler: fewer streaks and fainter ones, none at 0, with every real figure unchanged. The showers are the International Meteor Organization's working list for 2026 (37 of them), each linked by IAU code to its parent body and checked against the IAU Meteor Data Center's lists, in an entry point of its own with the rate functions, which needs no browser: [guide](meteors.md).

```js
import { activeShowers } from "@johnmorrisdotca/chikyu-earth/meteors";

// The showers active on the night of the Geminids' maximum, strongest first.
for (const { shower, zhr } of activeShowers(Date.UTC(2026, 11, 14, 8))) console.log(`${shower.name}: ${zhr.toFixed(1)} an hour`);
```
