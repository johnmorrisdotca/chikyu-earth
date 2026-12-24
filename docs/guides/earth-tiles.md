---
title: Sharp Earth maps, cut into tiles
section: how-to
order: 11
description: Keep the realistic Earth sharp at high zoom with a pyramid of small map tiles built from NASA's full-resolution maps (500 m a pixel), served beside your site and not included in the npm package.
---

The pictures in the package (`dist/textures/`) are at most 4096 pixels wide, so the realistic Earth blurs past about 5 times zoom. One larger picture is not the answer, because a 16384 by 8192 picture takes about 700 MB of graphics memory on a phone. The answer is a **tile pyramid**: the map cut into 512 pixel square tiles at several sizes, of which a view loads only the few it can see, at the size it needs.

This page explains how the tiles are made and where they are hosted. The package includes no tiles, only the loader and a `tiles` option that gives their base URL.

## What the pyramid is

Every map is a 2:1 equirectangular projection, from longitude -180 to 180 across and latitude 90 to -90 down. Level `L` is `1024 × 2^L` pixels wide, in `2^(L+1)` columns and `2^L` rows of 512 pixel WebP tiles. Column 0 is at -180 and row 0 at 90. A tile is `<layer>/<level>/<column>/<row>.webp`, and `manifest.json` lists every layer, level, tile count and size.

| Layer | Source | Levels | Top level |
|---|---|---|---|
| `day` | NASA Blue Marble: Next Generation with topography and bathymetry, September 2004 (the month of `day-*.webp`): levels 0 to 4 from the 21600 × 10800 picture, level 5 from the full-resolution 500 m map (86400 × 43200, in eight panels) | 0 to 5 | 32768 × 16384 |
| `night` | NASA Black Marble 2016 colour map: levels 0 to 3 from the 3 km picture (13500 × 6750), level 4 from the 500 m map (86400 × 43200, in eight panels) | 0 to 4 | 16384 × 8192 |

A level is built only from a source large enough to fill it, never by enlarging one. The script stops at level 5 for the day map and level 4 for the night map (`maxLevel`). The 500 m maps could fill one more level, which has not been built yet. Clouds use only the package's 2048 pixel picture: NASA no longer serves its sharper cloud files, and clouds are soft anyway.

| Level | Day tiles | Day size | Night tiles | Night size |
|---|---|---|---|---|
| 0 (1024) | 2 | 0.06 MB | 2 | 0.02 MB |
| 1 (2048) | 8 | 0.18 MB | 8 | 0.06 MB |
| 2 (4096) | 32 | 0.60 MB | 32 | 0.22 MB |
| 3 (8192) | 128 | 1.98 MB | 128 | 0.79 MB |
| 4 (16384) | 512 | 6.40 MB | 512 | 2.30 MB |
| 5 (32768) | 2048 | 22.78 MB | | |
| All | 2730 | 32.0 MB | 682 | 3.4 MB |

That is 3,412 files and 35.4 MB for the whole pyramid, of which day level 5 and night level 4 are 2,560 files and 25.1 MB. A view never loads all of it. A tile takes about 1 MB of graphics memory once decoded, so a full screen at the right level is a few dozen tiles.

## Using them

Set the `tiles` attribute (or `earth.tiles = "..."`) on the realistic Earth to the folder the tiles are served from, with a trailing slash:

```html
<chikyu-earth-realistic center="139.7,35.7" texture-base="/textures/" tiles="/tiles/"></chikyu-earth-realistic>
```

The element reads `manifest.json` once and fetches nothing more until the zoom needs it. The package's own pictures (day 4096 wide, night 2048) stay underneath as the distant view and as the fallback. The element then:

- **Picks the level from the zoom and the canvas size.** It aims for about one texel per device pixel (a texel may be a quarter wider before it moves to the next level), based on the disc's radius in device pixels, which grows with zoom, box size and pixel ratio. No tile is fetched while the package's 4096 pixel picture is sharp enough. Beyond that it uses day level 3 (8192), then 4 (16384), then 5 (32768). Night tiles start at level 2 (4096) and stop at level 4 (16384).
- **Loads only the tiles in view.** A tile is in view when part of it is inside the box on the front of the globe. It is loaded a little before its edge slides in, and tiles in the middle of the box come first. At most six are fetched at once. The antimeridian and the poles need no special handling: each tile is tested where it is on the sphere, and longitude 180 is the last column.
- **Draws them over the package's picture**, one patch of sphere per tile, with finer levels on top of coarser ones, and the same Sun, night side and city lights as the rest of the Earth. On the dark side it also loads the matching night tile, but only where the Sun is low enough for it to show.
- **Keeps only a few.** A tile that leaves the view, or is no longer at the wanted level, is kept for four seconds (so dragging back costs nothing) and then freed, and its texture is disposed on the GPU. When more than **48** are held (at most about 70 MB of graphics memory), the oldest are freed at once. If the tiles in view would exceed that, the level drops until they fit. A device that cannot use a 4096 pixel picture (`max-texture` below 4096, or a phone with 2 GB or less) uses no tiles.
- **Draws on demand.** Arriving tiles are batched into one draw, at most 30 frames a second. At most eight new tiles are added to the sphere per frame, and nothing is drawn at rest, off screen or in a hidden tab. After a lost WebGL context, the held tiles come back without being fetched again.
- **Falls back silently.** Without the option, with an unreadable manifest, or for a tile that cannot be fetched (it is requested again only after it has left the view and come back), the Earth is drawn from the package's pictures as before, and the reader sees no error. `earth.stats.tiles` reports the state (`ready`, `level`, `held`, `shown`, `loading`, `failed`, `requested`, and `ahead` while a fly-to fetches the tiles it will need next: [Fly to a place](places.md#fly-to-a-place)). The element fires `chikyu-tiles` once when a manifest has been read.

### In the space view

`<chikyu-space>` takes the same `tiles` attribute (and property) and lays the same tiles over its Earth. Its camera has perspective and can be a few kilometres above the ground, so the level is chosen from the number of pixels a unit of ground covers at the nearest point below the camera, not from the disc's radius. From 3,000 km above the ISS, a pixel of a 600 pixel high view is about 3 km of ground, which needs level 3 (8192). From 150 km it is a few hundred metres, which needs the finest level, 5. A view of the whole Earth needs no tiles and requests none. Only the tiles below the camera are loaded, with the same limit of 48 and the same four seconds. The tiles turn with the Earth and are lit by the same Sun, and nothing is drawn at rest.

The camera is described to the tile maths as a `TilePerspective` (its position in the Earth's own axes, where a point on the ground appears in the box, and which ground is at a point in the box), which `tilesInView` and `pointOnEarth` accept as the `perspective` of a `TileCamera`. `space.stats.tiles` reports the state, and the element fires `chikyu-tiles` once when a manifest has been read.

```html
<chikyu-space texture-base="/textures/" tiles="/tiles/"></chikyu-space>
```

### How far to zoom

The package's own pictures are sharp up to about 5 times zoom, and 5 was the demo's zoom limit. The limit rises in proportion to how much wider the finest day level is than the widest package picture (4096). With the pyramid up to level 4 (16384 wide), that was four times further: 20 times. The pyramid now has level 5 (32768 wide, 8 times the widest picture), so the realistic Earth zooms **eight times further: 40 times**.

At 40 times, a 420 pixel globe has a disc with a radius of 7,800 pixels, and a texel is up to 1.5 CSS pixels wide on an ordinary screen. There is still detail to see, but nothing finer than the source: Blue Marble is 500 m a pixel and level 5 about 1.2 km a pixel, so the source has one level more than the pyramid.

When it finds the tiles, the element reads the finest day level from `manifest.json` and raises its zoom limit from 5 to 20 (for tiles up to level 4) or 40 (up to level 5). It does this by setting its `zoom-max` attribute, which a control bar for the element reads. Without tiles the limit stays at 5. A `zoom-max` that you set yourself is left alone. You need nothing else:

```html
<chikyu-earth-realistic texture-base="/textures/" tiles="/tiles/"></chikyu-earth-realistic>
```

Clouds stay at the package's 2048 pixel picture, because they are soft and NASA no longer serves finer cloud files. City lights go up to level 4 (16384 wide), half the day map's detail, beyond which there is little more to see.

**Clouds fade out as you get closer.** A texel of a 2048 pixel picture is about 20 km of ground wide, so over sharp tiles the clouds would blur the view from a few hundred kilometres up. The cloud layer therefore fades out as its texel becomes much wider than a device pixel. This is calculated from the same pixel scale the tiles use, the Earth's radius in device pixels at a given distance from the camera. A texel is `2π × radius ÷ 2048` pixels wide. The clouds are at full strength while that is 8 pixels or less (2.4 km of ground a pixel) and gone at 32 (0.6 km a pixel).

- `<chikyu-space>` does this for each point of the clouds by its own distance from the camera, so the ground below a camera a few hundred kilometres up becomes sharp while the distant ground and horizon keep their clouds.
- `<chikyu-earth-realistic>` has no perspective, so one pixel scale applies to the whole disc.
- `cloud-fade="16"` removes the clouds at 16 pixels (a smaller number fades them sooner, a larger one later), and `cloud-fade="off"` keeps them at full strength at any zoom. On `<chikyu-earth-realistic>`, `clouds="off"` still turns the layer off.
- `stats.cloudFade` is the fraction shown at the last draw, from 1 to 0: on `<chikyu-space>` for the nearest ground (the point the tile level is chosen for), on `<chikyu-earth-realistic>` for the whole disc.

Nothing is drawn at rest, because the strength changes only when the view does.

## Closer than these tiles

The pyramid stops at day level 5 (about 1.2 km a pixel, from a 500 m source). For closer views, `tiles-finer="gibs"` makes the browser load finer pictures of the land from NASA's Global Imagery Browse Services (GIBS). It is off unless a page sets it, because the page then depends on that service.

```html
<chikyu-earth-realistic texture-base="/textures/" tiles="/tiles/" tiles-finer="gibs"></chikyu-earth-realistic>
```

`<chikyu-space>` takes the same attribute. The default picture is NASA's annual Landsat true-colour mosaic (the layer `Landsat_WELD_CorrectedReflectance_TrueColor_Global_Annual`, Global Web-Enabled Landsat Data, 30 m a pixel, about 40 times finer than level 5). It covers the whole year, so it has no clouds, and it is a single picture, so no date has to be searched for.

**Limits of the Landsat mosaic.**

- **Land only.** The oceans and Antarctica have no picture, and there the package's own picture shows. A survey of the layer on 2026-11-17 (`scripts/finer-coverage.py`, with maps and tables in `docs/coverage/`) found finer pictures for 89% of the land, and for 96% or more in every latitude band from 60 degrees south to 80 degrees north. What is missing is all of Antarctica (about 9% of the land area), between an eighth and a quarter of the land north of 80 degrees (patches of northern Greenland, Svalbard and Franz Josef Land), and the water of large lakes (the Great Lakes, Lake Ladoga), which the layer draws black and the package fills from its own picture.
- **Old.** The newest year is 2000 (the layer also has 1984, 1985, 1988 to 1990, 1998 and 1999), so cities appear as they were then.
- **Visible seams.** It is a mosaic of separate Landsat scenes, so here and there a straight edge in a slightly different colour shows where two scenes meet. One known seam in the 2000 mosaic is about 40 km west of Tokyo (the tile at level 9, row 96, column 568): a straight vertical edge with a dashed band and a different colour on each side. It is in NASA's picture, not caused by the drawing, and the package does not blend it. Blending would need to know where each scene ends, which the tiles do not say, and the colour factors below (0.76, 0.66 and 0.55) apply equally to both sides.

If a seam spoils a view, choose another year with `tiles-finer-date`, or another layer with `tiles-finer-layer` (`today`, or a layer id below). Another year is a separate mosaic made from other scenes, but it has not been checked for the same edge. `tiles-finer-date` picks a year of the layer (`1990-06-01` or `1990-12-01` for 1990). A year the layer does not have gives the newest.

A black pixel marks no data in the service, and Landsat's sea is nearly black, so both are made transparent and the package's own picture shows through. The sea therefore stays the package's blue, and the Landsat picture itself defines the coastline. The colours are multiplied by 0.76, 0.66 and 0.55 (red, green, blue) to match the darker, warmer look of the package's pictures. These are the median ratios, over six places on land, of the mean colour of our level 5 to that of this layer. A wholly black tile counts as no picture and is not shown. A partly black tile is shown with its black part transparent.

`tiles-finer-layer="today"` is the other choice: the daily MODIS Terra true-colour picture (`MODIS_Terra_CorrectedReflectance_TrueColor`, 250 m), showing the Earth as it looked from space yesterday. It is one day of passes by one satellite, with clouds left in and gaps between passes, so the ground is often hidden by cloud. It is a picture of a day, not a map.

- By default it uses the most recent day that has a picture. It searches back from the UTC day before the time shown (a day's passes are not all in yet), requesting the one tile under the middle of the view for one day at a time, newest first, up to 10 days back, and keeps the first day that returns a picture. The result is kept for the session, so moving the view requests nothing again. If none of the ten days has a picture, the package's own tiles stay and no message is shown.
- A day before the layer's first day (2000-02-24 for Terra) is not requested, nor is a day that the layer's list shows as a gap. The capabilities file is never fetched.
- For this layer, `tiles-finer-date` is `latest` (the default, as above), `previous-day` (that day only), `shown` (the UTC day of the time shown) or a day `yyyy-mm-dd`.

Other layer ids also work (the daily true-colour layers below, and `BlueMarble_ShadedRelief_Bathymetry`, a static picture at the resolution of level 5 that is only a stand-in). `landsat` is short for the default layer.

**One daily layer can replace another.** The package has a table of the daily true-colour layers and the days each has, as listed in NASA's capabilities file on 2026-11-17 (`GIBS_DAYS_READ`; the page does not fetch the file). When the requested layer has no picture for a day, the first of these that has one is used instead, for the same day but from another satellite:

| Order | Layer | Days |
| --- | --- | --- |
| 1 | NOAA-20 VIIRS (`VIIRS_NOAA20_CorrectedReflectance_TrueColor`) | from 2018-01-05 |
| 2 | NOAA-21 VIIRS (`VIIRS_NOAA21_CorrectedReflectance_TrueColor`) | from 2023-02-10 |
| 3 | Suomi NPP VIIRS (`VIIRS_SNPP_CorrectedReflectance_TrueColor`) | 2015-11-24 to 2026-11-02, when it ended |
| 4 | MODIS Terra | from 2000-02-24 |
| 5 | MODIS Aqua (`MODIS_Aqua_CorrectedReflectance_TrueColor`) | from 2002-07-03 |

So a request to Suomi NPP for a day after 2026-11-02 gets NOAA-20, and a day in a gap of one layer comes from the next. A layer that is still running is assumed to have every day from its last listed one up to today. A layer that has ended has none after its last. No layer has a picture for a day in the future (when the clock is set ahead), so the newest available day, yesterday, is shown instead. Whenever the picture is not from the requested layer or day, the credit line says so, for example "Shown: NOAA-20 VIIRS, 2026-11-10 (Suomi NPP VIIRS has no picture for that day)." No layer has a picture before 2000-02-24, and nothing is requested.

Nothing is fetched until the view is closer than the tiles underneath can show. Nothing is requested from a daily layer for a day the table says it lacks (before its first day, in a gap, or after the last day of a layer that has ended): that day comes from another layer, as above. A tile that is missing, black, or has not arrived after two seconds is skipped. The coarser picture stays, and the tile is not requested again while it remains in view. `tiles-finer-timeout` (in milliseconds, 2000 by default) gives tiles longer on a slow connection. The same limits apply: 48 tiles, 72 MB, six requests at a time and nothing at rest. An arriving tile fades in over a third of a second, or appears at once with reduced motion. While these tiles are on screen, the element's credit line shows NASA's acknowledgement, plus a line about the data for the Landsat mosaic, or a note when another daily layer or the newest day is shown instead.

The reader's browser requests the tiles from NASA's server directly. The package does not proxy the requests, so NASA's server sees them.

`gibsTiles({ time })` from `@johnmorrisdotca/chikyu-earth/door` gives the same source to a page that builds its own. The realistic Earth ignores it when `data="own"` is set.

## Making them

```sh
python3 -m venv .cache/venv && .cache/venv/bin/pip install pillow
.cache/venv/bin/python -I scripts/make-earth-tiles.py build
```

`pnpm tiles` runs the second command. By default it makes day levels 0 to 4 and night levels 0 to 3 (the 852 files that the published packages read) from the two whole-Earth pictures only. Day level 5 and night level 4 come from the 500 m panels and are made only with `EARTH_TILES_ALL=yes` (`EARTH_TILES_ALL=yes pnpm tiles`), the same setting that makes the Pages site publish them (below). Without it the panels are not even downloaded.

The script downloads the sources once into `.cache/earth-tiles/` (which git ignores), rejects a file whose SHA-256 does not match the one in the script, and writes `.cache/earth-tiles-out/`. With `EARTH_TILES_ALL=yes` it takes about 3 to 4 minutes and downloads about 690 MB the first time (36 MB for the two whole pictures and 652 MB for the 16 panels of the 500 m maps). Every file is kept and checked, so a second run downloads nothing. A failed download is retried three times (after 5 s and then 20 s) before the script gives up. `scripts/earth-tiles-sources.json` lists each file's address and SHA-256.

Each level is resized from the whole source at once, never from smaller tiles, so neighbouring tiles match along their shared edges. Before resizing, the source is padded with its opposite edge, so there is no seam at the antimeridian (-180 and 180 are the same line). Nothing lies beyond the poles, so there the resize simply stops at the top and bottom rows.

The 500 m maps are 86400 × 43200 pixels, 11 GB uncompressed, so day level 5 and night level 4 are resized one panel at a time. Each panel is padded with the edge rows and columns of its neighbours (including across the antimeridian, but not beyond the poles), resized to the part of the level that it covers, exactly 8192 × 8192 for day level 5 and 4096 × 4096 for night level 4 (a whole number of 512 pixel tiles), and cut. Each panel is decoded twice, once for its edges and once for its tiles, so the script uses about 4 GB of memory at a time. The result is identical, pixel for pixel, to resizing the whole map at once.

`pnpm test:tiles` (also a CI step, and part of `pnpm test` where Pillow is installed) cuts a generated 256 × 128 map into 32 pixel tiles. It checks the tile count and size at every level, that no tile edge shows a seam, and that every level matches the same picture cut with the antimeridian moved to the middle. It also cuts a generated 512 × 256 map as eight panels and checks that every tile matches, pixel for pixel, the tile cut from the whole map, so that the joins between panels, the antimeridian and the poles are exact. It also checks that a level wider than the source is rejected.

## Where they are hosted

Tiles are not stored in git, where image history would bloat the repository forever, or in the npm package.

- **The demo site.** `pages.yml` builds the tiles in CI and `pnpm site` copies them to `site/tiles/`. Two caches save work between runs. The built tiles are reused while `scripts/make-earth-tiles.py` and `scripts/earth-tiles-sources.json` are unchanged, so most runs build nothing (the cache key also records whether `EARTH_TILES_ALL` is on). With `EARTH_TILES_ALL` on, NASA's 688 MB of source files are reused while `scripts/earth-tiles-sources.json` is unchanged, so a change to the script alone downloads nothing. The 688 MB is therefore fetched only with the variable on, on the first run after a source changes. With it off, the workflow downloads only the two whole pictures (36 MB). GitHub Pages serves the tiles beside the demo at https://johnmorrisdotca.github.io/chikyu-earth/tiles/ with `access-control-allow-origin: *`. This costs nothing on a public repository and adds 3,412 files and 35.4 MB to the site (a Pages site is limited to 1 GB).

  The levels above day 4 and night 3 are published only when the repository variable `EARTH_TILES_ALL` is `yes` (`pnpm site` reads an environment variable of the same name). Without it the site has 852 files and 10.3 MB, as before. A loader that does not read the manifest's levels (chikyu-earth up to 0.43) would see level 5 in the manifest, ask for it, and fetch the level 4 tile for each quarter of it, drawing a wrong picture. So set the variable only once the pages that read these tiles (including the website's hero) use a release with the newer loader, then run the Pages workflow again.
- **Your own site.** Run the script (or copy the folder from the demo), serve it as static files and give its URL in the `tiles` option. Without the option, or when a tile cannot be fetched, the realistic Earth keeps drawing the package's pictures.

NOTICE.md lists the sources and their terms.
