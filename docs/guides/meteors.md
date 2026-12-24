---
title: Meteors seen from space
section: how-to
order: 14
description: Turn on meteors over the realistic Earth, short streaks where meteors burn on the night side, with more during an active shower, or use the shower table and rate functions on their own. What is real and what is illustration.
---

From space a meteor is a brief streak in the thin air above the night side of the Earth. `<chikyu-earth-realistic>` and `<chikyu-space>` can draw them. One attribute turns them on and another makes them subtler. A small entry point has the year's meteor showers and the maths behind the picture, for a page that only wants the numbers.

## Turn them on

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Meteors over the night side</title>
    <script type="module">
      import "https://cdn.jsdelivr.net/npm/@johnmorrisdotca/chikyu-earth/realistic/element/+esm";
    </script>
  </head>
  <body>
    <chikyu-earth-realistic meteors center="-100,30" time="2026-12-14T08:00Z" speed="60" style="width: 420px"></chikyu-earth-realistic>
  </body>
</html>
```

This shows the Geminids' maximum over North America at night, with the clock running a minute a second. In a script the property is a boolean: `earth.meteors = true`. `<chikyu-space meteors>` is the same attribute on the space view, where the streaks fall around the Earth among the satellites. There are none while the Earth's radius on screen is under 40 pixels.

- **Off by default.** Without `meteors`, nothing for meteors is created or drawn.
- **Only while the clock runs.** A stopped clock (`speed="0"`, or a `time` with no `speed`) shows a still picture with no streaks. Streaks appear at real time too: a meteor lasts about half a second whatever the clock's speed.
- **Reduced motion.** For a reader who has asked their device to reduce motion, there are no streaks until the page sets a `speed` after the element is in the page, for example from a Play button.
- **Nothing at rest.** No streak starts and nothing is drawn while the element is off screen or the tab is hidden. All streaks are one draw call, at most 48 at once, and the picture is drawn at most 30 times a second.

## Strength

`meteors-strength`, a number from 0 to 1, sets how subtle the streaks are. It scales both how bright each streak is and how many are drawn. The default is 1, the full look that they have always had.

```html
<chikyu-earth-realistic meteors meteors-strength="0.3" center="-100,30" time="2026-12-14T08:00Z" speed="60" style="width: 420px"></chikyu-earth-realistic>
```

- **0.3** is subtle: about a third as many streaks, each a third as bright. **0.5** is half. **1** is the full look.
- **0 draws none.** The feature stays on: the line under the picture stays, the sky is still computed and `chikyu-meteors` still fires.
- **Only the drawing changes.** The hourly rates, the showers and their `zhr`, as reported by the event and `stats.meteors`, are the real figures at any strength. `stats.meteors.perSecond` is the number of streaks drawn per second, so it falls with the strength, and `stats.meteors.strength` is the strength in use.
- **The line stays.** The streaks are an illustration at any strength, and the line under the picture says so.
- **In a script** the property is a number: `earth.meteorsStrength = 0.3`, which writes the attribute. A number below 0 is treated as 0 and one above 1 as 1. A value that is not a number is treated as 1. `<chikyu-space>` has the same attribute and property.
- `readMeteorStrength(attribute)` and `streaksPerSecond(rate, strength)` in `@johnmorrisdotca/chikyu-earth/meteors` do the same calculations, for a page that wants them on their own:

```js
import { METEOR_STRENGTH_DEFAULT, readMeteorStrength, streaksPerSecond } from "@johnmorrisdotca/chikyu-earth/meteors";

// What a page's `meteors-strength` means: 1 when it says nothing, a number from 0 to 1 as written, and the nearest end outside.
console.log(METEOR_STRENGTH_DEFAULT, readMeteorStrength("0.3"), readMeteorStrength("7"), readMeteorStrength("soft"));

// Streaks drawn a second over a dark view on a night with no shower (8 meteors an hour): 2.5 at the full look, fewer at a low strength, none at 0.
for (const strength of [1, 0.3, 0]) console.log(`strength ${strength}: ${streaksPerSecond(8, strength)} a second`);
```

## What is real, and what is illustration

Real, computed for the time shown:

- **Rates by place.** Each place has an hourly rate: a background of meteors that belong to no shower (somewhat higher on the side of the Earth facing its direction of travel), plus each active shower's rate times the sine of its radiant's height there. So during a shower the streaks cluster on the half of the Earth below the radiant.
- **Only in the dark.** None where the Sun is up, the full rate where the Sun is 6 degrees or more below the horizon, and a fraction in twilight.
- **Direction.** A shower's meteors travel away from its radiant. Others come from any direction.
- **Height and speed.** A streak runs from 110 km down to 85 km, within the 80 to 120 km where meteors glow, at its shower's speed.
- **The showers.** Their dates, maxima, rates, radiants and speeds come from the International Meteor Organization's working list for 2026.

Illustration:

- **Every single streak.** Its position and time are random. Nobody can say where the next meteor will fall.
- **The count.** One streak stands for a great many meteors. A view that is entirely dark gets 2.5 streaks a second on a night with no shower, and during a shower the number grows with the hourly rate raised to the power 0.6. The most is 9 streaks a second. `meteors-strength` (1 by default) multiplies all these figures.
- **Length.** A streak too short to see is lengthened, up to 14 times, to about 34 pixels. One coming straight at the viewer stays a flash.
- **Background rate.** 8 meteors an hour is an assumed round number, and the bias towards the morning side is a simple stand-in for the real daily variation.
- **Each shower's curve.** The list gives the rate at maximum and the first and last days. Rates in between follow the simplest curve through them.

The element says so in a line under the picture, "Meteor streaks are an illustration. How often they appear, and where, how high and when, follow real data.", in English or Japanese to match the page. A page that says this in its own words can remove the line with `meteors-label="off"`.

## The active shower

`chikyu-meteors` fires when the strongest active shower changes, with `detail: { shower, zhr }`. `shower` is `null` when none is active. `stats.meteors` has the counts.

```ts no-run
import "@johnmorrisdotca/chikyu-earth/realistic/element";
import type { MeteorShower } from "@johnmorrisdotca/chikyu-earth/meteors";

const earth = document.querySelector("chikyu-earth-realistic")!;
earth.addEventListener("chikyu-meteors", (event) => {
  const { shower, zhr } = (event as CustomEvent<{ shower: MeteorShower | null; zhr: number }>).detail;
  console.log(shower ? `${shower.name}: about ${zhr.toFixed(0)} an hour under a dark sky with the radiant overhead` : "No shower tonight");
});
earth.meteors = true;
console.log(earth.stats.meteors); // { on, alive, spawned, perSecond, shower, zhr, strength }
```

## The shower table and rate functions

`@johnmorrisdotca/chikyu-earth/meteors` uses no DOM and no three.js, so it runs in a browser, in Node and inside another package.

```js
import { METEOR_SHOWERS, activeShowers, hourlyRateAt, meteorSky, pointBeneath } from "@johnmorrisdotca/chikyu-earth/meteors";

const moment = Date.UTC(2026, 7, 13, 2);
// The showers active on the night of the Perseids' maximum, strongest first.
for (const { shower, zhr } of activeShowers(moment)) console.log(`${shower.name} (${shower.code}): ${zhr.toFixed(1)} an hour`);

// Where the Perseids' radiant stands overhead then, and the rate an ideal watcher in Tokyo would count.
const perseids = METEOR_SHOWERS.find((shower) => shower.code === "PER");
const overhead = pointBeneath(perseids.radiant, moment);
console.log(`Overhead at ${overhead.lat} N, ${overhead.lon.toFixed(0)} E; Tokyo: ${hourlyRateAt(meteorSky(moment), { lon: 139.7, lat: 35.7 }).toFixed(0)} an hour`);
```

- `METEOR_SHOWERS`: the 37 showers, each with its code, IAU number, English and Japanese names, first and last days, maximum (the day in 2026 and the solar longitude, which holds in any year), radiant, speed, population index, rate at maximum (`null` where the list calls it variable) and parent body where the IAU Meteor Data Center names one.
- `showerRate(shower, ms)` and `activeShowers(ms)`: how strong a shower is at a given time.
- `pointBeneath(radiant, ms)` and `apexPoint(ms)`: the place on Earth where a point in the sky, or the direction of the Earth's motion, is overhead.
- `meteorSky(ms)` and `hourlyRateAt(sky, place)`: the hourly rate for an ideal observer at a place.
- `darkness(place, sun)`, `streaksPerSecond(rate, strength)` and `streakPath(place, radiant)`: what the layer draws from.

## Parent bodies and the IAU's lists

Each shower is linked to the comet or asteroid that its meteors come from, by the shower's IAU code and the body's designation. The same entry point has the links and the check of the table against the IAU Meteor Data Center's lists:

```js
import { METEOR_LINKS, parentBodyOf, showerSource, showersOfParent } from "@johnmorrisdotca/chikyu-earth/meteors";

// The Perseids' parent body, found by the shower's IAU code, and every shower that comes from comet Halley.
console.log(parentBodyOf("PER")?.designation, showersOfParent("1P/Halley").map((shower) => shower.name).join(", "));

// Where one row's figures come from.
console.log(showerSource(METEOR_LINKS.find((link) => link.code === "LYR")));
```

- `METEOR_LINKS`: for each shower, its IAU name, whether the Data Center lists it as `established` or only on its working list, its parent body (`designation` and `kind`), the Data Center solution that its radiant and speed agree with, and whether the radiant and the speed each come from the IMO table or the Data Center.
- `parentBodyOf(code)` returns a shower's parent body (`null` where the Data Center names none), and `showersOfParent(designation)` finds a body's showers by its designation, number (`2P`) or name (`Encke`).
- `showerSource(link)` describes in a sentence where a row's figures come from.
- **What was checked.** Each radiant and speed was compared with the Data Center's solutions based on 100 meteors or more whose mean solar longitude is within 3 degrees of the maximum, with the radiant adjusted by the solution's own daily motion. Both are kept when they are within 2 degrees and 2 km/s of such a solution. Three rows differed by more than the Data Center's own solutions differ from each other, and use its figures: the April Lyrids' speed (47 km/s, not 49), the alpha-Monocerotids' speed (62, not 65) and the eta-Eridanids' radiant (right ascension 42, declination -13). The Data Center gives no maximum dates or rates, so those come from the IMO. Four established showers have no qualifying solution and keep the IMO's figures.
- **Data Center names.** It calls the Draconids the October Draconids, the Monocerotids the December Monocerotids (`iauName`) and the IMO's Puppid-Velids (IAU 301) the gamma-Puppids. Three showers (the alpha-Centaurids, the September Lyncids and the gamma-Puppids) are only on its working list. Cite it as Jenniskens and others (2020, Planetary and Space Science 182, 104821) and Jopek and Kanuchova (2017, Planetary and Space Science 143, 3-6), as its data files ask.

## Limits

- The maximum dates in the table are for 2026. In another year a maximum can fall a day either side. The rate functions use the Sun's longitude, so they still get the hour right.
- The Antihelion Source, a broad area of weak activity with no fixed radiant, is not in the table.
- A shower that the list calls variable (such as the June Bootids) gets no meteors, because nobody knows its rate in advance.
- Outbursts and storms predicted for particular years are not included.
- The realistic Earth and the space view draw meteors. The line-drawn globe does not.
