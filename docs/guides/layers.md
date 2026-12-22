---
title: Names, borders and grid lines
section: how-to
order: 33
description: A name on the Earth, star and city names, borders, and the grid with country names.
---

## A name on the Earth

`body-label` on `<chikyu-earth-realistic>` and `<chikyu-space>` writes the Earth's name (`EARTH`, `地球` on a Japanese page) on the globe so it turns with it and the surface shows through the letters: the family's shared label (kazoku-ui's `body-label`), in the family's plain attributes (`body-label` = `painted`, `etched`, `outline` or `burned`, then `body-label-strength`, `-repeat`, `-latitude`, `-facing`, `-font`, `-fallback-font`) and the property `bodyLabel`. The default is Microma JP, painted, half strength, once, turning with the Earth. Off unless set; nothing is fetched until it is; nothing is drawn at rest: [guide](body-label.md).

```js
import { BODY_LABEL_ATTRIBUTES, bodyLabelText, readBodyLabel } from "@johnmorrisdotca/chikyu-earth/realistic";

// The family's plain attributes: absent, no name; present, the family's own default (painted, half strength, once, on the equator).
const none = readBodyLabel(() => null);
const plain = readBodyLabel((name) => (name === "body-label" ? "" : null));
console.log(none, JSON.stringify(plain));

// A page's own choices, and the name in its language.
const mine = { "body-label": "etched", "body-label-strength": "0.8", "body-label-repeat": "both", "body-label-latitude": "55" };
console.log(JSON.stringify(readBodyLabel((name) => mine[name] ?? null)));
console.log(bodyLabelText("en"), bodyLabelText("ja"), BODY_LABEL_ATTRIBUTES.length);
```

The body and sky labels use `MicromaJP-Regular.woff2`. It includes hiragana and katakana, with fallback for kanji. Both SIL Open Font License 1.1 notices are listed in [NOTICE.md](../../NOTICE.md#body-and-sky-labels).

## Names on the stars and faint constellation lines

`star-names`, `star-names-magnitude` and `constellation-lines` on `<chikyu-space>` and `<chikyu-earth-realistic>` lay the names of the brightest stars, and the 88 constellations as very faint lines (the figure under the pointer at full strength, with its name), over the sky the page draws: hoshi-stars' sky labels, an optional peer loaded only when one is set, in hoshi's own attribute names. Names use Microma JP, are in the page's language, never overlap and are left out behind the Earth, the Moon and the Sun; nothing is drawn at rest: [guide](sky-names.md).

```html
<chikyu-space star-names="12" constellation-lines="0.16"></chikyu-space>
```

## City names

`city-names` on `<chikyu-earth-realistic>` and `<chikyu-space>` names cities on the Earth from kuni's list: the capitals first, then the cities of a million and the large ones as the Earth grows on the screen, the most populous first, in the page's language (Japanese where kuni has the name), never overlapping and none on the far side. kuni is an optional peer loaded only when it is set, a tier at a time; the look is the property `cityNamesStyle`; nothing is drawn at rest: [guide](city-names.md).

```html
<chikyu-earth-realistic city-names="24"></chikyu-earth-realistic>
```

A page's own boxes laid over the Earth (its bar, a card, a notice) can be kept clear of the Earth's names: the property `keepOut` takes a list of rectangles `{ x, y, w, h }` in the element's own box, in CSS pixels from its top left, the same shape and name as `<wakusei-space>`'s. A city, country, sea or ocean name that would touch one moves round its place if there is room and is left out if there is not; a city whose dot is under one is not named. It is a property only, and an empty list (the default) changes nothing: [guide](city-names.md#keeping-names-out-of-the-pages-boxes).

```ts
import { keepOutBoxes, readKeepOut } from "@johnmorrisdotca/chikyu-earth/realistic";

const bar = readKeepOut([{ x: 0, y: 270, w: 400, h: 30 }]);
console.log(keepOutBoxes(bar)[0]!.top);
```

## Borders

`borders` on `<chikyu-earth-realistic>` and `<chikyu-space>` draws the borders between countries on the land, as thin lines that turn with the Earth, by day and by night, from chizu's `world-geo` (Natural Earth 1:110m, public domain), loaded only when it is set (44 kB gzipped), and from its finer `world-geo-detail` (1:50m) once the Earth is large. `borders="regions"` adds chizu's provinces and states (or a page's own, `borderData.regions`) once the Earth is large enough to tell them apart, and `region-names` names them. Each set is one batch of lines; nothing is drawn at rest: [guide](borders.md).

```html
<chikyu-earth-realistic borders="countries"></chikyu-earth-realistic>
```

## The grid and country names

`grid` on `<chikyu-earth-realistic>` and `<chikyu-space>` draws the meridians and parallels on the Earth (every 30 degrees while it is small on the screen, every 15 once it is large), with the equator, the tropics, the polar circles and the prime meridian picked out, light by day and dim by night. `country-names` names the countries in sight at the middle of the part of each you can see, in the page's language (chizu's English and Japanese names), never over another name and never on the far side. Both are off unless set; the grid is one batch of lines and nothing is drawn at rest: [guide](grid-and-country-names.md).

```html
<chikyu-earth-realistic grid country-names></chikyu-earth-realistic>
```
