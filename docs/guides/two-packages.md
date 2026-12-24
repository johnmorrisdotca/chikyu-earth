---
title: Why two packages
section: explanation
order: 12
description: What chikyu-earth and wakusei-planets each do, which one to install, and how they work alone and together.
---

chikyu-earth is about the Earth as a place: its countries, day and night, city lights, clouds, markers for places and the satellites orbiting it. The Sun, the other planets and the moons are in [wakusei-planets](https://github.com/johnmorrisdotca/wakusei-planets). Each package works on its own, and they work together when a page needs both.

## The rule

- **chikyu-earth is for the Earth.** Everything about the Earth in detail is here: countries, day and night, city lights, clouds, markers and satellites.
- **wakusei-planets is for every other body and the solar system.** The Sun, planets, dwarf planets and moons, where each is on a date, and the space between them. The Earth is there too, but as one body among others: its size, tilt, rotation and a picture from space.
- **The dependency runs one way.** wakusei-planets may use chikyu-earth (an optional peer). chikyu-earth never needs wakusei-planets: no entry point of this package imports it.

To decide where a new feature goes, ask whether someone would install only one of the two packages and still want it. A map of the world's countries is wanted by people who never think about Jupiter, so it belongs in chikyu-earth. Where Mars is tonight is wanted by people who never draw a country, so it belongs in wakusei-planets.

## What is in which package

| You want | Package |
|---|---|
| A globe with the countries, turning at the Earth's own rate | chikyu-earth |
| The Earth from space: day and night, city lights, clouds, sun glint | chikyu-earth |
| Markers for places, and a camera that rides along over the Earth | chikyu-earth |
| Satellites, space stations and Space Shuttle flights around the Earth | chikyu-earth |
| Country names and codes as data | chikyu-earth |
| The Sun, the planets, the dwarf planets and the moons, in three looks | wakusei-planets |
| Where each body is on a date, its pole, its phase, its rings | wakusei-planets |
| Sunrise, moonrise and the Moon's phase from a place | wakusei-planets |
| The Earth as one planet among the others, in the same looks | wakusei-planets |
| The solar system as a scene you fly through | wakusei-planets (moving from chikyu-earth's space view) |

## Would anyone install only one?

Yes, and that is the reason for two packages.

- A site about a place (a venue, a flight, a team) wants chikyu-earth and has no use for the planets.
- A school page about Saturn's rings, or a chart of tonight's sky, wants wakusei-planets and has no use for country outlines or a satellite propagator.
- A page about the Earth's place in the solar system wants both.

Two packages keep each one small for people who want only it. The shared parts (the renderer, view controls, theme and language) come from kazoku-ui, so using both costs no more than using each alone.

## Using only chikyu-earth

Install this package alone. It does not import wakusei-planets, so a build never asks for it, and nothing here needs it:

```sh
npm install @johnmorrisdotca/chikyu-earth
```

Everything in the other guides works as written. For example, with a bundler:

```ts no-run
import "@johnmorrisdotca/chikyu-earth/element";
import { globe } from "@johnmorrisdotca/chikyu-earth";

const earth = document.querySelector("chikyu-earth")!;
earth.setAttribute("graticule", "");
console.log(globe({ size: 64 }).startsWith("<svg"));
```

A check in `pnpm test:usage` bundles every entry point without wakusei-planets installed, and fails if any of them imports it.

## Using only wakusei-planets

Install [wakusei-planets](https://github.com/johnmorrisdotca/wakusei-planets) alone for the Sun, planets and moons. It draws the Earth too, like any other body, so you do not need chikyu-earth for that. Its README and its "Why two packages" guide cover this.

## Using them together

Install both:

```sh
npm install @johnmorrisdotca/chikyu-earth @johnmorrisdotca/wakusei-planets
```

Import chikyu-earth's element along with wakusei-planets' `/earth`, and every `<wakusei-body body="earth" look="line">` on the page becomes chikyu-earth's globe with countries. Other bodies keep wakusei-planets' own drawings.

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Chikyu Earth and Wakusei Planets together</title>
  </head>
  <body>
    <wakusei-body body="earth" look="line" size="260"></wakusei-body>
    <wakusei-body body="mars" look="line" size="160"></wakusei-body>
    <script type="module" src="./main.ts"></script>
  </body>
</html>
```

```ts no-run
import "@johnmorrisdotca/chikyu-earth/element";
import "@johnmorrisdotca/wakusei-planets/element";
import "@johnmorrisdotca/wakusei-planets/earth";
```

`pnpm test:usage` builds this page with Vite from the packed npm packages, and checks that the Earth is the globe with countries and Mars is not.

- **The realistic and painted Earth stay wakusei-planets'**, so the Earth looks like the other planets beside it. This package's Earth from space, with day and night and clouds, is `<chikyu-earth-realistic>`: see [the realistic Earth and markers](realistic-and-markers.md).
- **One WebGL context per page.** Both packages draw through kazoku-ui's shared renderer, so a page with a planet and a globe still has one context and one budget.
- **The space view.** `<chikyu-space>` currently draws the Sun and planets with wakusei-planets' painter, which you pass in with `setBodyPainter` (see [the real Sun, planets, Pluto and moons](the-real-planets.md)). This is the only thing this package takes from wakusei-planets, and you supply it. The space view is moving to wakusei-planets so that the solar system is in one place. [Upgrading](upgrading.md) will explain how to switch when that happens, and this package keeps the Earth and its satellites.
