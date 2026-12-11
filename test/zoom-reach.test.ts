// How far the realistic Earth zooms once its tiles are found: the arithmetic, that it is only raised, and that a page's own zoom-max wins.
import assert from "node:assert/strict";
import { test } from "vitest";
import { discHeightKm, discZoom, mayWriteZoomMax, raisedZoomMax, tilesZoomMax } from "../src/realistic/zoom-reach.ts";

test("the limit is as many times 5 as the finest day level is wider than 4096: 20 to level 4, 40 to level 5, and 5 where there is no day layer", () => {
  assert.equal(tilesZoomMax({ day: 8192 }), "10");
  assert.equal(tilesZoomMax({ day: 16384 }), "20");
  assert.equal(tilesZoomMax({ day: 32768 }), "40");
  assert.equal(tilesZoomMax({ day: 65536 }), "80");
  assert.equal(tilesZoomMax({ night: 16384 }), "5");
  assert.equal(tilesZoomMax({}), "5");
  assert.equal(tilesZoomMax({ day: 2048 }), "5", "never below the pictures' own limit");
  assert.equal(tilesZoomMax({ day: 32768, night: 16384 }), "40", "the night layer does not set it");
});

test("the limit is only raised by a later set: one with fewer levels does not lower it", () => {
  assert.equal(raisedZoomMax(null, { day: 16384 }), "20");
  assert.equal(raisedZoomMax("20", { day: 32768 }), "40");
  assert.equal(raisedZoomMax("40", { day: 16384 }), "40");
  assert.equal(raisedZoomMax("40", {}), "40");
  assert.equal(raisedZoomMax("40", { day: 32768 }), "40");
});

test("a zoom-max the page set is never overwritten, and the one the element wrote is its own to change", () => {
  assert.equal(mayWriteZoomMax(null, null), true, "none set");
  assert.equal(mayWriteZoomMax("20", "20"), true, "the element's own");
  assert.equal(mayWriteZoomMax("8", null), false, "a page's, before the element wrote any");
  assert.equal(mayWriteZoomMax("8", "20"), false, "a page's, after the element wrote one");
  assert.equal(mayWriteZoomMax("40", "20"), false, "a page's that happens to be larger");
});

test("a disc's zoom stands for a height, as the space view's camera would see the ground, and the zoom of a height is its inverse", () => {
  // the whole disc in a 720 by 560 box is about the height the space view opens at, and a closer zoom is a lower height in proportion
  const fit = discHeightKm(720, 560, 1);
  assert.ok(fit > 15_000 && fit < 30_000, `${fit} km at Fit`);
  assert.ok(Math.abs(discHeightKm(720, 560, 2) - fit / 2) < 1e-6);
  for (const km of [30, 400, 5000, 20_000]) assert.ok(Math.abs(discHeightKm(720, 560, discZoom(720, 560, km)) - km) < 1e-6 * km, `${km} km`);
  // the zoom limit a tile set to level 5 gives (40) is still well above the 400 km a descent over the sea stops at, in a box this size
  assert.ok(discHeightKm(720, 560, 40) > 400);
  // the box's smaller side sets the scale, as it sets the disc
  assert.equal(discHeightKm(560, 720, 3), discHeightKm(720, 560, 3));
});
