---
title: Names, borders and grid lines
section: how-to
order: 33
description: The Earth's name, star and city names, borders, and the grid with country names.
---

## A name on the Earth

`body-label` on `<chikyu-earth-realistic>` and `<chikyu-space>` writes the Earth's name (`EARTH`, or `地球` on a Japanese page) on the globe, so that it turns with the globe and the surface shows through the letters. It is the family's shared label (kazoku-ui's `body-label`) and takes the family's plain attributes (`body-label` = `painted`, `etched`, `outline` or `burned`, then `body-label-strength`, `-repeat`, `-latitude`, `-facing`, `-font`, `-fallback-font`) and the `bodyLabel` property. The default is Microma JP, painted, at half strength, shown once, turning with the Earth. It is off unless set, nothing is fetched until then and nothing is drawn at rest. See the [guide](body-label.md).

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

The body and sky labels use `MicromaJP-Regular.woff2`. It includes hiragana and katakana, with a fallback font for kanji. Both SIL Open Font License 1.1 notices are listed in [NOTICE.md](../../NOTICE.md#body-and-sky-labels).

## Names on the stars and faint constellation lines

`star-names`, `star-names-magnitude` and `constellation-lines` on `<chikyu-space>` and `<chikyu-earth-realistic>` show the names of the brightest stars over the sky your page draws, and the 88 constellations as very faint lines. The constellation under the pointer is shown at full strength with its name. This uses hoshi-stars' sky labels, an optional peer loaded only when one of these is set, with hoshi's own attribute names. Names use Microma JP, are in the page's language, never overlap and are left out behind the Earth, Moon and Sun. Nothing is drawn at rest. See the [guide](sky-names.md).

```html
<chikyu-space star-names="12" constellation-lines="0.16"></chikyu-space>
```

## City names

`city-names` on `<chikyu-earth-realistic>` and `<chikyu-space>` names cities on the Earth from kuni's list: capitals first, then cities of a million and other large ones as the Earth gets bigger on screen, most populous first. Names are in the page's language (Japanese where kuni has the name), never overlap, and none appear on the far side. kuni is an optional peer loaded only when `city-names` is set, one tier at a time. The `cityNamesStyle` property sets the look, and nothing is drawn at rest. See the [guide](city-names.md).

```html
<chikyu-earth-realistic city-names="24"></chikyu-earth-realistic>
```

You can keep the Earth's names clear of your own boxes over the picture (a bar, a card, a notice). The `keepOut` property takes a list of rectangles `{ x, y, w, h }` in CSS pixels from the top left of the element's box, with the same shape and name as on `<wakusei-space>`. A city, country, sea or ocean name that would touch one moves around its place if there is room, and is left out if there is not. A city whose dot is under a box is not named. It is a property only, and an empty list (the default) changes nothing. See the [guide](city-names.md#keeping-names-out-of-your-pages-boxes).

```ts
import { keepOutBoxes, readKeepOut } from "@johnmorrisdotca/chikyu-earth/realistic";

const bar = readKeepOut([{ x: 0, y: 270, w: 400, h: 30 }]);
console.log(keepOutBoxes(bar)[0]!.top);
```

## Borders

`borders` on `<chikyu-earth-realistic>` and `<chikyu-space>` draws the borders between countries on land as thin lines that turn with the Earth, by day and night. They come from chizu's `world-geo` (Natural Earth 1:110m, public domain), loaded only when `borders` is set (44 kB gzipped), and from its finer `world-geo-detail` (1:50m) once the Earth is large on screen. `borders="regions"` adds chizu's provinces and states (or your own, `borderData.regions`) once the Earth is large enough to tell them apart, and `region-names` names them. Each set is one batch of lines, and nothing is drawn at rest. See the [guide](borders.md).

```html
<chikyu-earth-realistic borders="countries"></chikyu-earth-realistic>
```

## The grid and country names

`grid` on `<chikyu-earth-realistic>` and `<chikyu-space>` draws meridians and parallels on the Earth (every 30 degrees while it is small on screen, every 15 once it is large). The equator, tropics, polar circles and prime meridian are highlighted, and the lines are light by day and dim at night. `country-names` names each country in view at the middle of its visible part, in the page's language (chizu's English and Japanese names), never over another name and never on the far side. Both are off unless set, the grid is one batch of lines and nothing is drawn at rest. See the [guide](grid-and-country-names.md).

```html
<chikyu-earth-realistic grid country-names></chikyu-earth-realistic>
```
