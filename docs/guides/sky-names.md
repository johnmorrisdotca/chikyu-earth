---
title: "Names on the stars and faint constellation lines"
section: how-to
order: 18
description: "Name the brightest stars and draw the 88 constellations as very faint lines over the sky of the space view or the realistic Earth. The figure under the pointer is drawn at full strength, names never overlap and stars behind the Earth are left out. Off by default, and hoshi-stars is loaded only when it is on."
---

`<chikyu-space>` and `<chikyu-earth-realistic>` can write the names of the brightest stars, and draw the constellations as very faint lines, over the sky that the page draws behind them. This uses the sky labels from hoshi-stars (`@johnmorrisdotca/hoshi-stars/sky-labels`), an **optional peer dependency** that is loaded only when one of the attributes below is set, so a page that does not use it pays nothing. Both names and lines are off by default, which keeps most of the sky clear.

```html
<chikyu-space star-names="12" constellation-lines="0.16" lang="en" style="width: 420px"></chikyu-space>
```

| Attribute | Meaning |
|---|---|
| `star-names="12"` | Name the 12 brightest stars that are in view and not covered. A bare `star-names` means 10. The maximum is 335, the number of stars that have names. |
| `star-names-magnitude="1.5"` | Name only stars at least this bright (Sirius is -1.46). With `star-names` too, both limits apply. |
| `constellation-lines="0.16"` | Draw the 88 figures as lines at this strength, 0 to 1. A bare `constellation-lines` means 0.16. The figure under the pointer (on one of its lines or inside its outline), or one that is clicked or tapped, is drawn at full strength with its name. |
| `constellation-names` | Off by default. Writes the name of every figure in view, in the page's language, in the middle of its visible part. These names are fainter than the star names and avoid the star names, the Earth, Moon and Sun, named places and satellites, keep-clear areas and each other. It needs only hoshi-stars, not `constellation-lines`. |
| `constellation-culture="japanese"` | The sky culture of the figures: `iau` (default, the IAU's 88 constellations), `western`, `japanese` (the 88 under their Japanese names, plus traditional figures such as Subaru, the Pleiades) or `chinese` (the Chinese figures and the Twenty-Eight Mansions). Lines, hover, selection and names all follow it. It is used exactly as set: a Japanese page (`lang=ja`) keeps the IAU figures unless it sets `japanese`. An unknown value means `iau`, with one console warning. |
| `keep-clear=".hero h1"` | A CSS selector for areas of the page where sky names must not appear (see Keep clear below). The `keepClear` property accepts the same as a list. |

These are hoshi-stars' own attribute names, and they mean what hoshi-stars' guide says. The `skyStyle` property sets the look of the names, as a partial hoshi-stars `LabelStyle` (font, size, case, ring, leader and so on). The default font stack is `"Microma JP", system-ui, sans-serif`. Microma JP draws kana, and kanji use a fallback font. The element loads `MicromaJP-Regular.woff2` when the page does not set `skyStyle.font`. Sky and Earth labels share `setBodyLabelFontUrl` and the [same font and licence files](body-label.md#hosting-the-font).

- **The sky is behind the Earth.** Nothing from the sky is drawn over the Earth, the Moon, the Sun or the Earth's atmosphere. A constellation line is cut exactly at the edge rather than hidden entirely. A star whose point, ring or name box touches a body gets no name or ring, and the next star is named instead, so no name hangs on a body. The edge is computed from the camera, by comparing the ray through each pixel with the body's angular size, so it is correct in a ride, where the Earth is a huge arc across the picture, and on the night side, since it does not depend on how bright the Earth is. A satellite's orbit line belongs to the satellites, not the sky, and is not cut. Names never overlap: each tries the right of its star, then left, above and below, and is left out if none is free.
- **The order of the layers.** Names from different layers never overlap. They are placed in a fixed order, each avoiding the boxes of those before it:

  1. places' names, rings and markers, and satellites' rings and names
  2. marker labels (`attachMarkers`)
  3. city names
  4. star names and rings, and constellation names

  A star whose name box or ring touches an earlier box is left out and the next star is named instead. A constellation's name moves out of the way or is left out. The boxes are passed on when the layers are laid out, which happens when the view changes, so nothing is laid out or redrawn at rest.
- **Keep clear.** If your page puts its own text over the element, tell it where names must not go: set the `keepClear` property to a list of rectangles in the element's CSS pixels (`{ x, y, width, height }`) or of page elements, or set the `keep-clear` attribute to a CSS selector. A star whose name box or point falls in one of these areas is left out (and the next star is named instead), and the selected constellation's name is moved out of it. Lines are still drawn. The areas are read when the list changes and when the page or a listed element is resized or scrolled, not on every frame, so nothing is redrawn at rest. If your page moves text without resizing it, set the property again.
- **Stacking.** `<chikyu-earth>`, `<chikyu-earth-realistic>` and `<chikyu-space>` each create their own stacking context (`isolation: isolate`), so their names and lines never appear above page content that is above the element.
- **Page language.** Names use the IAU spellings in English, or katakana on a Japanese page (from the element's `lang`, or the page's). Constellation names are Latin or Japanese in the same way.
- **Hover.** When the mouse rests on a figure (on one of its lines or inside it), the lines light up and the name fades in (over about 150 ms, or at once with reduced motion) in the middle of the figure's visible part, inside the picture, off the Earth and clear of the star names. It fades out when the pointer leaves. `chikyu-constellation-hover` fires when the hovered figure changes, with `detail` `{ abbreviation, id, name, english, japanese, kind, culture }` (`abbreviation` is the IAU's, such as `Ori`, and `culture` is `iau` unless `constellation-culture` says otherwise), or `null` when the pointer leaves. Hit testing runs at most once a frame while the pointer moves, and the layer is redrawn only when the hovered figure changes.
- **Selecting.** A click or tap on a figure (its lines or inside it) selects it. Its lines stay lit and its name stays until another figure is selected or it is deselected (a click or tap on empty sky or the Earth, `Escape`, or setting the property to `null`). With the element focused, `C` selects the next figure in view from the left and `Shift`+`C` the previous one. `chikyu-constellation-pick` fires on each selection by the reader, with the same `detail`, and with `null` on deselection. The `constellation` property returns the selected figure's abbreviation. Setting it (`el.constellation = "Ori"`) selects a figure without firing the event, so a page can show a card for it.
- **Presses are reported.** Pressing or tapping a named star or a constellation figure fires `chikyu-sky-pick`. For a star, `detail` is `{ kind: "star", hr, name, designation, x, y, pointerType }`: `name` as drawn, `hr` (its number in the Bright Star Catalogue), `designation` (the catalogue letter under the name, or empty), `x` and `y` in CSS pixels inside the element, and `pointerType` (`mouse`, `pen`, `touch` or `keyboard`). For a figure it is `{ kind: "constellation", abbreviation, pointerType }`, where `pointerType` is `keyboard` for Enter on its button and for `C` and `Shift`+`C`. Each named star and each figure in view is a button, so keyboard users can reach it and select it with Enter. A page hears every selection the same way. The selection is announced. Nothing is drawn at rest.
- **Announcements.** A selection (click, tap or `C`) is announced through a visually hidden polite live region inside the element, with the figure's name in the page's language (`Orion selected`, `オリオン座を選択`). Hovering is not announced, because that would be too much. Announcing your own card for the figure is up to your page.
- **A build without the other cultures.** The default entry points load `western`, `japanese` and `chinese` with a dynamic import each, so a bundler includes all three in your build (the Chinese sky is large) even if no page sets one. If you want none of them, import from `@johnmorrisdotca/chikyu-earth/space/no-cultures` and `@johnmorrisdotca/chikyu-earth/realistic/no-cultures` instead. The elements, attributes and IAU constellations are the same, but nothing under `hoshi-stars/cultures` is imported, so your bundler needs no stubs. `constellation-culture` is then always `iau`, with one console warning naming only `iau`. The default entry points are unchanged.

```ts no-run
import "@johnmorrisdotca/chikyu-earth/space/no-cultures";
import "@johnmorrisdotca/chikyu-earth/realistic/no-cultures";
```

- **Sky cultures.** Each culture's figures are loaded by their own dynamic import when the attribute asks for them, so a page that never sets `chinese` never downloads it. Until a culture has loaded, no figures are drawn (the IAU's are not substituted). A figure is identified by its `id` (the IAU abbreviation for a constellation, such as `Ori`, otherwise a short word such as `subaru` or `hokkyokusei`). This is the `abbreviation` in events and what the `constellation` property accepts. The event `detail` has `abbreviation`, `id`, `name`, `english`, `japanese`, `kind` (`constellation`, `asterism` or `mansion`) and `culture`. On a Japanese page a traditional figure is named by its reading in kana. Changing the attribute deselects the figure.
- **Nothing at rest.** Names and lines are computed only when the picture is drawn (because the camera moved, the size changed or a setting changed). `stats.sky` has `on`, `loaded`, `names`, `figures`, `picked` (the hovered figure, or else the selected one), `pick`, `hover`, `constellations` (the names written by `constellation-names`) and `renders`.
- **Where the sky is.** `<chikyu-space>` draws no stars itself. It places the names where the stars of your page's sky are, using the picture's camera, so if your page draws stars behind the view in the family's axes (x towards the vernal equinox, y north), the names fall on them. On `<chikyu-earth-realistic>`, whose camera looks straight at the Earth, the sky is the set of directions seen along the picture's own axes, spread across the box.
- **How many you see.** `star-names="12"` is a maximum, not a count. The space view opens with the Earth filling 90% of the picture, so only the corners show sky: on average about two named stars are in view, and one view in ten has none. A smaller Earth (the `earth-size` attribute) or a view turned to a richer part of the sky has room for all twelve. `<chikyu-earth-realistic>` shows half the sky across the box, so there are always many.
- **Not installed.** Without hoshi-stars (version 0.30 or later), `chikyu-sky-unavailable` fires with the reason and nothing is drawn.

## A page without hoshi-stars

Because hoshi-stars is optional, a page without it still type-checks. The type of `skyStyle` is this package's own `SkyLabelStyle`, which has the same shape as hoshi-stars' `LabelStyle`. Without hoshi-stars, `chikyu-sky-unavailable` fires with the reason, no names are drawn and the picture is unchanged.

```ts no-run
import "@johnmorrisdotca/chikyu-earth/space/element";
import type { ChikyuSpace } from "@johnmorrisdotca/chikyu-earth/space/element";
import type { SkyLabelStyle } from "@johnmorrisdotca/chikyu-earth/realistic";

// A page without hoshi-stars installed still type-checks: the look of the names is chikyu-earth's own type.
const space = document.querySelector<ChikyuSpace>("chikyu-space")!;
const look: Partial<SkyLabelStyle> = { size: 12, colour: "#ffe9b0", ring: 0 };
space.skyStyle = look;
space.setAttribute("star-names", "12");

// With no hoshi-stars the element says so and draws no names; the picture is as it was.
space.addEventListener("chikyu-sky-unavailable", (event) => console.log((event as CustomEvent<{ reason: string }>).detail.reason));
```
