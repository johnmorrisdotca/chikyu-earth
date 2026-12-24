---
title: "Your own data: the data door"
section: how-to
order: 15
description: How to give the package your own map of the Earth or orbit data as a source with its own licence and credit, how to turn one off, and how a page shows whose data is on screen. Your sources may be non-commercial or share-alike, and the credit line then says so.
---

The package draws, and you can bring the data. `@johnmorrisdotca/chikyu-earth/door` is the way to give it a finer map of the Earth or a list of satellite orbit data, and the same door reports whose data is on screen. With no source, the package draws from its own data as before: the whole-Earth pictures and the finer map tiles cut from NASA's maps (`OWN_SOURCES`, written from `NOTICE.md`). The package includes only data that is clearly free to redistribute. A source of yours may be non-commercial or share-alike, and the credit line shows that beside the licence.

The types (`SourceInfo`, `Licence`, `RecordSource`, `TileSource`, `Credit`, `MapPlace`, `ImageTile`) and four small functions (`validateSource`, `creditLine`, `loadRecords`, `createTileStore`) form the family's data door, a single file copied unchanged into each package (`src/data-door.ts`, from kazoku-ui's `templates/data-door.ts`). The door re-exports them, so one import is enough.

## Describing a source

`info` identifies the source: an `id` (lower-case letters, digits and hyphens, unique in the view, and not one of the package's own, `chikyu-pictures` or `chikyu-tiles`), a `name` and a `credit` in English and Japanese (neither empty), the `licence` (a name and a link, with `nonCommercial` or `shareAlike` where they apply), the source's page and the date it was retrieved.

```js
import { createSourceBook, creditLine, mapKeys, mergeElementSets, ownCredit } from "@johnmorrisdotca/chikyu-earth/door";

// A map of your own: here a day picture with no pictures behind it, only the keys it would answer. A real one fetches tiles, and says whose they are and under what licence.
const info = (id, name) => ({
  id,
  name: { en: name, ja: "私のデータ" },
  credit: { en: `${name}, A. Person (2026)`, ja: `私のデータ（A. Person、2026年）` },
  licence: { name: "CC BY-NC 4.0", url: "https://creativecommons.org/licenses/by-nc/4.0/", nonCommercial: true },
  url: "https://example.org/mine",
  retrieved: "2026-11-11",
});
const myMap = {
  kind: "tiles",
  layer: "day",
  info: info("my-map", "My map"),
  need: (place, detail) => mapKeys(place, detail, undefined, "mine/"),
  load: async () => ({ width: 512, height: 512, image: { width: 512, height: 512 } }),
  bytes: (tile) => tile.width * tile.height * 4,
};

// An element keeps a book like this one: `earth.addSource(myMap)` is `book.addSource(myMap)`, and `passes.addSource(mine)` is the same for orbit data.
const book = createSourceBook();
book.addSource(myMap);
const mine = {
  kind: "records",
  info: info("my-orbits", "My orbits"),
  records: () => [
    { OBJECT_NAME: "ISS (ZARYA)", EPOCH: "2026-11-10T00:00:00", MEAN_MOTION: 15.49, ECCENTRICITY: 0.0007, INCLINATION: 51.6, RA_OF_ASC_NODE: 335.9, ARG_OF_PERICENTER: 339.3, MEAN_ANOMALY: 20.6, NORAD_CAT_ID: 25544, BSTAR: 0.0001, MEAN_MOTION_DOT: 0.0001, MEAN_MOTION_DDOT: 0 },
    { OBJECT_NAME: "Broken", EPOCH: "2026-11-10T00:00:00", MEAN_MOTION: Number.NaN, ECCENTRICITY: 0, INCLINATION: 0, RA_OF_ASC_NODE: 0, ARG_OF_PERICENTER: 0, MEAN_ANOMALY: 0, NORAD_CAT_ID: 1, BSTAR: 0, MEAN_MOTION_DOT: 0, MEAN_MOTION_DDOT: 0 },
  ],
};
book.addSource(mine);
await book.ready();
const sets = mergeElementSets(book.elementLists());
console.log(`${sets.length} element set kept, ${book.stats().records["my-orbits"].skipped} left out: ${sets[0].set.OBJECT_NAME}`);
console.log(`the day map answers ${book.mapSources("day")[0].need({ lonMin: -10, lonMax: 10, latMin: -5, latMax: 5 }, 8192).join(", ")}`);
const credits = [ownCredit("chikyu-pictures", 1), { source: myMap.info, own: false, used: 6 }];
console.log(creditLine(credits, "en"));
console.log(creditLine(credits, "ja"));

book.enableSource("my-map", false);
console.log(`${book.mapSources("day").length} day maps with the source off`);
```

`createSourceBook` is the part of an element that stores sources, and the element's `addSource` is the book's. `validateSource` checks a source when it is added, so an empty credit, a missing licence, a duplicate id, an unknown layer or a missing function throws a `TypeError` at once, not at the first draw.

## A map of the Earth

A map source is a source of tiles:

| Member | What it does |
| --- | --- |
| `need(place, detail)` | returns the keys of the tiles that a place needs |
| `load(key, signal)` | fetches one tile as an `ImageTile` (width, height and picture) |
| `bytes(tile)` | returns the tile's size, for the memory budget |
| `layer` | which layer the source is for |
| `levels(layer, signal)` | optional: which levels the source has (3 and 4, that is 8192 and 16384 pixels across, if omitted) |

`day` and `night` are the pictures that `<chikyu-earth-realistic>` lays tiles over. `clouds` and `water` are accepted as whole-Earth layers, but they are not tiled or drawn yet: such a source is kept and never credited, because nothing from it is drawn.

`place` is the family's `MapPlace` (longitude and latitude in degrees), and `detail` is the number of pixels around the whole circumference, not a level number. The pyramid layout is the package's own: level L is `1024 * 2^L` pixels around in 512 pixel tiles, `2^(L+1)` columns by `2^L` rows, with column 0 at longitude -180 and row 0 at latitude 90, and a tile's key ends in `level/column/row`. `mapKeys(place, detail, levels)` returns those keys, so your `need` can use it. The Earth asks a source about each tile it wants, one tile position at a time, and takes the key that ends in that tile's level, column and row.

A map source replaces the package's tile folder for its layer. Its tiles in view are laid over the package's 4096 pixel picture as before, which stays underneath as the distant view. Night tiles go with day tiles, so a night source without a day source draws nothing. When two sources have the same layer, the one added last is drawn.

`earthTiles(base)` is a tile folder as a source: a `manifest.json` and tiles at `<layer>/<level>/<column>/<row>.webp`. It is what the `tiles` attribute means, and the attribute remains the short form: `tiles="/my-tiles/"` and `addSource(earthTiles("/my-tiles/"))` are the same.

## Orbit data

A source of orbital elements is a list that fits in memory, at most 200,000 element sets (`MAX_RECORDS`), read once when the source is added. Each record is an `ElementSet` (the OMM "GP" format that CelesTrak and Space-Track serve). `elementsFrom(url, info)` makes a source from a URL you choose, using `fetchElements` and its politeness rules (nothing is requested until the source is read, then at most once every two hours). `<chikyu-passes>` computes passes from the sources' element sets together with its own `elements` and `elements-src`. Where two lists have the same satellite, the newer epoch wins. An unusable set (a number that is not finite, a name that is not text, an orbit that is not an ellipse) is left out and counted.

## Using sources on an element

`<chikyu-earth-realistic>` takes map sources and `<chikyu-passes>` takes orbit data. Both have the same calls:

```js no-run
import { creditLine } from "@johnmorrisdotca/chikyu-earth/door";
import "@johnmorrisdotca/chikyu-earth/realistic/element";

const earth = document.querySelector("chikyu-earth-realistic");
const remove = earth.addSource(myMap); // checked at once; returns the way to take it away
earth.addEventListener("chikyu-creditschange", () => (credit.textContent = creditLine(earth.credits(), "en")));
earth.enableSource("my-map", false); // a layers panel's switch
```

- `sources` is a property (never an attribute, because data is not text). Assigning a list replaces the sources, and if any is rejected nothing changes.
- `removeSource(id)`, or the function that `addSource` returns, removes a source.
- `enableSource(id, false)` turns a source off but keeps it in the view.
- The attribute `data="own"` immediately ignores every source that is not the package's own.

## Credits

`credits()` lists the sources that supplied at least one tile or satellite to the last frame drawn, the package's own first: the whole-Earth pictures, the finer map tiles when any are in view, and each of your sources that supplied tiles (for passes, satellites in the list). `creditLine(credits, "en" | "ja")` formats them as a line with each licence: "Earth pictures: NASA Earth Observatory (...) (Public domain); My map, A. Person (2026) (CC BY-NC 4.0; non-commercial)." The element fires `chikyu-creditschange` with `detail: { credits }` when the set changes, not on every frame. `<chikyu-passes>` shows the line under its list, after the text of its `credit` attribute. The demo's Earth page puts the line under the view, in the page's language, and reads `?data=own` from the address.

## Turning a source off

`remove()`, `removeSource(id)`, `enableSource(id, false)` and `data="own"` all abort the source's loads (through their `AbortSignal`), free its tiles and records, remove its tiles from the picture, redraw and drop its credit. The picture is then as it was at first. A source that is turned on again is read again.

## Limits

- **Memory.** All the tiles of a view share one budget, `TILE_BUDGET`: 72 MB of decoded tiles (a 512 pixel tile is 1.4 MB with mipmaps, so this is the 48 tiles the view has always held). The least recently used are evicted first, and never a tile that the view needs. A tile that arrives when everything held is needed does not fit: it is rejected and counted (`stats.tiles.refused`), and the Earth keeps the picture it has. The shared template's default is 48 MB. The Earth's budget is larger so that no existing picture loses a tile.
- **Requests.** At most six loads are in progress per layer, and a load starts only because the view changed: at rest the door sends nothing. A failed tile is requested again only after the view has moved away from it and back, not on a timer and not while it stays in view.
- **Bad data.** A tile that throws, is empty, is not a picture or has a non-numeric size is counted in `stats.tiles.failed` and never drawn. An element set with a non-finite number is left out and counted.
- **Terms.** The package's own sources are never non-commercial or share-alike, and a test enforces this. Yours may be either, and the credit line says so.

## Compatibility

All attributes and functions work as before. With no source, the picture is the same, drawn from the same tiles, and `credits()` names only the package's sources. `tiles`, `texture-base`, `elements`, `elements-src` and `credit` mean what they did. There is one difference: a tile that could not be fetched is no longer retried after 30 seconds, only after the view has moved away from it and back. `stats.tiles` has three new fields: `heldBytes`, `refused` and `used` (the tiles in view from each source).
