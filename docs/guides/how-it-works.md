---
title: How it stays light
section: explanation
order: 10
description: What the globe draws and when, and the limits that stop a page with it from wasting processor time.
---

A globe can easily make a page expensive, with a frame loop that never stops, a canvas the size of a monitor or a WebGL context for every globe. Chikyu follows these rules instead.

## Drawing on demand

Nothing runs while nothing changes. The line globe redraws its SVG when the view stops moving, and while the reader turns the globe, it applies a transform and redraws the projection at most 30 times a second. Auto-turn is slow (one turn per sidereal day), so it redraws about once a second, which is smooth and exact at that speed. The realistic Earth draws when something changes, at most 30 times a second (20 on a small device, fewer on a low battery). While it is out of view or the tab is hidden, the frame loop is stopped entirely.

## Size limits

The realistic canvas is limited to 4096 pixels a side and 6 million pixels in all, however large the screen or pixel ratio. Textures come in three widths (1024, 2048 and 4096), and the one kept in memory is the smallest that makes a texel a little larger than a screen pixel at the current zoom. It grows as you zoom in and is freed a few seconds after you stop. Low-memory phones stop at 2048.

## One WebGL context

The shared renderer in kazoku-ui keeps one context for the page. Several realistic globes on a page share it, and one is drawn at a time. Another takes over when pressed or focused, and the rest are blank until then. Removing an element from the page frees every GPU object it held.

## Pure and small

`globe()` is pure: it uses no clock or DOM and returns the same markup for the same options. The outlines come from chizu's `world-geo` (Natural Earth 1:110m, public domain) and are shaped once at load, and nothing is fetched at run time. The runtime dependencies are d3-geo, chizu and kazoku-ui.

## Why `look` and not `style`

The first versions read the look from a `style` attribute, which is a real HTML attribute for inline CSS. Browsers ignore CSS they cannot parse, so it happened to work in plain HTML, but React throws on a string `style`, and Vue and Angular try to parse it. `look` does the same job under a name that no framework reads. `style` still works.
