---
title: "City names on the Earth"
section: how-to
order: 19
description: "Name cities on the realistic Earth and the space view from kuni's city list, in the page's language: capitals first, then great cities and large cities as the Earth grows on screen, most populous first, never overlapping and none on the far side. Off by default, and kuni is loaded only when it is on."
---

`<chikyu-earth-realistic>` and `<chikyu-space>` can name cities on the Earth, with a small dot at each city and its name beside it. The cities come from kuni (`@johnmorrisdotca/kuni/cities`), an **optional peer dependency** that is loaded only when `city-names` is set, a tier at a time as the Earth grows on screen. A page that does not use it pays nothing, and one that shows only a small globe loads just the capitals.

```html
<chikyu-earth-realistic city-names lang="en" style="width: 420px"></chikyu-earth-realistic>
```

| Attribute | Meaning |
|---|---|
| `city-names` | Name cities. A bare attribute allows 24 names at once. |
| `city-names="40"` | Name up to 40 at once (1 to 80). Without the attribute, none. |

Names are chosen by population, with a country's capital counted as having 2 million more people (so a small capital is not lost beside a big city), another seat of government 1 million more and the capital of a subdivision 100,000 more. A name that would overlap another or go off the picture is left out, and the next city is tried instead.

- **More as the Earth grows.** The tiers follow the Earth's radius on screen: from 60 pixels the capitals, from 170 other cities of a million or more, and from 420 cities of 100,000 or more. Each tier is loaded the first time you zoom in far enough, and more names find room. Zoom out and the larger tiers are no longer named. kuni's smallest tier, cities of 15,000 or more, is not used: it is the largest download and there is no room to name them all.
- **None on the far side.** A city is named only when it faces the viewer, and one close to the limb (less than about 7 degrees above the horizon) is left out. In the space view, visibility is tested from the camera, and the Moon passing in front does not hide city names.
- **No overlaps.** Each name tries the right of its dot, then left, above and below, largest city first, and is left out if there is no free position, the same rule as for marker names. City names also avoid place names and markers, ringed satellites and marker labels, which are placed first, so a city name never covers them.
- **Page language.** English, or Japanese on a Japanese page (from the element's `lang`, or the page's) where kuni has the name. A city with no Japanese name is named in English. kuni's Japanese name is the administrative one (for Tokyo, the name of the prefecture), and where kuni has a short form (`name.jaShort`) that is used instead.
- **Style.** The `cityNamesStyle` property takes any of `font`, `size` (pixels), `weight`, `colour`, `halo` (the text outline), `haloWidth`, `dot` (dot colour) and `dotSize` (dot radius in pixels). The same settings are CSS custom properties (`--chikyu-city-font`, `--chikyu-city-size` and so on) that you can set on the element.
- **Nothing at rest.** Names are computed when the picture is drawn (because the view moved, the size changed, a setting or language changed, or a tier arrived), and only the name layer is redrawn, not the picture. `stats.cityNames` has `on`, `max`, `radius` (the Earth's radius on screen), `tiers` (loaded), `cities`, `names` and `renders`.
- **Not installed.** Without kuni (version 1.8.0 or later), `chikyu-city-names-unavailable` fires with the reason and no names are drawn.

The pure functions `layoutCities`, `cityTiersFor`, `cityRank`, `cityNameText` and `readCityNames` in `@johnmorrisdotca/chikyu-earth/realistic` lay out names without a browser, for any view that can say where a place falls on screen.

## Keeping names out of your page's boxes

A page that lays its own bar, cards or notices over the Earth can keep the Earth's names clear of them. The `keepOut` property of `<chikyu-earth-realistic>` and `<chikyu-space>` is a list of rectangles, `[{ x, y, w, h }]`, in the element's box in CSS pixels (`x` and `y` are the top left corner, `w` and `h` the size). It has the same name and shape as `keepOut` on `<wakusei-space>`, so one list serves both views.

```html
<chikyu-space city-names></chikyu-space>
<script>
  document.querySelector("chikyu-space").keepOut = [{ x: 0, y: 270, w: 400, h: 30 }];
</script>
```

- **What it keeps clear.** City names (`city-names`), country names (`country-names`) and ocean, sea and continent names (`sea-names`). Sky names (`star-names`, `constellation-names`) use `keepClear`, which also accepts elements.
- **What happens to a name.** A name whose box would touch a rectangle moves around its place if there is room (a city's name tries right, left, above and below, as usual) and is left out otherwise. A city whose dot is under a rectangle is neither named nor dotted. The name returns as soon as the rectangle is removed or moved away.
- **When it is read.** The list is copied when you set it, and names are laid out again at once. After that the same rectangles are used for every layout (a new frame, language or tier), so a moving view keeps clear without being told again. The package does not watch your page: if your boxes move or resize, set the property again. Nothing is redrawn at rest.
- **Property only.** A list of rectangles cannot be an attribute. An entry that is not an object with four finite numbers is dropped, `null` or a non-list means none, and an empty list (the default) changes nothing.
- **Pure functions.** `readKeepOut`, `keepOutBoxes` and `touchesKeepOut` in `@johnmorrisdotca/chikyu-earth/realistic`, and the `keepOut` option of `layoutCities`, work without a browser.

```ts
import { readKeepOut, touchesKeepOut } from "@johnmorrisdotca/chikyu-earth/realistic";

const bar = readKeepOut([{ x: 0, y: 270, w: 400, h: 30 }]);
console.log(touchesKeepOut(bar, 100, 280, 3));
```

## Oceans, seas and continents

`sea-names` on `<chikyu-earth>`, `<chikyu-earth-realistic>` and `<chikyu-space>` names the oceans and continents while the Earth is small on screen, and the seas, gulfs and bays once its radius is at least 280 pixels. It is off unless set, because a name on open water is something a page should ask for. A bare attribute turns it on. The property is `seaNames`. Water names are letter-spaced. City names are placed first and keep the space where only one name fits. Nothing is drawn at rest.

```ts
import { SEA_RADIUS, seaNamesFor } from "@johnmorrisdotca/chikyu-earth/realistic";

console.log(seaNamesFor(120).some((one) => one.id === "pacific-ocean"));
console.log(seaNamesFor(120).some((one) => one.id === "sea-of-japan"));
console.log(SEA_RADIUS);
```
