import { test } from "vitest";
import assert from "node:assert/strict";
import { fadeLeft, HOVER_FADE_MS } from "../src/space/satellite-layer.ts";
import { bindSatelliteHover, hoverOpacityOf, hoverPathOn, namesOnHover } from "../src/space/satellite-hover.ts";
import { bindPaths } from "../src/space/path-controls.ts";

test("the faint orbit fades across a short span and is gone at the end", () => {
  assert.equal(fadeLeft(0, 1), 1);
  assert.ok(Math.abs(fadeLeft(HOVER_FADE_MS / 2, 1) - 0.5) < 1e-9);
  assert.equal(fadeLeft(HOVER_FADE_MS, 1), 0);
  assert.equal(fadeLeft(HOVER_FADE_MS + 40, 1), 0);
});

test("the faint orbit is on with the names, and either attribute can turn it off", () => {
  assert.equal(hoverPathOn(null, null), true);
  assert.equal(namesOnHover(null), true);
  assert.equal(hoverPathOn(null, "off"), false, "left unset, it follows the names");
  assert.equal(hoverPathOn("off", null), false);
  assert.equal(hoverPathOn("", "off"), true, "set on its own, the orbit stays when the names are off");
  assert.equal(namesOnHover("off"), false);
  assert.ok(Math.abs(hoverOpacityOf("") - 0.85 / 3) < 1e-9, "a blank property is the default, not zero");
  assert.equal(hoverOpacityOf("0"), 0);
  assert.equal(hoverOpacityOf("0.5"), 0.5);
  assert.ok(Math.abs(hoverOpacityOf("nope") - 0.85 / 3) < 1e-9);
});

test("a frame waiting when the pointer controls are stopped does nothing", () => {
  const handlers = new Map<string, (event: unknown) => void>();
  const frames: (() => void)[] = [];
  const element = {
    addEventListener: (name: string, fn: (event: unknown) => void) => void handlers.set(name, fn),
    removeEventListener: () => undefined,
    getBoundingClientRect: () => ({ left: 0, top: 0 }),
    getAttribute: () => null,
    hasAttribute: () => false,
    dispatchEvent: () => true,
    ownerDocument: { defaultView: { requestAnimationFrame: (run: () => void) => frames.push(run) } },
  };
  let asked = 0;
  const state = { paths: { info: [{}] } };
  const controls = bindPaths({ element, state, riding: () => false, pick: () => null, pathAt: () => {
    asked += 1;
    return null;
  } } as unknown as Parameters<typeof bindPaths>[0]);
  handlers.get("pointermove")!({ pointerType: "mouse", buttons: 0, clientX: 5, clientY: 5 });
  controls.stop();
  for (const run of frames) run();
  assert.equal(asked, 0);
});

test("a hover frame waiting when the names are stopped writes no name", () => {
  const handlers = new Map<string, (event: unknown) => void>();
  const frames: (() => void)[] = [];
  const element = {
    addEventListener: (name: string, fn: (event: unknown) => void) => void handlers.set(name, fn),
    removeEventListener: () => undefined,
    getBoundingClientRect: () => ({ left: 0, top: 0 }),
    ownerDocument: { defaultView: { requestAnimationFrame: (run: () => void) => frames.push(run) } },
  };
  let asked = 0;
  const host = {
    element,
    state: { hover: { ref: null, fade: 0, enabled: true, color: "", opacity: 0 } },
    pick: () => {
      asked += 1;
      return null;
    },
    pathOn: () => true,
    namesOn: () => true,
  };
  const hover = bindSatelliteHover(host as unknown as Parameters<typeof bindSatelliteHover>[0]);
  handlers.get("pointermove")!({ pointerType: "mouse", buttons: 0, clientX: 5, clientY: 5 });
  hover.stop();
  for (const run of frames) run();
  assert.equal(asked, 0);
});
