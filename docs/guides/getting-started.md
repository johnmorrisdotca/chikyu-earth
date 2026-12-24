---
title: Getting started
section: tutorial
order: 1
description: Put a globe on a page, centre it and let the reader turn it, in about five minutes.
---

This guide puts a globe on a page, centres it on Tokyo and lets the reader turn, tilt and zoom it. You need a text editor and a browser. There is nothing to install: the page loads the package from a CDN.

## 1. A page with a globe

Save this as `globe.html` and open it. The `<chikyu-earth>` tag is the globe, and the script above it makes the tag work.

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Chikyu Earth from jsDelivr</title>
    <script type="module" src="https://cdn.jsdelivr.net/npm/@johnmorrisdotca/chikyu-earth/element/+esm"></script>
  </head>
  <body>
    <chikyu-earth center="139.7,35.7" look="thick" graticule size="320"></chikyu-earth>
  </body>
</html>
```

The globe is an SVG drawn from Natural Earth country outlines. The `center` attribute, `"longitude,latitude"`, sets what it is centred on. Without it, the globe opens on 0,0, where the Greenwich meridian crosses the equator. The globe never asks the browser for the reader's location. A page that wants it asks when a button is pressed and then sets `center` (see [You are here, and places on the Earth](places.md)). The iframe embed's `center=me` asks once.

`look` is `line` (thin outlines, the default) or `thick`. `graticule` adds lines of longitude and latitude. `size` is the width and height in pixels.

## 2. Let the reader turn it

The reader can already turn the globe, because kazoku-ui's controls are built into the element. Dragging turns it, two fingers pinch, Ctrl with the wheel zooms (the wheel alone at Fit scrolls the page), and the arrow keys, `+`, `-` and `0` work once it is focused. The zoom range is from a tenth of Fit to 20 times ([zoom, pan and turn](zoom-and-pan.md) explains every range). `controls="none"` turns the controls off.

To add buttons, a slider, a speed choice, Fit and a view saved in the address, add the shared [kazoku-ui](https://github.com/johnmorrisdotca/kazoku-ui) view controls bar for the element, and pass its changes to the globe with one listener:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Chikyu Earth with the shared controls</title>
    <script type="module">
      import "https://cdn.jsdelivr.net/npm/@johnmorrisdotca/kazoku-ui/view-controls/define/+esm";
      import "https://cdn.jsdelivr.net/npm/@johnmorrisdotca/chikyu-earth/element/+esm";

      const earth = document.querySelector("chikyu-earth");
      document.querySelector("kazoku-view-controls").addEventListener("kazoku-viewchange", (event) => {
        earth.setView(event.detail, event.detail.final, event.detail.reason !== "auto");
      });
    </script>
  </head>
  <body>
    <chikyu-earth id="earth" size="420" look="thick" center="139.7,35.7" tabindex="0"></chikyu-earth>
    <kazoku-view-controls for="earth" address grab-radius="fit" controls="advanced" tilt-max="90" speed="0.004178"></kazoku-view-controls>
  </body>
</html>
```

`setView(view, final, live)` takes the controls' camera. `final` is false during a gesture, when the element only applies a cheap transform, and true when it ends, which redraws the orthographic projection. `live` means the reader is moving the view (anything except Auto-turn): the projection is then redrawn while it turns, at most 30 times a second, so the globe follows the pointer. Auto-turn is drawn about once a second. It runs at the Earth's own rate, `0.004178` degrees a second, which is one turn per sidereal day. The controls leave it off for a reader who prefers reduced motion.

## 3. Next steps

- To use it with a bundler or framework, see [bundlers](bundlers.md) and [frameworks](frameworks.md).
- To show it in someone else's page without your own script, see [embed in an iframe](embed-in-an-iframe.md).
- To draw it on a server, or with types, see [TypeScript and Node](typescript-and-node.md).
- For the Earth from space and markers for your own places, see [the realistic Earth and markers](realistic-and-markers.md).
- If something does not appear, see [troubleshooting](troubleshooting.md).
