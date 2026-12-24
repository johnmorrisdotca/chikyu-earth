---
title: The date follows the clock, and Play
section: how-to
order: 11
description: "Show the date that the clock of the space view or the realistic Earth has reached, and run it from a date with Play, Pause and Back: the speed, the event and how often it fires, and what the demo keeps in its URL."
---

`<chikyu-space>` has a clock: `time` is the moment shown and `speed` is the number of seconds that pass per real second (`0` stops it, `3600` is an hour a second, `86400` a day a second, and a negative number runs backwards). A page with a date field will want to show the date the clock has reached, and readers will want to start the clock from the date in the field and stop it again. This guide covers the event that reports the date and the controls that the demo provides around it.

## Showing the date as time runs

`<chikyu-space>` fires `chikyu-timechange` with `detail: { time, running }`, where `time` is the moment shown in milliseconds since 1970:

- While the clock runs (`speed` not 0), it fires at most four times a second, however often the picture is drawn, and only while the tab is visible. At real time the clock steps once a minute when nothing in the picture moves faster than the Earth's rotation. With satellites shown or during a ride, it steps each time the fastest object has moved half a pixel (between once and 15 times a second, as described under Frames below). The event fires with a step, at most four times a second.
- When the clock stops (`speed` set to 0), it fires once with `running: false`, so a page can write the date it stopped on into its URL.
- It does not fire for a `time` that the page sets itself, and you can read `time` at any moment for the time shown.

```ts no-run
import "@johnmorrisdotca/chikyu-earth/space/element";

const space = document.querySelector("chikyu-space")!;
const box = document.querySelector<HTMLInputElement>("#when")!;
space.setAttribute("time", "2026-11-02T12:00Z");
space.setAttribute("speed", "86400");
space.addEventListener("chikyu-timechange", (event) => {
  const { time, running } = (event as CustomEvent<{ time: number; running: boolean }>).detail;
  // the box follows the clock, but never while the reader is typing in it
  if (document.activeElement !== box) box.value = new Date(time).toISOString().slice(0, 16);
  if (!running) history.replaceState(null, "", `?time=${new Date(time).toISOString()}`);
});
```

`chikyu-time` is an older event that fires on every step of the clock, up to thirty times a second. It is kept for pages that already listen to it and is not throttled. A page that shows a date should use `chikyu-timechange`.

## The realistic Earth

`<chikyu-earth-realistic>` has the same clock with the same names: `speed` is the number of seconds that pass per real second (`0` stops it, `3600` is an hour a second, `86400` a day a second, a negative number runs backwards), and the clock runs on from the date shown. The sunlight, night side and clouds follow it, and a date field follows through the same `chikyu-timechange` event, with the same rules: at most four times a second while running, only while the tab is visible, and once with `running: false` when it stops.

```ts no-run
import "@johnmorrisdotca/chikyu-earth/realistic/element";

const earth = document.querySelector("chikyu-earth-realistic")!;
earth.setAttribute("time", "2026-11-02T12:00Z");
earth.setAttribute("speed", "86400");
earth.addEventListener("chikyu-timechange", (event) => {
  const { time, running } = (event as CustomEvent<{ time: number; running: boolean }>).detail;
  console.log(new Date(time).toISOString(), running ? "running" : "held");
});
```

- **Old links keep working.** Without `speed`, the clock follows `time` as it always did: `time="now"` (or no `time`) follows the real clock, updating the Sun and clouds every `live-seconds` (a minute by default, at least a second), and a date stays fixed. Setting `speed` runs the clock from the moment shown (from now, when `time` is `now`), `speed="0"` stops it, and removing the attribute goes back to following `time`. Setting the `speed` property sets the attribute.
- **Frames.** At real time and up to 60 times real time, the picture is drawn each time the fastest thing in it has moved half a pixel on screen. That may be the Earth's rotation at the current zoom, a satellite dot (the fastest one in the groups shown, taken from the positions already calculated for interpolation, so it costs nothing per frame) or, in `<chikyu-space>`, the ridden spacecraft and camera during a ride.
  - The rate is at most `smooth-fps` a second (15 by default, 1 to 30; set the attribute or the `smoothFps` property; halved on a small device or a low battery) and, while satellites or a ride are shown, at least once a second.
  - Faster than real time, it also draws at least once for each pixel moved, up to 30 times a second, so it can go over `smooth-fps`.
  - So a whole Earth at real time stays near one or two frames a second, and a zoomed-in or ridden view approaches the limit. With only the Earth turning at real time, it is redrawn every `live-seconds` (a minute by default), or sooner once the rotation has moved half a pixel.
  - Faster than 60 times real time, it is drawn each time the Sun's movement reaches a pixel: at least once and at most 30 times a second.
  - With reduced motion it updates once a second. While the clock runs, SGP4 runs about once a second and positions are interpolated in between. While it is stopped, off screen or in a hidden tab, nothing is drawn and no frame is requested. `element.stats.pace` shows the calculation (`pixelsPerSecond`, `perSecond`, `cap`, `waitMs`).
- While the clock runs, **`time` returns the moment reached**, or `"now"` while it follows the real clock.

## Play, Pause and Back

Above 60 times real time, satellites stay in the picture as short streaks along their orbits instead of disappearing (see [Satellites on the globe](satellites.md)). The demo's Time row is the family's replay bar (kazoku-ui's `<kazoku-replay-bar>`) next to the date field, with the speeds `1 3600 86400 -3600`, as multiples of real time:

- **Play** runs the clock from the date shown, and the date field follows. A date of "now" becomes the current moment, so the clock does not jump to a later "now".
- **Pause** stops the clock and writes the date reached into the URL (`time`). A stopped view draws nothing.
- **Back to the date** returns to the date the reader chose (in the URL, the date field or Now) and holds it.
- Riding along with a body or satellite starts the clock, so the date moves with the ride.

The URL keeps `play=on` (or `play=off`, see below) and `speed` (an hour a second is the default and is omitted), and `time` when the clock stops or the reader leaves the page. With reduced motion, Play stays off even if the URL asks for it.

The Time row is on both the space view and the realistic Earth.

- **A link with no clock settings opens moving**, on both the space view and the realistic Earth: the clock runs from now at an hour a second (`speed` 3600), and the date field follows. Real time would look frozen, so the demo starts at the first speed in the Time row where motion is visible. A reader who prefers reduced motion still gets a still view with Play off, until a different choice is made (`OPEN_MOVING_WITH_REDUCED_MOTION` in `demo/demo.ts`). Nothing is drawn while stopped, off screen or in a hidden tab, and never more than 30 frames a second.
- **A link with clock settings is followed.** `speed=0` and `play=off` open stopped. A date (`time=...`) is shown as given and held until Play. A non-zero speed without `play` runs at that speed, as links made before the replay bar did, and `play=on` runs at the speed in the URL (an hour a second if there is none).
- **A pause stays paused.** It writes the date reached into `time`, so a link made then opens stopped on that date. Going back to a date of "now" on the realistic Earth, or pressing Now while stopped, leaves no date to write, so the URL says `play=off`.
- **The line and thick globes turn by themselves** when the page opens (the view controls' Auto-turn, at the Earth's own rate of one turn per sidereal day), except for a reader who prefers reduced motion.
- Play from `now` starts at the current moment and writes it into `time`, and Back returns to following the real clock if the date was `now`.
