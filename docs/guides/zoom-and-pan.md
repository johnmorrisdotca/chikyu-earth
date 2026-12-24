---
title: Zoom, pan and turn
section: how-to
order: 13
description: "Every live view zooms, pans and turns without a control bar or any setup: the gestures, each element's zoom range and why it stops there, and how to turn the controls off or add buttons."
---

Readers expect to be able to move the picture in `<chikyu-earth>`, `<chikyu-earth-realistic>` or `<chikyu-space>`, and they can, with nothing else on the page. Each element has [kazoku-ui's view controls](https://github.com/johnmorrisdotca/kazoku-ui) built in (the shared `carryControls`), so they work the same way in a script tag, a framework, the code builder and an iframe.

## Gestures and keys

- **Drag.** At Fit, dragging turns the globe or the view. Once zoomed in, it moves the picture. Two fingers pinch, move and twist. A double tap switches to 2 times and back.
- **Wheel.** At Fit, the wheel alone scrolls the page, so the picture never traps the reader. Ctrl (or Command, or Alt) with the wheel zooms around the pointer, as does a trackpad pinch. Once zoomed, the wheel alone moves the picture.
- **Keys.** The element can be focused (it gets `tabindex="0"` unless you set one). The arrow keys turn, `+` and `-` zoom, and `0` or Home returns to Fit.
- **No automatic movement.** Nothing turns unless your page starts it (`element.controller.play()`), so there is no motion to suppress for readers who prefer reduced motion.

```html
<chikyu-earth center="139.7,35.7" look="thick" size="320"></chikyu-earth>
<chikyu-earth-realistic center="139.7,35.7" texture-base="/textures/" controls="none"></chikyu-earth-realistic>
```

The first globe zooms and turns. The second has `controls="none"`, which turns the controls off. The attribute is watched, so you can change it at run time. `element.controller` is the controller behind them, with `set`, `fit`, `play` and `state`.

## Zoom ranges

Zooming adds no pixels. The canvas has a fixed size, within the renderer's limit of 4096 pixels a side and 6 million pixels, and zooming scales what is drawn. The minimum is therefore a tenth of Fit wherever there is room around the picture (the whole subject small in the view), and the maximum is the point where the picture runs out of detail.

| Element | Range | Why |
| --- | --- | --- |
| `<chikyu-earth>` (line, thick) | 0.1 to 20 times | The outlines are Natural Earth 1:110m and are redrawn at each zoom, so they stay sharp. At 20 times the view is about 640 km across, and a coast is a few straight segments of tens of kilometres. There is nothing finer to show. |
| `<chikyu-earth-realistic>` | 0.1 to 5 times | The package's pictures are at most 4096 pixels across, sharp to about 3 times and still good at 5. |
| `<chikyu-earth-realistic tiles="...">` | 0.1 to 40 times, once the tile set is found | The finest tile level is 32768 pixels across, 8 times the widest picture (a set that stops at level 4, 16384 across, gives 20). If the tiles are not found, the maximum stays at 5. See [the tiles guide](earth-tiles.md). |
| `<chikyu-space>` | one millionth to 2.5 times | Zoom is the camera's distance, so seeing the whole solar system, with the planets and the distances between them, takes a millionth of Fit. Close up, the Earth's 4096-pixel picture and the bodies' textures stay sharp up to 2.5 times. |
| `<chikyu-space>` riding from a body | 0.5 to 40 times | In a ride, zoom only changes the field of view. Below 1× the view widens, and at 0.5× it looks fish-eyed. Past 6× the Earth's pictures blur, although a ride from a satellite goes to 40×, which shows 1.5 degrees of the ground below it (`ride-zoom`). The normal range returns when the ride stops. |

All of them can tilt to either pole (`tilt-max` 90). Change a range with the `zoom-min` and `zoom-max` attributes on the element, which override the element's own limits, including limits it sets while running. `tilt-max` and `roll-max` work the same way:

```html
<chikyu-earth zoom-min="1" zoom-max="5"></chikyu-earth>
```

## With a bar

If you want buttons, a slider, Auto-turn and a view saved in the address, add `<kazoku-view-controls for="earth">` for the element. While the bar is there, it takes over from the built-in controls (so a drag is never handled twice) and reads the element's zoom range, and your page applies the bar's events. Give the element an `id` and a `tabindex` so that it can receive keys:

```html
<chikyu-earth id="earth" size="420" tabindex="0"></chikyu-earth>
<kazoku-view-controls for="earth" address grab-radius="fit" controls="advanced" tilt-max="90"></kazoku-view-controls>
```

```js no-run
const earth = document.querySelector("chikyu-earth");
document.querySelector("kazoku-view-controls").addEventListener("kazoku-viewchange", (event) => {
  earth.setView(event.detail, event.detail.final, event.detail.reason !== "auto");
});
```

## Needs kazoku-ui

The elements now import kazoku-ui's `view-controls`, so `@johnmorrisdotca/kazoku-ui` is a dependency of the package (it was an optional peer). The line globe's script is larger by about the size of the controller.
