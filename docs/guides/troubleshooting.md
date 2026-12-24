---
title: Troubleshooting and questions
section: troubleshooting
order: 11
description: Why nothing appears, why the browser may ask for your location or the globe does not open where you are, and common errors in frameworks and on servers.
---

## Nothing appears

- **A plain page with `import "@johnmorrisdotca/chikyu-earth/element"` in a script tag.** A browser cannot resolve a package name. Use a CDN address ([plain HTML](html-and-cdn.md)), an import map or a bundler ([bundlers](bundlers.md)).
- **The element has no width.** `<chikyu-earth>` is `display: block` and as wide as its `size` attribute (320 by default). Inside a flex or grid container, give it a width.
- **The script is not a module.** Use `<script type="module">`.
- **The console says the tag is not defined.** The import has not run, or a framework removed the unknown tag before the element was registered. See [frameworks](frameworks.md).

## The browser asks for my location, or the globe does not open where I am

The globe never asks the browser for the reader's location. Without a `center`, it opens on 0,0. If a prompt appears, either your page asked, or the iframe embed was given `center=me`, which asks once. To open at the reader's location, ask for it when a button is pressed and set `center="lon,lat"` from the result (see [You are here, and places on the Earth](places.md)).

## "HTMLElement is not defined", or a server render fails

The element was imported on a server. Import `/element` only in code that runs in a browser ([frameworks](frameworks.md)). On a server, draw with `globe()` ([TypeScript and Node](typescript-and-node.md)).

## React: "The `style` prop expects a mapping"

Use `look`, not `style`.

## Vue: "Maximum call stack size exceeded"

A component file called `ChikyuEarth.vue` renders itself when its template uses `<chikyu-earth>`. Rename the file.

## Vue says "Failed to resolve component: chikyu-earth"

Tell the compiler that the tag is a custom element, with `isCustomElement` in [frameworks](frameworks.md).

## The realistic Earth says it needs WebGL, or stays blank

The browser or GPU did not provide a WebGL context (a blocklisted GPU, a remote desktop or a privacy setting). The element fires `chikyu-unavailable`, and the demo shows the line globe instead. If the picture is blank and the console shows 404 errors, `texture-base` is wrong: it must be the folder that contains `day-1024.webp` and the other pictures.

## Two realistic globes, and one is blank

By design, the page shares one WebGL context. Press or focus a globe to give it the context. The other stays blank until then.

## The package is large in my bundle

Import only the entry point you use: `/element` for the tag, or the main entry for `globe()`. Either includes about 200 kB of outline data (48 kB gzipped), and the realistic Earth loads its pictures only when a page shows it.
