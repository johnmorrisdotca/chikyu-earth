---
title: Embed it with an iframe
section: how-to
order: 5
description: Put the globe in any page with one iframe and no script, and choose what it shows in the address.
---

The demo site has a page made for framing, `embed.html`. It draws what its address says and fetches only its own files, so you need no script, build step or package:

![The code builder: the ten places, the three looks, the graticule, four sizes, seven tabs for each way a page is made, a picture of the globe and the code to copy.](../images/builder-desk.png)

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Chikyu Earth in an iframe</title>
  </head>
  <body>
    <iframe
      src="https://johnmorrisdotca.github.io/chikyu-earth/embed.html?look=thick&center=139.7,35.7"
      title="The Earth, centred on Tokyo"
      width="420"
      height="420"
      loading="lazy"
      style="border: 0"
    ></iframe>
  </body>
</html>
```

The globe fills the frame (it is square, as large as the smaller of the width and height allows) with a transparent background, so your page's colour shows through.

## Address parameters

| Parameter | Values | Default |
|---|---|---|
| `look` | `line`, `thick`, `realistic`, `space` (the last two need WebGL; they fall back to `thick` without it) | `line` |
| `center` | `lon,lat`, or `me` to ask the browser for the reader's location | `0,20` |
| `graticule` | `1` | off |
| `hands` | `0` turns off the controls, leaving a still picture | on |
| `turn` | `auto` also turns the globe at the Earth's own rate (`1` is accepted and does nothing more) | still |
| `time` | the time that the realistic and space looks show, for example `2026-06-21T12:00Z` | now |
| `clouds`, `lights` | `off` to hide that layer on the realistic look | on |
| `speed` | the speed of the space look's clock, in simulated seconds per second: `0` is stopped, `1` is real time, `86400` runs a day a second, and negative values run backwards | `0` |
| `scale` | the space look's scale: `true` for real distances and sizes | compressed |
| `body`, `zoom` | the space look's camera: the body it looks at (`Moon`, `Mars`, ...), and the part of the sky it shows (`earth`, `moon`, `sun`, `inner`, `solar-system`) | the Earth |
| `satellites`, `sat` | the space look's satellites, `stations` and `starlink` (one or both, from the demo site's snapshot of CelesTrak's lists), and the NORAD number of a station to mark, for example `25544` for the ISS | none |
| `ride`, `rview`, `rlook` | makes the space look's camera ride along with `iss`, `css` (Tiangong), `starlink` (one satellite), `Moon` or `Mars`. `rview=follow` stays behind it instead of looking at it, and `rview=above` over a satellite looks straight down at it (a body is followed). `rlook=horizon` tips the camera towards the horizon (with a satellite, also set `speed`, or the Earth stays still). | not riding |
| `orbits`, `labels` | the space look's planet paths (`off` hides them) and the names beside the bodies (`1` shows them) | paths on, names off |

By default the reader can turn, zoom and move the view with no control bar: drag, two-finger pinch, Ctrl with the wheel and the arrow keys (the wheel alone at Fit scrolls your page, so the frame never traps the reader; [zoom, pan and turn](zoom-and-pan.md) gives the zoom range). A small frame, under about 240 pixels, responds to the controls too. It draws no control buttons and never asks for the reader's location, and it stays still until the reader moves it or you add `turn=auto`. `hands=0` makes it a still picture. The space look is also still (`speed=0`), and draws at most 30 times a second when you set a speed. It draws only when something changes, and nothing while it is off screen or its tab is hidden.

## Size and accessibility

Give the iframe a `title` (the example does), a `width`, a `height` and `loading="lazy"`, so that it costs nothing until it is near the screen. The picture is square, so a frame wider than it is tall has empty space at the sides.

## Hosting the frame yourself

The frame consists of `embed.html`, `embed.js` (and the chunks it loads) and, for `look=realistic`, the `textures/` folder. `pnpm site` builds them into `site/`. If you do not want to use the demo site's copy, put these files on your own host.
