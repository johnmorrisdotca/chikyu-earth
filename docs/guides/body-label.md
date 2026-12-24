---
title: "A name on the Earth"
section: how-to
order: 17
description: "Write the Earth's name on the globe so that it turns with it and the surface shows through the letters, using the family's plain attribute names. Off unless you set it."
---

`<chikyu-earth-realistic>` and `<chikyu-space>` can write the Earth's name on the globe itself, like a large film title over the thing it names: the letters lie on the surface and turn with the Earth, and the surface shows through them. It is the family's shared label (`@johnmorrisdotca/kazoku-ui/body-label`, the same one wakusei-planets draws on its bodies), so it looks the same across the family. The default is **Microma JP, painted, at half strength, the name once, turning with the Earth, on the equator**.

```html
<chikyu-earth-realistic body-label center="139.69,35.68" camera="ground" style="width: 420px"></chikyu-earth-realistic>
<chikyu-earth-realistic body-label="etched" body-label-strength="0.8" body-label-repeat="both" lang="ja" style="width: 420px"></chikyu-earth-realistic>
```

## The attributes

| Attribute | Value |
|---|---|
| `body-label` | `painted`, `etched`, `outline` or `burned`: the look. With any other value or none, `painted`. Without the attribute, no name. |
| `body-label-strength` | 0 to 1 (0.5) |
| `body-label-repeat` | `once`, `both` (two, on opposite sides, so one is always in view) or `around` |
| `body-label-latitude` | degrees: 0 is the equator, and 55 is a band near a pole |
| `body-label-facing` | if present, the name keeps facing the reader while the Earth turns under it |
| `body-label-font` | a CSS font family that your page has loaded. By default, Microma JP, fetched once. |
| `body-label-fallback-font` | the font family for characters the main font lacks, such as kanji |

The property is `bodyLabel`, an object with the same options (`{ look, strength, repeat, latitude, facing, font, fallbackFont }`) or `null`, and setting it writes the attributes. The text is the Earth's name in capitals, `EARTH`, or `地球` on a Japanese page (from the element's `lang`, otherwise the page's).

- **Off unless requested.** Nothing for the label is fetched or created until `body-label` is first set. The family's label is loaded then, and Microma JP (46 kB) only when you name no font of your own.
- **Hidden while small.** No name is shown while the Earth's radius is under 24 pixels, or while a ride hides the Earth.
- **Nothing at rest.** The name is part of the picture. It causes a draw only when it is switched on, changed, hidden or shown, or turned to face the reader.
- **If you pass in three.js** with `setThreeLoader`, it must include `CanvasTexture`, `SphereGeometry`, `MeshLambertMaterial`, `SRGBColorSpace`, `NormalBlending` and `AdditiveBlending`. Without them, `chikyu-body-label-unavailable` is sent and the name is not drawn. `stats.bodyLabel` has `on`, `text`, `made` and `showing`.

## Hosting the font

Microma JP includes hiragana, katakana and Japanese punctuation, and kanji use the fallback font. Kazoku UI ships `MicromaJP-Regular.woff2` in `fonts/` beside its body-label module. If your site moves the file, call `setBodyLabelFontUrl("/fonts/MicromaJP-Regular.woff2")` from `@johnmorrisdotca/chikyu-earth/realistic` before you enable body or sky labels. Keep `OFL-Michroma.txt` and `OFL-M-PLUS-2.txt` beside the font. Both are SIL Open Font License 1.1 notices.

## Using the settings on their own

The function that reads the attributes is pure, and you can use it by itself:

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
