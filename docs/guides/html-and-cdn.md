---
title: In a plain HTML page, from a CDN
section: how-to
order: 2
description: Add the globe to any page with one script tag from jsDelivr or unpkg, and the realistic Earth the same way.
---

A page with no build step loads the package from a CDN. The package's tests run both snippets below in a browser, and the live addresses have been checked against the published package.

## From jsDelivr

jsDelivr bundles the package and its dependencies into one module when an address ends in `/+esm`, so one script tag is enough:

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

The address names the package's entry point: `.../chikyu-earth/element/+esm` is the `./element` entry, which registers `<chikyu-earth>`. Without a version you get the latest one. For a page that must not change unexpectedly, pin a version, as in `@johnmorrisdotca/chikyu-earth@0.79.2/element/+esm`.

## From unpkg

unpkg serves each file as it is. Add `?module` and it rewrites the file's imports to unpkg addresses, so the browser fetches the package's few files and its dependencies with one request each:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Chikyu Earth from unpkg</title>
    <script type="module" src="https://unpkg.com/@johnmorrisdotca/chikyu-earth/dist/element.js?module"></script>
  </head>
  <body>
    <chikyu-earth center="139.7,35.7" look="thick" graticule size="320"></chikyu-earth>
  </body>
</html>
```

With jsDelivr there is one request, so it is the better choice for a page. unpkg is useful when you want to read the files that the browser receives.

## The realistic Earth

The Earth from space has its own entry point and needs its pictures (1.6 MB, from NASA, in the package's `dist/textures/`). With a CDN, set `texture-base` to say where they are:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>The realistic Earth from jsDelivr</title>
    <script type="module" src="https://cdn.jsdelivr.net/npm/@johnmorrisdotca/chikyu-earth/realistic/element/+esm"></script>
  </head>
  <body>
    <chikyu-earth-realistic
      center="139.7,35.7"
      time="2026-06-21T03:00Z"
      texture-base="https://cdn.jsdelivr.net/npm/@johnmorrisdotca/chikyu-earth/dist/textures/"
      style="display: block; width: 360px"
    ></chikyu-earth-realistic>
  </body>
</html>
```

jsDelivr bundles three.js into the module for you. To ship less, pass in only the parts the Earth uses with `setThreeLoader` (see [the realistic Earth and markers](realistic-and-markers.md)).

## Choosing a CDN version

A CDN address without a version follows the latest release, and this package is 0.x, where a minor version may change behaviour ([upgrading](upgrading.md)). In anything you publish, write an exact version such as `@0.79.2`.

## Content-Security-Policy

A page with a strict policy needs the CDN's host in `script-src`. The globe sets no inline style or script of its own. kazoku-ui's CSP guide covers the shared controls.
