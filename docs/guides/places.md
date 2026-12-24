---
title: "You are here, and places on the Earth"
section: how-to
order: 19
description: "Mark the reader's location and any number of favourite places on the space view or the realistic Earth. Each has a beam, pin or ring that turns with the Earth, is hidden on the far side and dimmed at night, with names that never overlap, thousands of places in one draw call, crowds grouped with a count, and goToPlace to turn to one. Your page asks for the reader's location; the package stores nothing and sends nothing."
---

`<chikyu-space>` and `<chikyu-earth-realistic>` can mark places on the Earth, such as the reader's location and places they have saved. Each place is a small marker that stands out from the ground, turns with the Earth, is hidden on the far side and keeps its size in pixels at any zoom.

```html
<chikyu-space
  places='[{"id":"me","lon":-79.4,"lat":43.7,"label":"You are here","kind":"here"},{"id":"tokyo","lon":139.69,"lat":35.69,"label":"Tokyo"}]'
  places-look="beam"
  style="width: 420px"
></chikyu-space>
```

| Attribute | Property | Meaning |
|---|---|---|
| `places` | `places` | A JSON array of places, each `{ id, lon, lat, label, kind, color }`, with optional `layer`, `size`, `look` and `namePriority` (below). Setting the property writes the attribute, and an empty list removes it. |
| `place-layers` | `placeLayers` | A JSON object mapping layer names to true or false, such as `{"harbours":false}`, to show and hide layers (see [Layers of places](#layers-of-places)). |
| `places-look` | `placesLook` | `beam` (default): a beam of light rising from the ground, with a ring at its foot. `pin`: a thin stick with a round head. `ring`: only the ring on the ground. |
| `here-city` | `hereCity` | Off by default (`false`). Set the attribute, or set it to `on`, to name each `here` place after the nearest city within 100 km. A number sets that limit in kilometres. Setting the property to `false` turns it off. |

- **Kinds.** `kind: "here"` is the reader's own location: a taller, brighter marker with a gentle pulse at its foot. Any other place is a `favourite`: shorter, thinner and not animated. The colours come from `--chikyu-place-here` and `--chikyu-place-favourite` on the element or the page.
- **Custom colour.** `color` sets one place's colour: a hex colour (`#e8475f`), `rgb()` or `hsl()` with numbers, or a colour name. Any other value is ignored and the kind's colour is used.
- **Markers stand out from the ground.** Near the edge of the Earth a marker leans sideways and its ring is seen almost edge on. Where the reader looks straight down on it, it leans towards the top of the screen instead of shrinking to a dot.
- **Names.** A place's `label` is shown at the top of its marker when there is room, `here` first and then in list order. Names never overlap each other or the names of bodies in the space view. If there is no room for a name, it is left out and the marker is still drawn. Place names take priority over the other layers: marker labels, city names, star names and constellation names all avoid a place's name, its marker and a ringed satellite (see "The order of the layers" in the sky names guide). Names are measured in the page's font.
- **Dimmer at night.** A place on the night side is drawn at half strength and its name slightly dimmed, so it stays readable, with a gradual change through twilight. With `light="lit"` the whole Earth is lit and nothing is dimmed.
- **Nothing at rest.** Places are laid out only when the picture is drawn (because the camera moved, the clock stepped or a setting changed). The pulse is a CSS animation: it never redraws the picture, stops while the element is off screen, and is off for readers who asked for reduced motion.
- **At most 5,000.** A longer list is cut to `MAX_PLACES`. A place with a longitude outside -180 to 180 or a latitude outside -90 to 90 is left out.

## Many places

A page can pass thousands of places at little cost:

```js no-run
const places = shops.map((shop) => ({ id: shop.id, lon: shop.lon, lat: shop.lat, label: shop.name, color: shop.open ? "#7dd3fc" : "#94a3b8" }));
space.places = [...(here ? [here] : []), ...places];
```

- **The first few get markers.** The first `PLACE_MARKS` (32) places in view stand up from the ground with their names: `here` first, then places with a `label`, then the rest, in list order. A named place never loses its name to unnamed places earlier in the list. Put the most important places first.
- **One draw call for the rest.** Every other place is a ring lying on the ground, and all of them are drawn in a single draw call, however many there are. The rings keep their size in pixels, turn with the Earth, fade at its edge, are hidden on the far side and are dimmed on the night side, like the markers.
- **Crowds are grouped.** Places closer than about `PLACE_GROUP_PX` (24) pixels on screen merge into one larger ring with a count beside it. The grid used for grouping is fixed to the ground, so groups turn with the Earth and change only when the zoom changes by about half or double. Zoom in and they separate. The reader's location is never grouped. `groupPlaces` and `groupCell` apply the same rule on a page or a server. Grouping is on by default. `place-groups="off"` (or `placeGroups = false`) gives every place its own ring.
- **What it costs.** `stats.places` has these counts:

  | Field | Counts |
  | --- | --- |
  | `places` | places passed in |
  | `hidden` | of those, places left out because their layer is off |
  | `shown` | places in view, including those in groups |
  | `marks` | places with their own marker |
  | `labels` | places with a name |
  | `sprites` | rings in the picture's one draw call (0 when the picture cannot draw them) |
  | `dots` | rings drawn as small circles in the page instead |
  | `groups` | rings that are groups |
  | `omitted` | places in view for which there was no room |
  | `renders` | times the places were laid out |

  Without three.js's `Points` (in a three.js subset that omits it) the picture cannot draw the rings, so the element draws them as small circles in the page, at most `PLACE_DOTS` (600). These fade at the Earth's edge and dim at night like the rings. Places in view beyond that limit are counted in `omitted`, and the element fires `chikyu-places-unavailable` once when that happens (`detail.reason` says why, `detail.omitted` how many). It does not fire just because `Points` is missing, and does not fire again. Every place that is left out is counted.

## Pressing a place

Pressing a place's marker (its stick or foot) or its ring, without dragging the view, fires `chikyu-place-click` with the place's `id` and `kind`, so the page does not need to measure the markers:

```js no-run
space.addEventListener("chikyu-place-click", (event) => {
  const { id, kind, layer, label, lon, lat, x, y } = event.detail;
  console.log(id, kind, layer, label, lon, lat, x, y);
});
```

- **Event details.** `id` and `kind` (`here` or `favourite`) are always present, along with `layer`, `label`, `lon`, `lat`, and `x` and `y` (where the press was, in CSS pixels inside the element). Only places drawn in the last picture can be pressed: not one in a hidden layer or on the far side, and nothing between a change to the list or a layer switch and the next draw.
- **Within 12 pixels.** A press can hit a marker's stick anywhere from foot to top, or a ring. A group of places is not a place and fires nothing. `chikyu-satellite-click` and `chikyu-body-click` still fire as before: this event is in addition to them, and a satellite's dot is reported first.
- **Nothing at rest.** The element only looks for a place when the reader presses, using the last picture drawn.

## Selecting a place with the keyboard

With `<chikyu-space>` or `<chikyu-earth-realistic>` focused (by Tab or a click), `P` moves to the next place in the picture from the left, `Shift`+`P` to the previous one, and `Enter` fires the same `chikyu-place-click` as a press, with the place's `id`, `kind` and `label`, and `x` and `y` at its foot. `Escape` deselects. The arrow keys, `+`, `-`, `0`, `Home`, `Space`, the ride keys `W`, `A`, `S`, `D`, `R`, `F` and `C` for constellations work as before. Keys pressed with `Ctrl`, `Cmd` or `Alt` are left to the browser.

- **The selected place.** A white ring with a dark edge marks it. The ring turns with the Earth, so you can move the view with the arrow keys while a place is selected. It is drawn in the page, so the picture is not redrawn.
- **Screen readers.** The element announces the place's name through its own live region: "Osaka, 2 of 5" (`label`, or `id`), in Japanese when the page's `lang` is Japanese. An element with places has the role `group` rather than `img` (screen readers skip the contents of an image), unless the page set its own `role`. With no place in view it says "No places in view".
- **Which places.** Those that can be pressed: markers and rings in view, not on the far side and not in a hidden layer. A place inside a group can be selected once you zoom in enough to split the group (`+`). When nothing is selected, or the selected place has left the picture, `P` starts from the leftmost place and `Shift`+`P` from the rightmost.
- **Deselecting.** The place is deselected when the element loses focus, on `Escape`, or when its `id` is no longer in the list. `Enter` on a place that has turned out of view fires nothing and announces that.

## A look and size for each place

A place can look different from the others, for example a short mark for a harbour beside a city, while "You are here" stays a tall beam:

```js no-run
space.places = [
  { id: "me", lon: -79.4, lat: 43.7, label: "You are here", kind: "here" },
  { id: "cavan", lon: -123.1, lat: 49.29, label: "Vancouver harbour", size: "small", look: "ring" },
];
```

- **`size: "small"`** gives a stick about half as long and a ring about 30% smaller than the kind's normal size. A number sets the ring's radius in CSS pixels, from 1.5 to 14 (`MIN_PLACE_RING`, `MAX_PLACE_RING`), for a page that sizes places by its own data: see [marks from your page's list](page-marks.md). The default is the kind's size.
- **`look`** is `beam`, `pin` or `ring`, and overrides `places-look` for this place. Without it, the place uses `places-look`.

## Layers of places

Give places a `layer` (your own name, up to 40 letters) and show or hide layers with `place-layers`, so the page passes the list once instead of building a new one for every change:

```js no-run
space.places = [...spaceports.map((p) => ({ ...p, layer: "spaceports" })), ...harbours.map((p) => ({ ...p, layer: "harbours", size: "small" }))];
space.placeLayers = { harbours: false };
space.setPlaceLayer("harbours", true);
```

- **Shown by default.** A place with no layer is always shown, as is a layer that `place-layers` does not mention. Only `false` hides a layer. `placeLayers` returns the current settings, and `setPlaceLayer(name, shown)` changes one and keeps the others.
- **Hidden completely.** A place in a hidden layer is not drawn, named, grouped or pressable, and does not count towards `PLACE_MARKS`. `stats.places.hidden` counts these, and `stats.places.places` is still the number passed in. `readPlaceLayers` and `shownPlaces` apply the same rules on a page or a server.
- **No fetching.** The package loads nothing for a layer. A page that fetches a layer's places when it is switched on passes them in itself.

## Names that give way to city names

City names normally avoid a place's name. With `namePriority: "low"` it is the other way round: the place's name is laid out after the city names and left out where it would overlap one, though its marker is still drawn:

```js no-run
space.places = [{ id: "cape-canaveral", lon: -80.58, lat: 28.39, label: "Cape Canaveral", layer: "spaceports", namePriority: "low" }];
```

- **After cities, before other names.** Sea, country and star names still avoid a low-priority name once it is placed.
- **Cities first.** With `city-names` on, city names stay where they would be without the place, and the place's name uses the space left over, or is left out if there is none. With `city-names` off, the name is placed like any other.
- **Still nothing at rest.** Low-priority names are placed in the same draw as the others, and again only when the city names change.

## Go to a place

`goToPlace` turns the view to bring a place to the middle, at a pace a reader can follow (at once with reduced motion). Identify the place by `id` or label:

```js no-run
const place = await space.goToPlace("tokyo");
if (!place) console.log("no such place");
```

- **Zoom is unchanged.** Only the view's rotation changes. Zoom separately if you want to.
- **The camera must be on the Earth.** In the space view, while riding or looking at another body, nothing moves and the call resolves to `undefined`.
- **Tilt is limited to 90 degrees** either way from `center`, as when dragging, so a place more than 90 degrees of latitude from `center` only comes as close to the middle as that allows. Set `center` near the reader's location.
- **A new destination curves the turn.** Calling `goToPlace` during a turn does not stop and restart it: the view keeps its speed and direction and curves smoothly towards the new place (on both elements, and into and out of a `flyTo`).
- **A signal stops it.** `goToPlace(text, { signal })` takes an `AbortSignal`. Aborting it, or touching the view, stops the turn where it is. The call still resolves to the place once the turn has started.

## Fly to a place

In the space view and on the realistic Earth, `flyTo(lat, lon, options)` moves the camera to a place in two parts. First **across**: the Earth turns under the camera, at the current height, along a great circle until the place is below. Then **down**: the camera descends to `height` kilometres above it (30 by default, which shows a whole city and stays sharp with the finer 30 m pictures). The returned promise resolves when the move ends:

```js no-run
const space = document.querySelector("chikyu-space");
space.setAttribute("tiles-finer", "gibs");
const end = await space.flyTo(35.69, 139.69, { height: 30 });
console.log(end.reason, Math.round(end.heightKm), end.held); // "arrived" 30 null
```

- **One part at a time.** `phase: "across"` only turns, `phase: "down"` only descends, and `"both"` (the default) does one then the other, so a page can take a reader there one press at a time.
- **A new move curves the current one.** Calling `flyTo` or `goToPlace` during a move does not stop it abruptly: the camera keeps its speed and direction and curves into the new path. An interrupted descent slows to a stop without reversing before the new move goes across. The replaced move resolves with `"redirected"`.
- **User input stops it.** A drag, pinch, wheel or key on the view, or `signal` (an `AbortSignal`), stops it at once with `"stopped"`. So do starting a ride and removing the element from the page.
- **How low it goes.** The camera descends all the way only over land with `tiles-finer` on, between 60 degrees south and 80 degrees north, where finer pictures exist. Over the sea, Antarctica and the far north, or without `tiles-finer`, it stops at 400 km (`FLY_FLOOR_KM`), as low as the package's own pictures stay sharp, and `held` is `"no-finer"`. A `zoom-max` set by the page also limits it (`held` is `"zoom-max"`). It never goes below 15 km (`FLY_MIN_KM`).
- **Zoom follows.** After a fly-to has gone below about 320 km, the zoom range extends as low as the camera went, so a reader can zoom out and back in. Auto-turn is paused, so the place stays below.
- **Reduced motion.** With reduced motion, `smooth: false`, or a picture that is not yet live, the camera goes straight to the destination and height.
- **Events and stats.** `chikyu-fly-start` (`{ lon, lat, phase, heightKm, held }`) and `chikyu-fly-end` (the value `flyTo` resolves to) fire. `stats.fly` reports whether a move is running and in which part, the current height, what limited the last descent and how many moves were replaced. A move requests one frame at a time, at the view's frame limit, and none once it ends.
- **Tiles are fetched ahead.** During a move, the tile set also fetches the tiles for where the camera will be 600 ms later (`TILE_AHEAD_MS`), after the tiles in view and at most one level finer than the view's. They are held but not drawn until needed, count against the same memory budget, and are reported in `stats.tiles.ahead` (`requested`, and how many are `ready`). The next level is then ready as the camera arrives, so the picture sharpens without a blurry step. Nothing is fetched ahead at rest.
- **On the realistic Earth.** `<chikyu-earth-realistic>` has the same `flyTo`, with the same parts, redirects, signal, lower limit, events and `stats.fly`. Its disc has no camera, so its height is the height from which a camera with the space view's field of view would see the ground at the same size (`stats.fly.heightKm`, about 22,000 km at Fit in a 720 by 560 box). The descent stops at the zoom limit: `zoom-max`, which a tile set raises to 20 or 40, is about 550 km in that box, and `held` is `"zoom-max"`. The pan is kept, so the place comes to the middle of the disc where the page put it. Its `goToPlace` reports its steps with the reason `"place"`, as before, and `flyTo` with `"fly"`.
- **Pure functions.** `planFly`, `flyAt` and `flyStateAt` in `@johnmorrisdotca/chikyu-earth/space` compute the move, for a test or your own camera. The turn and the height are each a quintic that starts from the camera's current speed and acceleration, so speed and direction stay continuous when the destination changes.

## The reader's location

The package never asks the browser for the reader's location. Your page does, and only when the reader asks:

```js no-run
import { nearby } from "@johnmorrisdotca/chikyu-earth/markers";

const space = document.querySelector("chikyu-space");
document.querySelector("#here").addEventListener("click", () => {
  navigator.geolocation.getCurrentPosition((position) => {
    const at = nearby({ lon: position.coords.longitude, lat: position.coords.latitude });
    space.places = [{ id: "here", lon: at.lon, lat: at.lat, label: "You are here", kind: "here" }];
  });
});
```

- **Ask on a press.** Call `getCurrentPosition` from the reader's click, so that the browser's prompt follows their request. Give them a way to remove the place again (`space.places = []`).
- **Round it.** `nearby(point, km)` snaps a location to a grid about `km` kilometres across (10 by default), so the marker never reveals a street. Round it before you draw or store it.
- **Keep it on the device.** The element stores and sends nothing. Do not put the reader's location in the page URL or send it to a server unless they choose to share it. The demo keeps it only in the open page, and it is gone when the page is closed.

## The nearest city's name

`here-city` names each `kind: "here"` marker after the nearest city, in the page's language. It is off by default, and nothing from kuni is loaded until it is on and a `here` place is set.

```html
<chikyu-earth-realistic here-city places='[{"id":"me","lon":139.69,"lat":35.69,"kind":"here","label":"You are here"}]'></chikyu-earth-realistic>
```

- **Off by default** (`hereCity` is `false`). Favourites are never renamed.
- **Distance limit.** A bare attribute, or `on`, uses 100 km (`HERE_CITY_KM`). `here-city="40"` looks within 40 km only. The maximum is 20,000 km (`HERE_CITY_MAX_KM`). A city beyond the limit is not used, and the place keeps its own `label`.
- **Which cities.** It searches kuni's capitals, other cities with a million people and cities of 100,000 or more, then the smaller cities of at most two countries (`citiesOf`, one file each, cached and not fetched again). The first country is that of the nearest city in those three tiers, however far it is. A second is added only when it also has one of those cities within the limit, which handles places near a border. A town nearer than the big city wins, as long as it is within the limit. The name is in English, or on a Japanese page kuni's short Japanese name if it has one, otherwise the full Japanese name.
- **Your list is unchanged.** `places` keeps the label you set. Only the drawn name changes. `goToPlace` still finds the place by that label or its id.
- **Nothing at rest.** The name is computed when the places, language or limit change, and once when the city data arrives, but not while the picture is still.

## Favourite places

A favourite is any place without `kind: "here"`. The package has no saved list and no picker. Your page builds the reader's list (from its own search, or kuni's cities), stores it wherever it likes, and passes the whole list in each time it changes:

```js no-run
const saved = [{ id: "tokyo", lon: 139.69, lat: 35.69, label: "Tokyo" }, { id: "cairo", lon: 31.24, lat: 30.04, label: "Cairo" }];
space.places = [...(here ? [here] : []), ...saved];
```

- **Your page decides where to store it.** A site with accounts can keep it in the reader's account. The demo keeps the chosen cities in the page URL (`fav=Tokyo,Cairo`), so a link opens with them, but never puts the reader's location there.
- **Less prominent than here.** Favourites are shorter, thinner and not animated, so the reader's location stands out. Where names crowd, `here` takes priority.

## The parts that need no browser

`@johnmorrisdotca/chikyu-earth/markers` has pure functions for a page that draws places itself, or for a server:

| Function | What it does |
| --- | --- |
| `readPlaces`, `cleanPlaces` | make a list safe to draw |
| `readPlaceLayers`, `shownPlaces` | read the layer switches and return the places they leave |
| `nearby` | rounds a location to a grid |
| `orthoView` | describes a straight-on view from its centre point, radius and box |
| `layoutPlaces` | computes where each marker and name go in a picture from a `PlaceView`, and, given `sun`, how far into the night each place is |
| `groupPlaces`, `groupCell` | group crowded places for an Earth of a given width in pixels |
| `readHereCity`, `hereCityLabels` | find the nearest city's name for a `here` place from a list that has `nearest`, within a distance limit |
