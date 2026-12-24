---
title: Upgrading
section: upgrading
order: 12
description: "What changed between versions and what to do about it. The package is at 0.x, so read this before moving to a new minor version."
---

The package is at 0.x, so a minor version (0.5 to 0.6) may change behaviour. Each release's notes are in the [changelog](../../CHANGELOG.md). This page lists what needs action from you.

## To 0.52: dragging in a ride turns the view at the camera

In a ride on a satellite with the `outside` viewpoint (the default), dragging used to move the camera around the satellite, so the satellite stayed in one place in the picture but was seen from every side, and it felt as if the spacecraft itself was being moved. Dragging now turns the view from where the camera is, like turning your head. The camera stays 25 km behind and above the satellite (straight above it with `look: "down"`) and the scene turns around it. While you are not dragging, the satellite is where it was framed (`ride-model-share`, `ride-model-seat`), and it leaves the picture as you look away.

- To get the old behaviour, with the camera going around the satellite, set `ride-drag="orbit"` on the element (property `rideDrag`) or pass `{ drag: "orbit" }` to `ride`.
- Nothing changes if you ride with `viewpoint: "inside"`, use `view: "follow"` or `"above"`, or ride a body.
- `outsidePose` works as before if you call it yourself. Pass the pose without a drag as a fourth argument (`rest`) to keep the camera where that pose puts it. `Riding` has a new field, `drag`.

## To 0.51: the ridden orbit fades in from the camera

- In a ride, the ridden satellite's path is faint at the camera and at full strength 300 km along, and the group's own orbit line for that satellite (and for objects on the same orbit) is no longer drawn during the ride. If your page drew over that line or relied on it, use `selected-path` and `setPathStyles({ selected: ... })` instead. Nothing else changes.

## To 0.50: a painter's model must not add lights

- **If you use `setSatellitePainter`**, any light in your model (directional, point, spot, hemisphere or area) is now switched off when the model is added. While the model is shown, the scene's own Sun light takes that light's colour and intensity, aimed at the Sun. A model with one directional light, as in the demo, looks the same. A model that lit itself with two lights, with a light not aimed at the Sun, or with a point light near one of its parts will not: light its materials with the Sun and the ambient light, give a glowing part its own `emissive`, and see the ride-along guide. The reason is that three.js compiles a separate program of each lit material for each number and type of lights, so a model that added a light changed the program of every lit material (clouds, plain bodies) the first time a ride showed it.
- A change of `light` to or from `lit` is now a 300 ms cross-fade (instant with reduced motion). `findInCatalogue` ignores the difference between hiragana and katakana, so `はっぶる` finds `ハッブル`. New and opt-in: `path-priority="paths"`.

## To 0.48: a thicker selected orbit, and your own paths

- The orbit that the package draws for the selected satellite (and the ridden one) is now 2 px wide instead of 1 px, following the `selected` style in the new table of path styles. For the old line, call `setPathStyles({ selected: { width: 1 } })`. To draw it yourself, set `selected-path="off"` (the property `selectedPath`): the ring, name and ride remain.
- New, with nothing to do: `setPaths` draws up to 16 orbits of your choice in one call, `setPathStyles` changes their styles, and `path-hit` with the `chikyu-path-hover` and `chikyu-path-click` events reports which path the pointer is on. A press on a path no longer reaches the sky (a star or figure under it), as was already true of a press on a satellite's dot.

## To 0.47: names and a faint orbit on hover, and dimmed names for hidden satellites

Two new attributes of `<chikyu-space>` and `<chikyu-earth-realistic>` are on by default, so a page that sets nothing behaves differently in these ways.

- Resting the mouse on a satellite now shows its name and draws its orbit faintly (`hover-path` and `names-on-hover`, both on). Touch has no hover, so nothing changes there. To turn this off, set `names-on-hover="off"` (which also turns off the faint orbit unless `hover-path` is set) or `hover-path="off"`.
- The name of a satellite hidden by the Earth is now drawn dimmed, with no ring (`dim-occluded`, on). Before, the name was left out. To get the old behaviour, set `dim-occluded="off"`.
- Riding along: by default the satellite's model is now drawn a little larger and higher (radius 0.22 of the picture's height and centre at 0.86, previously 0.17 and 0.90), so that the body and much of a wing are in view. `ride-model-share="0.17"` and `ride-model-seat="0.9"` give the old framing.

`follow` on `<chikyu-space>` is 0 by default, which keeps the camera fixed against the stars as before, so nothing changes unless you set it.

## To 0.46.5: a satellite seen from above shrinks as the ride climbs

In a ride above a satellite (`view: "above"`), the model used to be drawn at 17% of the picture's height at any altitude, so from 6,000 km it was a block hundreds of kilometres across. It now keeps that size up to 150 km, shrinks as the camera climbs and is gone by 2,000 km, where the normal mark (ring and name) takes over.

- To keep the old size at every height, set `ride-model-size="fixed"` on the element (property `rideModelSize`) or pass `{ modelSize: "fixed" }` to `ride`.
- A painter's model is told the smaller size through `update({ radiusPx })`. A model that chooses its level of detail from `radiusPx` needs no change.
- The package's own drawings for each type of satellite have been redrawn (framed panels, a bus with a radiator and camera, a dish, and a cubesat shape for FLOCK, DOVE, LEMUR and similar names). Nothing else changes.

## To 0.44: a ride shows the satellite

In a ride on a satellite (`ride(ref)`), the camera is now just outside the satellite, behind and above it, with the satellite in the picture. It used to be at the satellite.

- To put the camera at the satellite as before, set `ride-viewpoint="inside"` on the element (property `rideViewpoint`) or pass `{ viewpoint: "inside" }` to `ride`.
- Nothing changes if you ride a body (the Moon or a planet), or do not use rides.
- If you use `view: "follow"` or `"above"` and have no satellite model, the satellite is now one of the package's simple drawings instead of a dot. `viewpoint: "inside"` keeps the dot.

## To 0.34: no location request on load

`<chikyu-earth>` and `<chikyu-earth-realistic>` no longer ask the browser for the reader's location when they open without a `center`: they open at 0,0. A page asks only when the reader requests it.

- If you omitted `center` so that the globe would open at the reader's location, add a button, ask when it is pressed and set `center` from the result:

```js no-run
button.addEventListener("click", () => {
  navigator.geolocation.getCurrentPosition((position) => {
    earth.setAttribute("center", `${position.coords.longitude},${position.coords.latitude}`);
  });
});
```

- If you already set `center`, nothing changes.

## To 0.18: every view can zoom and turn

`<chikyu-earth>`, `<chikyu-earth-realistic>` and `<chikyu-space>` now have kazoku-ui's controls built in: drag, pinch, Ctrl with the mouse wheel, and keys. A page that did not wire them up now gets them, and the wheel alone still scrolls the page at Fit. You need to act if:

- You put `<kazoku-view-controls for="...">` on a wrapper around the element. Point `for` at the element itself (with an `id` and a `tabindex`), or add `controls="none"` to the element. Otherwise both will handle drags.
- You do not want the controls (on a thumbnail or background): add `controls="none"`.
- You set `zoom-min` and `zoom-max` on the control bar to limit the range. The element now has its own range: 0.1 to 20 (line globe), 0.1 to 5 (realistic Earth; 40 with tiles, or 20 with tiles that stop at level 4) and a millionth to 2.5 (space view). The bar's attributes still take precedence. See [zoom, pan and turn](zoom-and-pan.md).
- You installed without kazoku-ui. It is now a dependency (it was an optional peer), because the elements import its `view-controls`.

The embed page (`embed.html`) now has the controls by default, so an existing iframe can be dragged and zoomed (the wheel alone still scrolls your page at Fit). Add `hands=0` to the URL for a still picture. `turn=auto` still turns it automatically, and `turn=1` is accepted but does nothing more.

## To 0.9: riding along, and Auto-turn that draws less often

New: `element.ride(...)` and `ridePose` (in `/space`). One change you may notice: `<chikyu-space>`'s `setView(view, final = true)` takes a second argument. If you pass the shared controls' `detail.final` (as the demo does), Auto-turn at the Earth's own rate no longer draws thirty times a second. If you pass nothing, every change is drawn, as before.

## To 0.8: satellites

There is a new optional entry point, `/satellites` (the pure functions), and new methods on `<chikyu-space>` (`setSatellites` and others). `satellite.js` (version 6) is an optional peer dependency that you need only for satellites. Nothing you already have changes. The demo's space controls and the embed's `look=space` are new.

## To 0.7: the `look` attribute

`<chikyu-earth look="thick">` replaces the `style` attribute. `style="thick"` still works in plain HTML, so nothing breaks. In React, Vue and Angular, `style` does not work (they treat it as CSS), so use `look` there.

## To 0.6: the Sun, Moon and planets

There is a new optional entry point, `/space` (the pure functions) and `/space/element` (`<chikyu-space>`). `astronomy-engine` is an optional peer dependency that you need only for the space view. Nothing changed in the flat globe or the Earth from space.

## To 0.5: the realistic Earth and markers

There are new entry points, `/realistic`, `/realistic/element` and `/markers`. Nothing changed in the flat globe. `three` and `@johnmorrisdotca/kazoku-ui` are optional peer dependencies that you need only for the realistic Earth.

## To 0.4: outlines from chizu

The outlines, names and codes now come from `@johnmorrisdotca/chizu/world-geo`: 177 countries, with `alpha2` `null` for the two places that have no code. Code that reads `COUNTRIES` should expect the new count.
