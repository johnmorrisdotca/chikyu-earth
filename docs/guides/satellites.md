---
title: Satellites on the globe
section: how-to
order: 8
description: Show the ISS, the space stations or thousands of Starlink satellites on the space view from orbital elements that your page supplies, with the rules for getting them and the performance budget.
---

`<chikyu-space>` can draw satellites and their orbits at the positions SGP4 calculates for the date and time shown, and show details of the one a reader presses. This is optional and costs nothing unless you import it.

**The package fetches nothing and includes no orbital data.** Your page gets the orbital elements and passes them in. Your page therefore decides whom to ask for data, how often, and what to credit.

## Install

```sh
npm install @johnmorrisdotca/chikyu-earth three @johnmorrisdotca/kazoku-ui astronomy-engine satellite.js
```

`three`, `astronomy-engine` and `satellite.js` ([MIT](https://github.com/shashwatak/satellite-js); use version 6, which is plain JavaScript of 10 KB gzipped) are optional peers: only the space view and `/satellites` use them. `@johnmorrisdotca/kazoku-ui` is installed with the package.

## Getting orbital elements

The format is the "GP" JSON that [CelesTrak](https://celestrak.org) serves, with one object for each satellite (`ElementSet` lists the fields that are read). Read CelesTrak's [usage policy](https://celestrak.org/usage-policy.php) before you fetch, and credit CelesTrak on your page. In short, as of 3 November 2026:

- The data changes at most every two hours. Request a list once per update, not once per visitor: fetch on a schedule or on your server, cache the response, and serve your copy.
- Stop on any response other than 200. More than 50 errors in two hours gets your address blocked by CelesTrak's firewall.
- A group such as Starlink is a subset of the full list: fetch one or the other, not both.
- [Space-Track](https://www.space-track.org) serves the same elements to approved accounts. It requires a login, which a page cannot store. Its user agreement allows basic data (TLEs and OMMs) to be redistributed with a citation. The demo site's scheduled build uses it as a second source when CelesTrak has not updated a group, and credits it ("Data from Space-Track.org (USSPACECOM)"). [SatNOGS DB](https://db.satnogs.org) has an open licence (CC BY-SA 4.0) but sends no cross-origin header, so a browser cannot request it directly.
- [docs/satellite-sources.md](https://github.com/johnmorrisdotca/chikyu-earth/blob/main/docs/satellite-sources.md) quotes every source's terms and says where each source's data may be used: in your visitor's browser, in a snapshot on your site, or in a package.

Elements go stale: SGP4's error grows by a few kilometres a day. A satellite whose elements are more than 14 days from the time shown (`dimAfterDays`) is still placed, but it is listed in `group.dimmed` and drawn dimmer. One more than 30 days away (`maxAgeDays`) is left out. `info(index, ms).ageDays` tells you how old the elements are. The demo site's scheduled build refreshes its files from 13 of CelesTrak's lists and 5 single satellites every six hours (with every fifth Starlink satellite), and the page credits the source. The page also shows when the files were downloaded, each satellite's age, and why a dim satellite is dim. Nothing runs when someone visits: the browser reads static files.

## Show them

The page, with the space view:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Satellites on the Earth from space</title>
  </head>
  <body>
    <chikyu-space center="-100,40" time="2026-11-02T12:00Z" speed="0" texture-base="/textures/" style="width: 420px"></chikyu-space>
    <script type="module" src="./main.ts"></script>
  </body>
</html>
```

Then its script. `createSatellites` starts SGP4 for each element set and lists any it could not use in `refused`. `setSatellites` adds the group to the view:

```ts no-run
import "@johnmorrisdotca/chikyu-earth/space/element";
import { createSatellites, type ElementSet } from "@johnmorrisdotca/chikyu-earth/satellites";

// Your page gets the elements (CelesTrak's JSON, within its usage policy) and passes them in; this is one downloaded element set.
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
space.setSatellites("stations", createSatellites([iss]), { color: "#ffd54f", size: 6, orbits: true });
space.addEventListener("chikyu-satellite-click", (event) => console.log((event as CustomEvent).detail.info?.name));
```

A group is **one draw call**, however many satellites it has. Name each group (`"stations"`, `"starlink"`). `showSatellites(name, false)` hides a group, and `setSatellites(name, null)` removes it and frees its memory. `orbits: true` draws every orbit of a group of 40 or fewer.

## One group at a time

`focusSatelliteGroup(name, options)` on `<chikyu-space>` and `<chikyu-earth-realistic>` focuses on one group that was added with `setSatellites`. `options.others` controls the other groups:

| `options.others` | The other groups are |
| --- | --- |
| `"dim"` (default) | still drawn, but dimmed in the same way as an old element set |
| `"hide"` | not drawn |

With `options.frame` (true by default), the camera zooms out, using the view's own zoom, until the group's orbits fit. The distance is the group's greatest apogee, calculated from each satellite's mean motion and eccentricity (one revolution a day is 6.62 Earth radii). It stops at 8 Earth radii, so that one satellite with a very high orbit does not shrink the Earth. `frame: false` leaves the camera where it is.

Passing `null` restores each group to shown or hidden, as it was before, and moves the camera back if the focus had moved it. Focusing ends a ride, because the camera has to look at the Earth to see the whole group. Clearing the focus restores the zoom but does not restart the ride.

`focusedSatelliteGroup` is the group's name, or `null`. Each entry in `satelliteGroups` has `count`, plus `emphasis` (`"focus"`, `"dim"`, `"hidden"` or `"plain"`) and `placed` (how many of that group's satellites the last draw placed). Focusing a group that has not been set does not throw: the call returns `{ ok: false, reason: "not-set" }` and changes nothing. On success it returns `{ ok: true, group, count }`. When the focus changes, the view fires `chikyu-satellite-focus` with `{ group, count }`.

The focused group is drawn even if `showSatellites` had hidden it, and focusing never dims it (a satellite with old elements is still dimmed, as usual). Dimming has no extra cost, because it uses the dim value that each dot already has. Nothing is drawn while the view is still.

```ts no-run
import "@johnmorrisdotca/chikyu-earth/space/element";

const space = document.querySelector("chikyu-space")!;
space.addEventListener("chikyu-satellite-focus", (event) => console.log((event as CustomEvent).detail.group, (event as CustomEvent).detail.count));
const answer = space.focusSatelliteGroup("gps", { others: "dim" });
console.log(answer.ok, space.focusedSatelliteGroup);
space.focusSatelliteGroup(null);
```

## Ring and name a whole group

`space.labelSatellites("stations")` rings every member of a group and writes each name beside its ring. It is meant for a small group such as the stations. Names are in the page's language (`ISS`, `Tiangong` or `天宮`, `Hubble` or `ハッブル`). Other satellites use the name in their elements, unless `space.satelliteNames` sets one (`{ 25544: "Space Station" }`).

The names are laid out after the names from `places`, and never overlap them, a body's name or each other. Each goes to the right of its ring if it fits there, otherwise left, above or below. If there is no free position, it is left out. Only satellites that are in the picture and not behind the Earth are ringed, at most 80 across all groups. Nothing is drawn while the view is still. `space.labelSatellites("stations", false)` turns the labels off, and `space.labelledSatellites` lists the labelled groups.

`space.placeSatellite({ group: "stations", index })` returns a satellite's position on screen as of the last draw: `{ x, y, visible, heightKm, edge, behind, occluded }`, in CSS pixels from the top left of the view. It returns `null` only when the group is not shown or the satellite cannot be placed.

| Field | Meaning |
| --- | --- |
| `x`, `y` | The position. It may be outside the box. |
| `visible` | The satellite is inside the box, in front of the camera and not behind the Earth. |
| `edge` | `"top"`, `"right"`, `"bottom"` or `"left"` when the position is beyond that side of the picture, `null` when it is inside. |
| `behind` | The satellite is behind the camera. |
| `occluded` | The Earth hides it: the line of sight from the camera hits the globe before the satellite. It is false for a satellite in front of the globe, at the limb (where the line only grazes the globe), or only behind the camera. |

These values use the view's own camera maths and occlusion test, so a page that draws its own rings, or an edge marker for a satellite outside the picture, does not need to repeat them.

While a satellite is `occluded`, the package draws its name (stations included) at 45% opacity with no ring, and restores it when the satellite reappears. `dim-occluded="off"` (the property `dimOccluded`, which is on when the attribute is absent) hides those names instead. The view fires `chikyu-satellite-visibility` with `detail: { ref, visible }` when a ringed satellite comes into view or leaves it, not on every frame. Here `visible` also means "in the picture and not hidden", so a dimmed name does not count as in view.

`space.ringSatellites(refs)` rings and names the satellites you pass, and remembers the list. A satellite that is outside the picture is not ringed yet. Its ring appears on the first later draw in which it is in the picture (after the view turns or zooms). Nothing is drawn while the view is still just to wait for it.

```ts no-run
import "@johnmorrisdotca/chikyu-earth/space/element";

const space = document.querySelector("chikyu-space")!;
space.labelSatellites("stations");
space.addEventListener("chikyu-satellite-visibility", (event) => console.log((event as CustomEvent).detail.ref.index, (event as CustomEvent).detail.visible));
console.log(space.placeSatellite({ group: "stations", index: 0 })); // { x, y, visible, heightKm } or null
```

## Choosing one

Pressing a satellite fires `chikyu-satellite-click` with `{ group, index, info }`. A drag that turns the view does not count, and neither does a satellite behind the Earth. `info` has the name, NORAD number, age of the elements, height, speed and period. It also has `ownerCountry`, the owner's country as an ISO 3166-1 alpha-2 code (`CN`, `US`, `PK`), when the elements include an owner code (`COUNTRY_CODE` or `OWNER`) and that owner is a single country. The field is omitted for an organisation (ESA, the ISS, Intelsat, SES), several countries, an unknown owner, or a code that the list does not map to one country (including `CIS`, the former Soviet registration). `ownerCountry(code)` and `OWNER_COUNTRIES` give the same answer for any code. The package draws no flag.

`selectSatellite({ group, index })` selects a satellite from code (with a ring, its orbit and its name), and `satelliteInfo(ref)` returns its details. Use these two for a search box or a list of names, so that keyboard users can select a satellite too.

## The orbit under the pointer

When the pointer rests on a satellite, its name is shown and its orbit is drawn faintly. The faint orbit has about a third of the brightness of a selected satellite's orbit and is 1 px wide (the selected orbit is 2 px), so the two are easy to tell apart. It fades out shortly after the pointer leaves, or disappears at once if the reader has asked for reduced motion. Only one faint orbit is shown at a time. Touch has no hover, so it draws nothing new.

`hover-path` is on by default where satellites are shown and `names-on-hover` is on. `hover-path="off"` turns the faint orbit off. `names-on-hover="off"` turns off the name, and also the faint orbit unless `hover-path` is set explicitly. Set the colour and opacity with `--chikyu-hover-path` and `--chikyu-hover-path-opacity` on the element. The path is calculated once from the elements already loaded, and nothing is drawn while the pointer is still and not over a satellite.

## Your own paths

A page can draw its own choice of orbits: a reader's favourite satellites, a search result, or the satellite under the pointer. Each path gets a style from a small table. The package draws **all of them in one draw call**, and nothing while the view is still.

- **`setPaths(list)`** (the property `paths`) takes up to 16 paths as `{ id, style }`. `id` is a NORAD catalogue number or `group:index` (`stations:0`). `style` is the name of a style, or a partial style `{ color, width, opacity, dash }`. A longer list keeps only its last 16, the most recent, and `stats.paths.dropped` counts the rest. An id that matches no satellite is skipped (`stats.paths.unresolved`). `[]` removes all paths.
- **`setPathStyles(table)`** changes styles by name (the property `pathStyles` is the whole table in use). The built-in styles differ in width and dash as well as colour, so you can tell them apart without colour:

  | Style | Look |
  | --- | --- |
  | `selected` | white, 2 px, solid |
  | `hovered` | white, 1.5 px, long dashes |
  | `favourite` | amber, 1.75 px, short dashes |
  | `path` | white, 1.5 px, solid (used when a path names no style) |

  Your entry is merged over the built-in one of the same name, and `null` removes it. A style is `{ color, width, opacity, dash }`: any CSS colour, a width of 0.5 to 8 CSS pixels, an opacity of 0 to 1, and `[dash, gap]` in CSS pixels or `null` for a solid line. Dashes are measured along the orbit at the Earth's drawn size, so they grow and shrink with the Earth.
- **`selected-path="off"`** (the property `selectedPath`) stops the package from drawing the selected satellite's orbit. The ring and name remain, and a ride still follows the satellite. When the line is drawn, it uses the `selected` style, so to change only its colour or width, edit that entry and leave the attribute alone. The selected orbit is now 2 px wide, as the `selected` style says. It used to be 1 px.
- **`path-light`** (the property `pathLight`, on unless `off`) draws the selected satellite's orbit **amber where the satellite is in sunlight and blue where it is in the Earth's shadow**, with the width, opacity and dash of the `selected` style. The white in that style is then not used. `path-light="off"` draws the orbit in one colour again. `--chikyu-path-sun` and `--chikyu-path-shadow` change the two colours. The shadow is modelled as a cylinder behind the Earth (see [Riding along](ride-along.md)). Your own paths from `setPaths` are not coloured by sunlight.
- In a ride from a satellite, that satellite's orbit is also drawn in the `selected` style (unless `selected-path="off"`). The line fades in from the camera, reaching full strength `RIDE_PATH_FADE_KM` along the path (300 km, exported from `@johnmorrisdotca/chikyu-earth/space`), so that it does not cut across the picture as a hard line. During the ride, the satellite's own line in a group that draws orbits is hidden, because this path replaces it. So are the lines of objects on the same orbit, such as the modules of the ISS. With `selected-path="off"` the ridden satellite has no line at all. The group's other lines stay, and all of them return when the ride ends. `stats.satellites.orbitLines` is the number of group orbit lines drawn now.

### Which path is under the pointer

`path-hit` (the property `pathHit`) is how close the pointer must be to a path, in CSS pixels: 0 to 40, default 8. `off` or 0 turns hit testing off. Touch has twice that reach, and at least 16. Hit testing covers your paths and the selected satellite's orbit, but never the part of an orbit that the Earth hides. In a ride it is off unless the attribute is set.

- `chikyu-path-hover` fires when the mouse moves onto a path, moves to another one, or leaves (`detail` is then `null`). Touch does not fire it, because touch has no hover.
- `chikyu-path-click` fires for a press or tap that is not a drag. Both events have `detail: { id, ref, style, x, y, distancePx, pointer }`. `id` is the id you gave. `ref` is the satellite as `{ group, index }`, the same as in `chikyu-satellite-click`, so you need no lookup. `style` is the style's name (`custom` for a style given in `setPaths`). `x` and `y` are the nearest point on the path, in CSS pixels in the element. `pointer` is `mouse`, `pen` or `touch`.
- `pathAt(x, y, radiusPx?)` does the same test for a point you give it, and returns `null` when no path is within reach.
- **A press has one target.** `path-priority` (the property `pathPriority`) decides which:

  | `path-priority` | Order |
  | --- | --- |
  | `dots` (default) | a satellite's dot (`chikyu-satellite-click`), then a path (`chikyu-path-click`), then the sky (`chikyu-sky-pick`) |
  | `paths` | the dot of a satellite that is on one of your listed paths, or is selected or ridden; then a path; then any other dot; then the sky |

  With `dots`, a press on a path that runs under a dot goes to the dot, so on a crowded low orbit with thousands of dots a path may be impossible to press. Hovering follows the same order. In both modes, a press that hits a dot or a path is not passed to the star under it.

`stats.paths` reports what is drawn: `{ requested, drawn, dropped, unresolved, selectedDrawn, draws, hover, hits }`. `draws` is 0 or 1, never more, because your paths and the selected orbit share one draw call. Here is an example, starting with the page:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Orbit paths on the Earth from space</title>
  </head>
  <body>
    <chikyu-space center="-100,40" time="2026-11-02T12:00Z" speed="0" texture-base="/textures/" style="width: 420px"></chikyu-space>
    <script type="module" src="./main.ts"></script>
  </body>
</html>
```

Then its script. It turns off the selected satellite's own line, draws that satellite's orbit as a favourite in a custom style, and logs presses on the path:

```ts no-run
import "@johnmorrisdotca/chikyu-earth/space/element";
import { createSatellites, type ElementSet } from "@johnmorrisdotca/chikyu-earth/satellites";

// Your page gets the elements (CelesTrak's JSON, within its usage policy) and passes them in; this is one downloaded element set.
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
space.setSatellites("stations", createSatellites([iss]), { color: "#ffd54f", size: 6 });
// The package draws no orbit line for the chosen satellite: the page draws it, in a look of its own, with the other paths.
space.selectedPath = false;
space.selectSatellite({ group: "stations", index: 0 });
space.setPathStyles({ favourite: { color: "#7fdbff", width: 3, dash: [8, 5] } });
space.setPaths([{ id: 25544, style: "favourite" }]);
// A press or a mouse resting within 8 px of a path says which one, with the same ref as a click on the satellite.
space.addEventListener("chikyu-path-click", (event) => console.log((event as CustomEvent).detail.id, (event as CustomEvent).detail.ref));
space.addEventListener("chikyu-path-hover", (event) => console.log((event as CustomEvent).detail?.style ?? "off the path"));
console.log(space.pathAt(10, 10)); // { id, ref, style, x, y, distancePx, pointer } or null
```

## Far from today: an estimate

A satellite is left out when the time shown is more than 30 days (`maxAgeDays`) from its element set, because SGP4 is not reliable that far from the epoch of the elements. So if a page moves the clock to next year or last year, the satellites disappear. **`estimate-far`** (the property `estimateFar`, or `createSatellites(sets, { estimateFar: true })`, off by default) keeps them. The same element set is propagated forward or back by the same SGP4 code, and each such satellite is drawn **lighter** than a dimmed one.

**What the estimate is.** It is where the satellite would be if its orbit had not changed since the elements were taken, and nothing more. It is worst where orbits change fastest: in **a low orbit** and over **a long time** (months). In a low orbit, air drag shrinks the orbit and shortens its period within days, and operators manoeuvre their satellites, so after a few weeks the estimate can be far from the true position along the orbit. A high orbit changes slowly, and the estimate stays close for months. A satellite that has re-entered is not there at all. Label it on your page ("estimated"), and do not use an estimate for anything that has to be right, such as when a satellite will pass over a place.

- Each estimated satellite has `estimated: true` in `placeSatellite`, `satelliteInfo` (with `estimatedDays`) and the details of `chikyu-satellite-click` and `chikyu-satellite-visibility`. `estimatedDays` is the number of days between the time shown and the elements' epoch, before or after, so a card can say "estimated, 36 days from its last tracking". `stats.satellites.estimated` is how many of the satellites placed in the last draw are estimates. A satellite within the 30 days is placed as usual and is not an estimate.
- A satellite is never shown before its launch or after its decay. When an element set includes `LAUNCH_DATE` and `DECAY_DATE` (CelesTrak's satellite catalogue has them, and `parseElements` keeps them), the satellite is not placed before the first date or after the last day of the second. Without a launch date, the year in the international designator (`1998-067A`) is the earliest.
- A satellite is left out, and not counted as placed, when SGP4 cannot propagate its elements that far or brings it below about 120 km. An estimate is never drawn inside the Earth, or so low that the satellite would have burned up. After 400 days, a low Starlink satellite has usually gone for this reason. `estimate-far="steady"`, below, keeps it.
- Turning the option on or off places every group again on the next draw, and nothing is drawn while the view is still. It applies to every group on the element, whether or not the group was created with the option.

**The usual orbit, however far the clock runs: `estimate-far="steady"`.** An element set includes a drag term that says how fast the orbit was shrinking on the day it was taken, and SGP4 applies it for as long as you run the model. Real operators boost their satellites, but the model's satellite keeps sinking. So with `estimate-far` alone, low satellites drop out after months or years. Of the 16,596 active satellites of November 2026 that are still placed 30 days from their elements, 1,921 are gone a year later and 6,398 five years later.

With **`estimate-far="steady"`** (the property set to `"steady"`, or `createSatellites(sets, { estimateFar: "steady" })`), drag is switched off beyond the 30 days. The satellite keeps the height and shape that its orbit had on that day. The orbit's plane and perigee still rotate because of the Earth's oblateness, so the ISS's ground track still drifts west and a sun-synchronous satellite still crosses at the same local time. On the same list none is lost after one or two years, 1 after five years and 5 after ten. Those are long, very elongated high orbits that the Sun and the Moon distort in the model.

- It is the satellite's usual orbit, not a prediction: where the satellite would be if it stayed at the height it had. It is still an estimate (`estimated`, `estimatedDays` and the lighter dot apply as above), and the page should still say so.
- Up to 30 days, both settings give the same position, and the position does not jump where drag is switched off. The steady orbit starts from the mean elements that SGP4 has reached on that day, so for a low orbit the two agree there to far less than a millimetre. A high orbit with a drag term starts a few kilometres off, and that gap is faded out over the first day.
- A satellite that its own elements have brought down by the 30th day is still left out (SGP4 gives up, or it is below about 120 km). So is one whose drag term has run away by then (a mean motion more than a quarter away from the value in the elements). As above, it is never shown before its launch or after its decay.
- The cost is a second SGP4 record for each satellite, created the first time it is placed beyond the 30 days: about a tenth of a second, once, for 16,903 satellites, and about 2.3 KB each (40 MB for that many). The number of SGP4 calls per frame does not change.

Here is the page, with `estimate-far` set and a time 43 days after the elements:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>A satellite far from its elements, as an estimate</title>
  </head>
  <body>
    <chikyu-space center="-100,40" time="2026-12-15T12:00Z" speed="0" estimate-far texture-base="/textures/" style="width: 420px"></chikyu-space>
    <script type="module" src="./main.ts"></script>
  </body>
</html>
```

Then its script:

```ts no-run
import "@johnmorrisdotca/chikyu-earth/space/element";
import { createSatellites, type ElementSet } from "@johnmorrisdotca/chikyu-earth/satellites";

// Your page gets the elements (CelesTrak's JSON, within its usage policy) and passes them in; this is one downloaded element set.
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
space.setSatellites("stations", createSatellites([iss]), { color: "#ffd54f", size: 6 });
// The page's moment is 43 days after the elements, past the 30 days a satellite is placed within: `estimate-far` (in the page) keeps it on the picture, drawn lighter, as where it would be had its orbit not changed.
space.addEventListener("chikyu-satellite-click", (event) => {
  const { estimated, estimatedDays } = (event as CustomEvent).detail;
  console.log(estimated ? `estimated, ${Math.round(estimatedDays)} days from its last tracking` : "placed from current elements");
});
console.log(space.estimateFar, space.placeSatellite({ group: "stations", index: 0 })?.estimated); // true true
```

## The catalogue

The package includes a small catalogue of names, numbers and orbit types in English and Japanese, so that your page does not have to know which list includes the GPS satellites. It has fourteen groups (stations, famous ones, science, Earth observation, weather, geostationary, GPS, GLONASS, Galileo, BeiDou, amateur radio, OneWeb, Iridium, Starlink) and about forty notable satellites, from the ISS and Tiangong to Vanguard 1, the oldest satellite still in orbit. Vanguard 1 has ceased transmitting. Each group says which CelesTrak list has it (`celestrak`), or which numbers to request one by one (`catnr`). **The catalogue has no orbital elements**: your page still has to fetch them. Geostationary satellites (`still: true`) stay over one point on the equator and do not appear to move. JWST is not included because it is not in Earth orbit.

```js
import { SATELLITE_GROUPS, catalogueEntry, findInCatalogue } from "@johnmorrisdotca/chikyu-earth/satellites";

const gps = SATELLITE_GROUPS.find((group) => group.id === "gps");
console.log(`${gps.label}: ${gps.about} (CelesTrak list ${gps.celestrak})`);
console.log(catalogueEntry(5).about);
console.log(findInCatalogue("sentinel 2").map((entry) => entry.name).join(", "));
```

`findInCatalogue(text)` matches names, numbers and what a satellite does ("weather", "telescope"), ignoring case and punctuation. It also matches Japanese names and a group's Japanese label, ignoring differences in letter case, character width and kana type, so `はっぶる` finds `ハッブル`. `foldKana(text)` does that normalisation for your own search box: it converts hiragana to katakana and small kana to full size, and leaves the long-vowel mark alone. Apply it to both sides of a comparison. Kanji are matched as typed. The demo's Find box uses `findInCatalogue` first, then searches the names of the loaded satellites.

Try “low Earth orbit” or “robotic space telescope”. Each satellite, group and row has a sorted list of `tags` with the IDs of its categories, including broader ones. `TAGS` has the English and Japanese labels, kana readings and search words. A page that searches its own list can look up those words with `findCatalogueTags(text)`. To narrow a search, pass a `group` ID or one or more `tag` IDs as the third argument to `findInCatalogue`. `catalogueFacets(text, options)` returns the total and the counts by tag before the result limit is applied.

`catalogueRows()` returns one plain row for every group and every named satellite, so that a page can add them to its own search index. A row has `kind` (`group` or `satellite`), `id`, `names` in English and Japanese, and `orbit`. A satellite row also has `noradId` and `group`. The Japanese name is the short name where the package has one (the ISS, `天宮` for Tiangong, `ハッブル` for Hubble). Otherwise it is the English name, because a name such as Sentinel-2A is written the same way in Japanese. `aka` lists other names in the catalogue, such as HST for Hubble. Every row has both names, so one index works for either language: pick `en` or `ja` to match the page.

```js
import { catalogueRows, findInCatalogue } from "@johnmorrisdotca/chikyu-earth/satellites";

const hubble = catalogueRows().find((row) => row.noradId === 20580);
console.log(`${hubble.names.en} / ${hubble.names.ja} (${hubble.aka.join(", ")})`);
console.log(findInCatalogue("ハッブル").map((entry) => entry.name).join(", "));
console.log(catalogueRows().filter((row) => row.kind === "group").length);
```

## Your own source

`fetchElements(url)` fetches OMM JSON, OMM CSV or TLE text in the visitor's browser from an address **you** choose, and returns element sets for `createSatellites`. The package has no default address: you pick the source and you read its terms ([docs/satellite-sources.md](https://github.com/johnmorrisdotca/chikyu-earth/blob/main/docs/satellite-sources.md) summarises the terms of CelesTrak, Space-Track and others). It behaves as a polite client:

- It accepts only `https` (`http` on `localhost`), sends no cookies and no referrer, and follows no redirects.
- It does not request the same address again within two hours (`minIntervalMs`). It returns the earlier response, from memory or `localStorage`, with `fromCache: true`.
- A non-200 response, or no response, stops requests to that address for an hour (`blockedMs`). It throws an `ElementSourceError` with the status and the time when the address may be requested again. If there is an earlier response, it is used in the meantime.
- A response over 20 million bytes or 50,000 element sets is rejected. An element set with a missing number, a wrong TLE checksum or an impossible orbit is left out and listed in `skipped` with the reason.
- The source must send CORS headers so that a page can read it. CelesTrak does. A source that does not cannot be read from a page, and the package does not try to work around this.

```ts no-run
import "@johnmorrisdotca/chikyu-earth/space/element";
import { createSatellites, fetchElements, ElementSourceError } from "@johnmorrisdotca/chikyu-earth/satellites";

const space = document.querySelector("chikyu-space")!;
try {
  // An address you chose, whose terms you have read (this one is made up).
  const source = await fetchElements("https://example.org/my-elements.json");
  space.setSatellites("mine", createSatellites(source.sets), { color: "#ffffff", size: 4 });
  console.log(`${source.sets.length} satellites, ${source.skipped.length} left out, ${source.fromCache ? "kept from earlier" : "just asked"}`);
} catch (error) {
  if (error instanceof ElementSourceError) console.log(error.message, error.status, error.retryAt);
}
```

`parseElements(text)` only parses, without a request, for text you already have. It also runs on a server:

```js
import { parseElements } from "@johnmorrisdotca/chikyu-earth/satellites";

const tle = [
  "0 MADE-UP 1",
  "1 30001U 26001A   26307.50000000  .00001000  00000-0  10000-3 0  9991",
  "2 30001  53.0000   0.0000 0002000  90.0000   0.0000  2.00570000123454",
].join("\n");
const { sets, skipped, format } = parseElements(tle);
console.log(format, sets.length, skipped.length);
```

The demo has a box for this ("Your own source"): paste an address and press Load. The demo requests an address only when the visitor presses the button, and never takes one from the page's URL.

## On a server

The same positions can be calculated without a browser. This example prints the ISS's height and speed from one element set:

```js
import { createSatellites } from "@johnmorrisdotca/chikyu-earth/satellites";

// SGP4 on a server: the same positions the space view draws, no browser needed.
const group = createSatellites([
  {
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
  },
]);
const info = group.info(0, Date.UTC(2026, 10, 2, 12));
console.log(`${info.name}: ${Math.round(info.altitudeKm)} km up, ${info.speedKmS.toFixed(2)} km/s`);
```

## Paint the ground track

`element.paint = { id, length, swath }` paints a trail on the globe for one satellite, on `<chikyu-space>` and `<chikyu-earth-realistic>`. `clearPaint()` removes it, and so does selecting another satellite.

| Field | Values |
| --- | --- |
| `id` | The NORAD catalogue number, or `group:index` in a group set with `setSatellites` |
| `length` | How much simulated time the trail keeps: `1d` (default), `1w` or `1m` |
| `swath` | `track` (default): the point on the ground under the satellite. `coverage`: the ground from which the satellite is at least 10° above the horizon, based on its height |

The trail is one image laid on the Earth. Each frame adds only the ground covered since the previous frame, so a clock running at an hour per second still draws a continuous line, and a clock running backwards draws backwards. Nothing is uploaded while time is stopped or painting is off. Parts of the trail older than `length` fade out. The line is split at the date line and the poles, so that it does not streak across the map. Samples are at most a third of an orbit apart (based on the satellite's mean motion), so that a month painted at once, or a fast clock, follows the orbit instead of cutting across it in straight lines. A clock run backwards paints the older end that it uncovers, so the trail does not get shorter. A coverage swath that crosses the date line wraps to the other edge of the map. The image (two megabytes) is created when painting first starts, not when the view is created, and `clearPaint()` frees it. A view that paints nothing uses none of this memory.

## The budget

The same rules apply as for the rest of the space view, and each is tested with 6,000 satellites:

- Nothing runs at rest: while paused, nothing is drawn, no frame is requested and SGP4 does not run.
- SGP4 runs about once a second, whatever the frame rate. It calculates the whole group at two times one step apart (the step is the clock's speed in seconds, from 1 to 60), and positions in between are interpolated.
- A frame is drawn each time the fastest dot has moved half a pixel. This uses the group's fastest speed (Earth radii per second, from the two SGP4 positions already calculated: `Satellites.fastest`, computed once per pair, not on every frame) times the Earth's radius on screen. Up to 60 times real time, that means at least one frame a second and at most `smooth-fps` (15 by default, 1 to 30, halved on a small device or a low battery). Faster than real time, it also draws at least once for each pixel moved, up to 30 times a second, so it can go over `smooth-fps`. A whole Earth at real time stays near one or two frames a second, and a zoomed-in one draws more often. Above 60 times real time, at most 30 frames a second are drawn. With reduced motion, one a second.
- Above 60 times real time, the two times are too far apart to interpolate between, so each satellite is drawn as a short streak along its orbit, covering the time span of one frame. Its position comes from an SGP4 sample taken about once a second and advanced along the orbit by the mean motion, not from a new SGP4 call every frame. The samples are spread across frames, a slice of the group at a time (about a thirtieth at 30 frames a second), and each satellite is advanced from its own sample, so no single frame pays for SGP4 on the whole group (17,000 satellites take about 12 ms in one batch). A picture drawn once a second or less often still recalculates the whole group at each draw. An orbit with an eccentricity of 0.02 or more (a Molniya or transfer orbit) has neither a constant height nor a constant angular speed, so it is not advanced this way. SGP4 calculates its current position and its position one frame earlier on every frame, which is two calls per frame for these few. The selected satellite is still placed exactly. `satellite-tint="orbit"` (off by default) colours each dot by orbit class: low, medium, geostationary, highly elliptical or other. Dots grow and shrink with the drawn size of the Earth, and each has a dark rim so that a pale dot shows against bright ground. `stats.satellites.placed` is the number drawn, `segments` the number of streaks (0 at 60× and below), and `epochMs` the time of the newest element set.
- A streak has a maximum length on screen, so at an hour or a day per second it looks as it does at 10 minutes per second: a few millimetres when the Earth fills the view, not a long straight line across the globe. The maximum is the smaller of two limits.
  - A fraction of the Earth's drawn radius, 0.025 (about 160 km of orbit, the distance a low satellite covers in one frame at 10 minutes per second). As the Earth is drawn smaller, the streak shrinks with it, down to a dot. A fixed length would look long and heavy on a small Earth.
  - `satellite-streak-max` (the property `satelliteStreakMax`), in CSS pixels, 8 by default. It takes effect when the Earth's drawn radius is larger than about 320 pixels. `off` or `0` removes the maximum and draws the whole distance covered in one frame.

  The limit is a length on screen, not a time of travel. A low satellite moves at about 7.7 km/s and a geostationary one at about 3 km/s, so a limit in seconds would draw the high one less than half as long as the low one. With a length, both are equally long. A streak always spans one frame at 30 frames a second, whatever the real frame rate, so a slow computer does not draw longer streaks. It ends at the satellite and points back along the orbit.

  The marks also get lighter on a small Earth. From a drawn radius of 150 pixels down to 40, the streaks become fainter and the dark rim around each dot fades out. Where the satellites would cover more than a small share of the near side (6% for dots, 35% for streaks), they are drawn fainter in proportion, so that 16,000 satellites do not wash out a small Earth. A large Earth is not affected. `stats.satellites.longestStreakPx` is the longest streak now drawn, `streakCapPx` the maximum in force, `weight` the weight from 0 to 1, and `fade` the fraction of full strength at which a crowd is drawn.
- Nothing is drawn when the view is off screen or the tab is hidden. There is one WebGL context, everything is freed when a group or the element is removed, and after a lost context the view comes back with its satellites.

The numbers and the tests are in [docs/satellites.md](https://github.com/johnmorrisdotca/chikyu-earth/blob/main/docs/satellites.md).
