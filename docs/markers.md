# Markers

`@johnmorrisdotca/chikyu-earth/markers` puts your places on the globe, on both the flat `<chikyu-earth>` and `<chikyu-earth-realistic>`. Chikyu includes no list of cities or stadiums: you supply your own, and the demo shows a few (city centres and stadiums, with coordinates from Wikidata, CC0).

![Cities and stadiums marked on the Earth from space](images/markers-desk.png)

```ts
import { attachMarkers } from "@johnmorrisdotca/chikyu-earth/markers";

const earth = document.querySelector("chikyu-earth-realistic")!; // or "chikyu-earth"
const markers = attachMarkers(earth, { maxLabels: 24, clusterRadius: 28 });

markers.addAll([
  { id: "tokyo", lon: 139.69, lat: 35.69, label: "Tokyo", group: "Cities", data: { population: 14_000_000 } },
  { id: "wembley", lon: -0.28, lat: 51.56, label: "Wembley Stadium", group: "Stadiums", icon: "diamond", color: "#ffb454" },
]);
markers.update("tokyo", { color: "#fff" });
markers.hideGroup("Stadiums");
markers.remove("tokyo");

earth.addEventListener("chikyu-marker-click", (event) => console.log(event.detail.marker?.data));
```

`attachMarkers` needs the element to be in the page. It returns the controller, and `markers.detach()` removes everything it added.

## A marker

Each marker has an `id` (your own, unique), `lon` and `lat` in degrees, and any of: `label` (shown beside the dot when there is room, and its name for a screen reader), `description` (a sentence that a screen reader says instead of the label), `color` (any CSS colour), `icon` (`dot`, `ring`, `square`, `diamond` or `triangle`), `size` (4 to 32 pixels, default 8), `group`, `priority` (a higher one keeps its label when labels are crowded), `from` (the globe's radius in pixels from which it is shown) and `data` (your own, returned in every event).

## Groups

`groups()` lists the groups with their counts and whether each is shown, and `showGroup`, `hideGroup` and `toggleGroup(name, force?)` change that. A hidden group's markers are not drawn, labelled, clustered or listed for screen readers.

## Long lists

`spreadMarkers(places, gap?)` is for a list too long for the globe, such as every airport. It fills in each marker's `from`, so that a small globe shows the places of the highest `priority`, each at least `gap` pixels (40) from the next, and more appear as the reader zooms in. These markers never join a cluster.

```ts
import { attachMarkers, spreadMarkers } from "@johnmorrisdotca/chikyu-earth/markers";
import { AIRPORTS } from "@johnmorrisdotca/chizu/airports"; // busiest first

const markers = attachMarkers(document.querySelector("chikyu-earth")!);
markers.addAll(spreadMarkers(AIRPORTS.map(({ code, lon, lat }, i) => ({ id: code!, label: code!, lon, lat, priority: -i }))));
```

## Behaviour

- **They follow the globe.** A marker turns, zooms and pans with it, is hidden on the far side, and fades over the last stretch before the edge.
- **Crowded places become a cluster.** Markers closer than `clusterRadius` pixels (28) share one disc with a count, and separate as you zoom in. Clicking a cluster reports the ids in it, and zooming is up to you.
- **Labels make room.** At most `maxLabels` (24) are shown. Each goes to the right of its dot, or else left, above or below, never over another label and never outside the globe's box. The highest `priority` gets the space.
- **Events** on the element (they bubble): `chikyu-marker-hover`, `chikyu-marker-click` and `chikyu-marker-focus`, each with `detail: { marker, x, y, cluster? }`. `marker` is your object with your `data`, or `null` for a cluster, where `cluster` lists the ids. `x` and `y` are CSS pixels in the globe's box. A drag that turns the globe is not a click. The element has `data-marker-hover` while a place is under the pointer.
- **Screen readers and the keyboard.** Every label shown is a real button that Tab reaches (`aria-label` is the description or label). Enter fires `chikyu-marker-click`, and focus fires `chikyu-marker-focus`. A visually hidden list names every place (up to 200, and beyond that, how many there are) and is rebuilt only when the markers change.

## Performance budget

Markers cost one 2D canvas pass and a few buttons, never a visible DOM element per place:

| | How | The test |
|---|---|---|
| One pass for many markers | every dot, ring and cluster is drawn in one pass into one 2D canvas; markers are grouped into clusters with one pass over a grid | 5,000 markers: under 10 ms for a view change on the flat globe (`e2e/markers.demo.ts`) |
| Few DOM nodes | a pool of at most `maxLabels` buttons, moved with `transform`; no other visible element per place; text widths are measured on the canvas, so placing a label reads no layout | 5,000 markers: at most 24 buttons exist |
| Drawn with the Earth, not on its own | the realistic Earth tells the markers where the disc is at each draw; the flat globe, after each redraw | a 5,000-marker drag: marker renders are at most the Earth's draws, and the Earth is drawn at most 30 times a second |
| Nothing at rest | no timer, no frame of its own | 0 renders, 0 GL draws, 0 frame requests in 2 s |
| Nothing out of sight | the Earth stops publishing its pose while paused | 0 marker renders while scrolled away |
| The same canvas budget | 4096 a side and 6 million pixels, ratio 2 (`canvasRatio`) | unit test |

The package uses a 2D canvas rather than instanced WebGL points because the same code must serve the flat SVG globe, which has no WebGL. A 2D pass of a few thousand dots is as cheap as an instanced draw at these counts, and adds no second GPU path.

The pure functions (`project`, `projectAll`, `clusterPoints`, `placeLabels`, `spreadMarkers`, `canvasRatio`) can be imported on a server and have unit tests (10,000 markers are clustered and labelled in about 2 ms).
