# The realistic Earth

`@johnmorrisdotca/chikyu-earth/realistic/element` registers `<chikyu-earth-realistic>`: the Earth as it looks from space, with its day side, a night side lit by cities, a drifting cloud layer, sun glint on the sea, a thin atmosphere at the rim, and the line between day and night where the Sun puts it at the time you give (now, by default). It is an optional entry point: the flat `<chikyu-earth>` needs neither three.js nor any picture, and a page that never imports this one pays nothing for it.

![The realistic Earth, Asia and the Pacific by day, with clouds and the sun glint](images/realistic-desk.png)

## Install

```sh
npm install @johnmorrisdotca/chikyu-earth three @johnmorrisdotca/kazoku-ui
```

`three` (r160 or later) is an optional peer dependency that only this entry point and the space view need. `@johnmorrisdotca/kazoku-ui` is installed with the package. The types for three.js come from `@types/three`.

```html
<script type="module">
  import "@johnmorrisdotca/kazoku-ui/view-controls/define";
  import "@johnmorrisdotca/chikyu-earth/realistic/element";
</script>

<chikyu-earth-realistic id="earth" texture-base="/textures/" tabindex="0"></chikyu-earth-realistic>
<kazoku-view-controls for="earth" address controls="advanced" tilt-max="90" speed="0.004178" autoplay></kazoku-view-controls>

<script type="module">
  const earth = document.querySelector("chikyu-earth-realistic");
  document.querySelector("kazoku-view-controls").addEventListener("kazoku-viewchange", (event) => {
    earth.setView(event.detail, event.detail.final);
  });
</script>
```

The element has drag, pinch, wheel and keyboard controls built in (0.1 to 5 times, or 40 with `tiles`; `controls="none"` removes them), so the bar above is only needed for buttons and a view saved in the address, and your page applies its events. The view works like the flat globe's: `setView(view, final)` takes the shared controls' `{ yaw, tilt, zoom, panX, panY }`, and `center` is where it starts. A page that wants the flat look keeps a `<chikyu-earth>` too and shows one or the other (the demo's Line, Thick and Realistic buttons do exactly that, and keep the camera when the choice changes).

## The pictures

Nothing is fetched except these pictures, from `texture-base` (a folder URL). The package includes them in `dist/textures/`, 1.6 MB in all, and the demo copies them beside its page. If you use a bundler, copy that folder to where your static files are and set `texture-base`. Without the attribute, the element looks next to its own module (`../textures/`), which suits a page without a bundler or a CDN that serves the package's files.

| Layer | Widths (a picture is 2:1) | What it is |
|---|---|---|
| `day` | 1024, 2048, 4096 | Blue Marble with topography and bathymetry, September |
| `night` | 1024, 2048 | Black Marble 2016, the cities' lights |
| `clouds` | 1024, 2048 | Blue Marble clouds |
| `water` | 1024, 2048 | where the sea and lakes are, for the sun glint (made from the day picture) |

All are NASA public-domain images (credits in [NOTICE.md](../NOTICE.md)); `pnpm textures` rebuilds them from the sources.

**Small first, sharper on zoom.** The 1024 pictures load first (about 230 KB), and the globe is drawn as soon as they arrive. After that, each layer keeps the smallest width that gives about three texels of the whole circumference for each pixel of the disc's radius (`chooseTier`): at 420 px on an ordinary screen that is 1024, a zoom of 2 or a Retina screen needs 2048, and a zoom of 5 needs 4096. A larger picture is fetched and decoded off the main thread and swapped in when ready, and the smaller one is released. When you zoom out, the larger one is kept for 4 seconds in case you zoom back in, then freed.

**Limits.** No texture is wider than 4096 (a day picture at 4096 takes about 43 MB on the GPU with its mipmaps, and the other layers are 2048 or less). `max-texture` lowers the limit, and a device that reports 2 GB of memory or less stops at 2048.

**Finer tiles up close.** Past a zoom of about 5, the 4096 picture blurs. With `tiles="/tiles/"` (a folder URL with a `manifest.json`), the element loads only the 512-pixel map tiles in view, from level 3 (8192 across) to level 5 (32768), over these pictures. It keeps at most 48 of them (about 70 MB of graphics memory) and frees the rest after 4 seconds. The pictures above remain as the far view, and as the fallback when the option is missing or a tile fails. The zoom limit then rises from 5 to 40 (the tile set decides: 20 for a set that stops at level 4). For how the level is chosen, the memory budget, what is not tiled, and how to make and serve a set, see [Sharp Earth maps, cut into tiles](guides/earth-tiles.md).

## Attributes and properties

| | |
|---|---|
| `center="lon,lat"` | where the view starts (0,0 if left out, as in the flat element) |
| `time="2026-06-21T12:00Z"` | the time shown; `now` (the default) follows the clock |
| `speed="86400"` | simulated seconds per real second, starting from the time shown: `1` is real time, `0` is paused, `3600` is an hour a second, `86400` a day a second, and negative values run backwards. If left out, the clock follows `time`: real time for `now`, paused for a date. Same name as on `<chikyu-space>`; see [the guide](guides/time-and-play.md) |
| `camera="ground"` | how the camera is fixed: `space` (the default: against the stars, so the Earth turns beneath it), `ground` (over a place on the ground) or `sun` (on the Sun's side, so the line between day and night stays in the same place on screen); see [the guide](guides/full-screen-and-camera.md) |
| `cloud-drift="1.5"` | degrees an hour that the clouds drift east over the ground (default 0: the picture is one snapshot, not a forecast) |
| `cloud-fade="8"` | the clouds fade out as their texels grow wider than a device pixel, and disappear at this many pixels (default 32); `off` keeps them at any zoom; also on `<chikyu-space>`; see [the guide](guides/earth-tiles.md) |
| `air="light"` | the quality and cost of the atmosphere: `full` (12 samples along the ray, 4 toward the Sun) or `light` (6 and 2); `light` by default on a small or slow device; also on `<chikyu-space>`; see [the guide](guides/full-screen-and-camera.md) |
| `air-thickness="3"` | how many times its real thickness the air is drawn, from `1` (true) to `5` (default `3`), so that the ring round the Earth is visible at whole-Earth zoom, where the real 100 km shell is only a pixel or two wide. The physics and colours are the same, spread over a thicker shell. Above 1, the element says so under the picture: "The air is drawn 3 times its real thickness so it can be seen." (`air-label="off"` removes the line, for a page that says it itself). Also the property `airThickness`; also on `<chikyu-space>`; see [the guide](guides/full-screen-and-camera.md) |
| `immersive` | full screen: the element fills its box in any shape, the wheel alone zooms and a touch drag turns; see [the guide](guides/full-screen-and-camera.md) |
| `clouds="off"`, `lights="off"` | turn off the cloud layer or the night lights |
| `texture-base`, `max-texture` | where the pictures are, and the widest one to use |
| `tiles` | where a tile set is (a folder URL with `manifest.json`); finer tiles load for the part in view. A `max-texture` under 4096 turns them off |
| `max-ratio` | the most device pixels per CSS pixel at which the canvas is drawn (at most 2; `0.5` draws at half size and scales up, for a background). Read when the element connects, and the shared renderer keeps it for the whole page |
| `live-seconds` | the longest the Sun and clouds go without being updated when `time` is `now` in real time (default 60). With satellites shown, or the globe zoomed in, the picture updates each time the fastest-moving object has moved half a pixel, between once and `smooth-fps` times a second. Faster than 60 times real time, an update comes as often as the Sun's turn moves a pixel, 1 to 30 times a second |
| `smooth-fps` | the most updates a second at real time (the property `smoothFps`): 1 to 30, default 15; half as many on a small device or a low battery, and one a second with reduced motion. Faster than that, up to 60 times real time, a picture that moves more pixels a second than this is updated once a pixel, up to 30 times a second |

Properties: `time` (a number of milliseconds, a `Date` or `"now"`; it reads `"now"` while following the real clock, and otherwise the time reached), `speed`, `centre`, `clouds`, `lights`, `tiles`, `view` and `stats` (with `stats.tiles` and `stats.fly`). Methods include `goToPlace(text, { smooth, signal })` and `flyTo(lat, lon, { height, phase, smooth, signal })` ([Fly to a place](guides/places.md#fly-to-a-place)). Events:

- `chikyu-ready`
- `chikyu-fly-start` and `chikyu-fly-end` (a fly-to)
- `chikyu-timechange` (`{ time, running }`: at most four a second while the clock runs, none from a hidden tab, and one with `running: false` when it stops)
- `chikyu-unavailable` (WebGL is missing or a picture would not load; see `detail.reason`)
- `chikyu-tier` (`detail.layer`, `detail.width`)
- `chikyu-tiles` (a tile set has been read; `detail.layers` has the finest width of each)

`data-state` is `loading`, `live`, `lost` or `unavailable`.

**Draws.** Changes made in one task (setting `time` and calling `setView` together) cause one draw.

**Strict Content-Security-Policy.** The elements write their styles as constructable stylesheets, which `style-src 'self'` allows. A browser without them gets a `<style>` with the element's `nonce` attribute, so a page can allow it by nonce.

**Sharing the page's renderer.** `setSharedRenderer(renderer)` (from `@johnmorrisdotca/chikyu-earth/realistic/element`, called before the first element connects) gives the Earth and the space view a renderer made with kazoku-ui's `createSharedRenderer`, so a page that draws other things with it keeps one WebGL context. Your page owns that renderer: its `maxRatio` applies, and the elements never dispose of it.

## Where the Sun is

`subsolarPoint(ms)` (exported from `@johnmorrisdotca/chikyu-earth/realistic`, no browser needed) returns the point where the Sun is directly overhead: its latitude is the Sun's declination, and its longitude moves west 15 degrees an hour. It uses NOAA's solar calculator (after Meeus), tested against the almanac to 0.05 degree: the equinoxes at 0, the solstices at 23.44, 2 November 2026 at -14.8, and the equation of time in the longitude. The light comes from that point, and the terminator is soft, with a warm dusk band. The view turns the same way as the Earth, so the controls' Auto-turn at `0.004178` degrees a second holds the day-night line still on screen while the land turns under it.

## Performance budget

The 3D view is lightweight by design, and `e2e/realistic.gl.ts` checks each row below (`pnpm test:demo`, software WebGL in Chromium):

| | How | The test |
|---|---|---|
| Nothing drawn at rest | no animation loop: a draw happens only when the view, the time or a texture changes | 0 draw calls and 0 `requestAnimationFrame` calls in 4 s |
| At most 30 draws a second | changes close together are combined into one draw (`createGate`, 33 ms), 20 a second on a small device and 15 on a low battery | a drag at 125 moves a second: 29.3 draws a second; 2,700 `setView` calls in 2 s: 59 draws |
| A slow Auto-turn is free | a change smaller than half a pixel is not drawn | 0 draws and 0 frames in 6 s of Auto-turn at the Earth's rate |
| One WebGL context | kazoku-ui's shared renderer | `contexts` is 1 |
| Canvas cap | 6 million pixels, 4096 a side, ratio 2 | a 5K screen at ratio 2 gets 3264 x 1835 = 5.99 MP |
| Texture limits | 4096 at most, only what the zoom needs, freed afterwards | each layer adds one texture while zoomed, and the count returns to the start afterwards |
| Paused out of sight and in a hidden tab | the renderer's `IntersectionObserver` and `visibilitychange` | 0 draw calls and 0 frames while scrolled away or hidden; draws again on return |
| Freed on removal | geometry, materials, textures and the context itself | after `remove()`: 0 buffers, 0 programs, none of the element's picture left; and it can be added again |
| Context loss | the renderer prevents the default and uploads the pictures again; if the browser never restores a context, the renderer makes a new one after a few seconds (kazoku-ui `restoreMs`) | lost: nothing drawn and the overlay hidden; restored (or recreated on a new canvas): drawn again, not black, no error; if no context can be made, `chikyu-unavailable` |
| No WebGL | `chikyu-unavailable`; the demo shows the line globe | tested with `getContext` returning null |
| Reduced motion | no Auto-turn (the controls), no animation of its own | the whole suite runs with `reducedMotion: reduce` |
| A 10-minute soak | `pnpm test:soak` turns, zooms, re-times and toggles for `SOAK_MINUTES` | JS heap, GPU objects, canvas and draws are checked at the end against the start (numbers in the changelog) |

The element's own JavaScript is small: the element, the Sun calculation, the scene, the shaders and kazoku-ui's shared renderer are 22.6 KB minified (9.2 KB gzipped), and your page supplies three.js. A page that passes in only the parts it uses (`setThreeLoader(() => import("./three-subset"))`, see `demo/three-subset.ts`: `Texture`, `BufferGeometry`, `BufferAttribute`, `ShaderMaterial`, `Group`, `Mesh`, `Scene`, `OrthographicCamera`, `Vector3`, `WebGLRenderer` and five constants) ships about 188 KB of three.js gzipped (736 KB minified) instead of all of it.

## One context per page

There is one WebGL context per page. With several `<chikyu-earth-realistic>` elements on a page, the one you last touched is live and the others are empty until you touch them. For a wall of globes, use kazoku-ui's renderer directly.

## Satellites on the realistic Earth

The realistic Earth draws satellite groups with the same calls as `<chikyu-space>`: `setSatellites(group, satellites, style)`, `showSatellites`, `focusSatelliteGroup`, `satelliteGroups`, `selectSatellite`, `selectedSatellite`, `satelliteInfo`, the event `chikyu-satellite-click` and `stats.satellites`. A group is one draw call, so all groups can be on at once. The Earth hides satellites that are behind it, and above `MAX_SATELLITE_SPEED` each satellite is drawn as a short streak along its orbit. See [Full screen, the camera in the stars and every satellite](guides/full-screen-and-camera.md).
