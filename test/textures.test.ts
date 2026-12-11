import { createAssetCache } from "@johnmorrisdotca/kazoku-ui/renderer";
import * as three from "three";
import { afterEach, expect, test, vi } from "vitest";
import { createTextureSet, DOWNGRADE_AFTER_MS, type ThreeParts } from "../src/realistic/textures.ts";

const threeParts: ThreeParts = three;

function setup() {
  const assets = createAssetCache({ lingerMs: 0 });
  const fetch = vi.fn(async (url: string, _init: RequestInit) => new Response(url));
  const bitmaps = new Map<string, { close: ReturnType<typeof vi.fn> }>();
  vi.stubGlobal("fetch", fetch);
  vi.stubGlobal("createImageBitmap", async (blob: Blob) => {
    const bitmap = { close: vi.fn() };
    bitmaps.set(await blob.text(), bitmap);
    return bitmap;
  });
  const deps = {
    assets,
    textureBase: () => "/textures/",
    cap: () => 2048,
    invalidate: vi.fn(),
    onError: vi.fn(),
    onTier: vi.fn(),
  };
  return { assets, fetch, bitmaps, deps };
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test("two views share downloaded textures until the last one leaves", async () => {
  const { assets, fetch, bitmaps, deps } = setup();
  const [earth, space] = await Promise.all([
    createTextureSet(threeParts, ["day", "night"], deps),
    createTextureSet(threeParts, ["day"], deps),
  ]);

  expect(fetch.mock.calls.map(([url]) => url)).toEqual(["/textures/day-1024.webp", "/textures/night-1024.webp"]);
  expect(earth.uniforms.day.value).toBe(space.uniforms.day.value);
  expect(assets.stats()).toMatchObject({ entries: 2, refs: 3 });
  earth.dispose();
  expect(bitmaps.get("/textures/night-1024.webp")?.close).toHaveBeenCalledOnce();
  expect(bitmaps.get("/textures/day-1024.webp")?.close).not.toHaveBeenCalled();
  space.dispose();
  expect(bitmaps.get("/textures/day-1024.webp")?.close).toHaveBeenCalledOnce();
  expect(assets.stats()).toMatchObject({ entries: 0, refs: 0 });
});

test("a zoom keeps the base visible while the capped tier loads, and lets go only after a steady zoom-out", async () => {
  vi.useFakeTimers();
  const { assets, fetch, bitmaps, deps } = setup();
  const set = await createTextureSet(threeParts, ["day", "night"], deps);
  const base = set.uniforms.day.value;

  set.sync({ day: 1400 });
  set.sync({ day: 1400 });
  expect(set.uniforms.day.value).toBe(base);
  expect(fetch.mock.calls.map(([url]) => url)).toEqual(["/textures/day-1024.webp", "/textures/night-1024.webp", "/textures/day-2048.webp"]);
  await vi.advanceTimersByTimeAsync(0);
  const sharper = set.uniforms.day.value;
  expect(sharper).not.toBe(base);
  expect(sharper?.image).toBe(bitmaps.get("/textures/day-2048.webp"));
  expect(deps.onTier).toHaveBeenLastCalledWith("day", 2048);
  expect(deps.invalidate).toHaveBeenCalledOnce();

  set.sync(100);
  await vi.advanceTimersByTimeAsync(DOWNGRADE_AFTER_MS - 1);
  expect(set.uniforms.day.value).toBe(sharper);
  set.sync({ day: 1400 });
  await vi.advanceTimersByTimeAsync(DOWNGRADE_AFTER_MS);
  expect(set.uniforms.day.value).toBe(sharper);

  set.sync(100);
  await vi.advanceTimersByTimeAsync(DOWNGRADE_AFTER_MS);
  expect(set.uniforms.day.value).toBe(base);
  expect(deps.onTier).toHaveBeenLastCalledWith("day", 1024);
  expect(bitmaps.get("/textures/day-2048.webp")?.close).toHaveBeenCalledOnce();
  expect(bitmaps.get("/textures/day-1024.webp")?.close).not.toHaveBeenCalled();
  set.dispose();
  expect(assets.stats()).toMatchObject({ entries: 0, refs: 0 });
});

test("a failed base load frees and aborts the textures taken for that view", async () => {
  const { assets, fetch, deps } = setup();
  fetch.mockResolvedValueOnce(new Response(null, { status: 404 }));
  await expect(createTextureSet(threeParts, ["day", "night"], deps)).rejects.toThrow("day-1024.webp: 404");
  expect(deps.onError).toHaveBeenCalledExactlyOnceWith(expect.any(Error));
  expect(assets.stats()).toMatchObject({ entries: 0, refs: 0 });
  expect(fetch.mock.calls.every(([, init]) => init.signal?.aborted)).toBe(true);
});

test("a failed sharper texture leaves the base visible and can be retried", async () => {
  vi.useFakeTimers();
  const { assets, fetch, deps } = setup();
  const set = await createTextureSet(threeParts, ["day"], deps);
  const base = set.uniforms.day.value;
  fetch.mockResolvedValueOnce(new Response(null, { status: 503 }));
  set.sync(500);
  await vi.advanceTimersByTimeAsync(0);
  expect(set.uniforms.day.value).toBe(base);
  expect(deps.onError).toHaveBeenCalledExactlyOnceWith(expect.any(Error));
  expect(deps.invalidate).not.toHaveBeenCalled();
  expect(assets.stats()).toMatchObject({ entries: 1, refs: 1 });

  set.sync(500);
  await vi.advanceTimersByTimeAsync(0);
  expect(set.uniforms.day.value).not.toBe(base);
  expect(deps.onTier).toHaveBeenLastCalledWith("day", 2048);
  set.dispose();
});
