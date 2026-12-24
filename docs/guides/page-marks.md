---
title: "Marks from your page's list"
section: how-to
order: 19
description: "Draw your own list of places on the Earth, such as your site's fireballs, each with a latitude, longitude, size in pixels, and optional name and colour. Nothing shows until you set the list. All marks are drawn in one draw call and hidden on the far side, a press reports the mark's id, and names keep clear of city names and your own boxes."
---

To show your own list of places (say 888 fireballs, each with a latitude, longitude, energy and date), pass it to `<chikyu-space>` or `<chikyu-earth-realistic>` as `places`. There is no separate mark layer to learn: these are the places from [the places guide](places.md), and this page shows how to use them for marks whose size you choose.

```js no-run
const marks = fireballs.map((fireball) => ({
  id: fireball.id,
  lat: fireball.lat,
  lon: fireball.lon,
  size: 2 + 10 * Math.sqrt(fireball.energy / maxEnergy),
  ...(fireball.famous ? { label: fireball.place } : {}),
  color: "#ff6b8a",
}));
space.placeGroups = false;
space.places = marks;
space.addEventListener("chikyu-place-click", (event) => {
  const fireball = byId.get(event.detail.id);
  console.log(fireball.place, fireball.date, fireball.energy);
});
```

- **A mark is `{ id, lat, lon, size, label, color }`.** `id` is your own, and comes back when the mark is pressed. `size` is the radius of the mark's ring on the ground in CSS pixels, from `MIN_PLACE_RING` (1.5) to `MAX_PLACE_RING` (14). A number outside that range is clamped, and the size does not change with the zoom. You decide what a size means (an energy, a count), and the package only draws it. `label` is the mark's name and `color` is any CSS colour. `size` may also be `"small"`, as in the places guide, and a mark with no size has the default for its kind.
- **Off until you set it.** With no `places`, the layer adds nothing to the page, lays out nothing and draws nothing (`stats.places.shown` is 0). Set `places = []` to remove the marks.
- **One draw call.** The first `PLACE_MARKS` (32) marks in view stand up with their names: `here` first, then the marks that have a `label`, even if they come late in the list, then the rest in the order given. Every other mark is a ring lying on the ground, and all the rings are drawn in one draw call, however many there are. `places-look="ring"` (or `look: "ring"` on a mark) makes the standing marks plain rings too, so every mark looks alike.
- **Crowds.** By default, marks closer than about 24 pixels are grouped into one larger ring with a count, and separate as you zoom in. To keep every mark separate, set `placeGroups = false` (the attribute `place-groups="off"`). A group is not a mark, so pressing it sends no event.
- **Far side.** A mark on the far side of the Earth is not drawn, named, counted in `stats.places.shown` or pressable. A mark fades near the edge and is dimmer on the night side.
- **A press reports the id.** `chikyu-place-click` carries `detail: { id, kind, label?, layer?, lon, lat, x, y }` for the pressed mark (the nearest within 12 pixels), whether it is a ring or a standing mark. Look up the rest (the energy, the date) by `id`. The keyboard reaches the marks too: `P`, `Shift`+`P` and `Enter`.
- **Names keep clear.** Mark names are laid out before city names, so city names move out of their way. They also keep clear of other mark names, body names in the space view and the boxes in `keepOut` (your own bar or card over the picture). A name with no room is left out, but its mark is still drawn and can still be pressed.
- **Showing and hiding a set.** Give the marks a `layer` (`"fireballs"`) and switch it with `placeLayers = { fireballs: false }`. You only pass the list once.
- **Nothing at rest.** The marks are laid out only when the picture is drawn, and `stats.places.renders` does not change while the page is still. At most `MAX_PLACES` (5,000) marks are kept. A mark with a longitude outside -180 to 180 or a latitude outside -90 to 90 is left out.

## On `<chikyu-earth>`

The line globe has no `places`. It has the canvas marker layer `attachMarkers(earth)`, described in [the realistic guide](realistic-and-markers.md), which takes `{ id, lon, lat, size (4 to 32 pixels across), label, color, icon, group }`, groups crowds into clusters and sends `chikyu-marker-click`. It works on `<chikyu-earth-realistic>` as well.

## What your page needs to do

Convert your data to the list above, choose each size (using the square root of an energy stops a huge fireball from hiding the others), name only the marks that deserve it, listen for `chikyu-place-click` and show your own card for the `id`. The package keeps no list of its own and sends nothing anywhere.
