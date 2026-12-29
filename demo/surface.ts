import { GIBS_CREDIT } from "../src/door/gibs.ts";
import { mapKeys, tileKeyParts, tilePlace } from "../src/door/map.ts";
import { clampView, projectFlat, unprojectFlat } from "../src/flat/geometry.ts";
import { heightSample, metres, recentDay } from "./surface-map.ts";
import { WORDS } from "./words.ts";

const $ = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T;
const map = $<HTMLCanvasElement>("map");
const ctx = map.getContext("2d")!;
const picture = $<HTMLImageElement>("picture");
const zoomIn = $<HTMLButtonElement>("in");
const zoomOut = $<HTMLButtonElement>("out");
const lang = (): "en" | "ja" => (document.documentElement.lang === "ja" ? "ja" : "en");
const word = (key: string): string => WORDS[lang()][key]!;
const manifest: { relief?: number; heights?: number; clouds?: string } = await fetch("surface/manifest.json", { cache: "no-cache" })
  .then((response) => (response.ok ? response.json() : {}))
  .then((value) => value ?? {})
  .catch(() => ({}));
const maxLevel = 2;
const hasHeights = manifest.heights === 3;
const tiles = { tileSize: 512, levels: Array.from({ length: maxLevel + 1 }, (_, level) => ({ level, width: 1024 * 2 ** level })) };
let view = { width: map.width, height: map.height, centerLon: 0, centerLat: 0, zoom: 1 };
let point: { lon: number; lat: number } | null = null;
let height: number | null | undefined;
let reading: AbortController | undefined;
let draw = 0;
let topography: HTMLImageElement | undefined;
let failed = false;
let day: string | null = null;

function describe(): void {
  picture.alt = word("recentClouds");
  if (!picture.hidden) {
    $("source").textContent = day ? `${word("surfaceClouds").replace("{day}", day)} ${GIBS_CREDIT[lang()]}` : word("surfaceStatic");
    return;
  }
  $("source").textContent = failed ? word("surfaceUnavailable") : topography ? word("surfaceDay") : `${word("surfaceCredit")} ${GIBS_CREDIT[lang()]}`;
  if (hasHeights) $("source").textContent += ` ${word("heightCredit")}`;
  const coords = point ? `${point.lat.toFixed(3)}°, ${point.lon.toFixed(3)}° · ` : "";
  const value = height === undefined ? word("surfaceLoading") : height === null ? word("surfaceMissing") : `${word("surfaceHeight")} ${height.toLocaleString(lang())} m`;
  $("height").textContent = coords + (!hasHeights ? word("heightMissing") : point ? value : "");
}

async function paint(): Promise<void> {
  const current = ++draw;
  const { lon: west, lat: north } = unprojectFlat(view, 0, 0);
  const keys = mapKeys({ lonMin: west, lonMax: west + 360 / view.zoom, latMax: north, latMin: north - 180 / view.zoom }, map.width * view.zoom, tiles);
  const images = manifest.relief === maxLevel && !topography ? await Promise.all(keys.map(async (key) => {
    const image = new Image();
    image.src = `surface/relief/${key}.webp`;
    await image.decode();
    return image;
  })).catch(() => []) : [];
  let fallback = topography;
  if (images.length === 0 && !fallback) {
    const image = new Image();
    image.src = "textures/day-4096.webp";
    fallback = await image.decode().then(() => image).catch(() => undefined);
  }
  if (draw !== current) return;
  topography = fallback;
  failed = !topography && images.length === 0;
  ctx.clearRect(0, 0, map.width, map.height);
  keys.forEach((key, i) => {
    const id = tileKeyParts(key)!;
    const tile = tilePlace(id);
    const size = (map.width * view.zoom * (tile.lonMax - tile.lonMin)) / 360;
    const at = projectFlat(view, tile.lonMin, tile.latMax);
    if (images[i]) {
      ctx.drawImage(images[i]!, Math.round(at.x), Math.round(at.y), size, size);
    } else if (topography) {
      const side = 2048 / 2 ** id.level;
      ctx.drawImage(topography, id.col * side, id.row * side, side, side, Math.round(at.x), Math.round(at.y), size, size);
    }
  });
  if (point) {
    const at = projectFlat(view, point.lon, point.lat);
    ctx.beginPath();
    ctx.arc(at.x, at.y, 7, 0, Math.PI * 2);
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#000";
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#fff";
    ctx.stroke();
  }
  describe();
}

async function pick(x: number, y: number): Promise<void> {
  point = unprojectFlat(view, x, y);
  reading?.abort();
  height = undefined;
  describe();
  void paint();
  if (!hasHeights) return;
  const { key, offset } = heightSample(point.lon, point.lat, 3);
  reading = new AbortController();
  const signal = reading.signal;
  const result = await fetch(`surface/heights/${key}.bin`, { signal })
    .then((response) => (response.ok ? response.arrayBuffer() : null))
    .then((bytes) => (bytes ? metres(bytes, offset) : null))
    .catch(() => null);
  if (signal.aborted) return;
  height = result;
  describe();
}

function zoom(factor: number): void {
  const zoom = view.zoom * factor;
  view = clampView({ ...view, zoom, centerLon: zoom === 1 ? 0 : point?.lon ?? 0, centerLat: point?.lat ?? 0 });
  zoomIn.disabled = view.zoom >= 2 ** maxLevel;
  zoomOut.disabled = view.zoom === 1;
  void paint();
}

map.addEventListener("click", (event) => {
  const rect = map.getBoundingClientRect();
  void pick(((event.clientX - rect.left) * map.width) / rect.width, ((event.clientY - rect.top) * map.height) / rect.height);
});
const moves: Record<string, number[]> = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] };
map.addEventListener("keydown", (event) => {
  const move = moves[event.key];
  if (!move) return;
  event.preventDefault();
  const at = point ? projectFlat(view, point.lon, point.lat) : { x: map.width / 2, y: map.height / 2 };
  const x = at.x + move[0]!;
  void pick(view.zoom === 1 ? x : Math.min(map.width - 1, Math.max(0, x)), Math.min(map.height, Math.max(0, at.y + move[1]!)));
});
zoomIn.onclick = () => zoom(2);
zoomOut.onclick = () => zoom(0.5);
$("relief").onclick = () => {
  picture.hidden = true;
  $("terrain").hidden = false;
  $("clouds").setAttribute("aria-pressed", "false");
  $("relief").setAttribute("aria-pressed", "true");
  describe();
};
$("clouds").onclick = () => {
  $("terrain").hidden = true;
  picture.hidden = false;
  $("clouds").setAttribute("aria-pressed", "true");
  $("relief").setAttribute("aria-pressed", "false");
  day = recentDay(manifest.clouds, Date.now());
  picture.src = day ? `surface/clouds/${day}.webp` : "textures/clouds-2048.webp";
  describe();
};
picture.onerror = () => {
  if (!day) return;
  day = null;
  picture.src = "textures/clouds-2048.webp";
  describe();
};
document.addEventListener("kazoku-languagechange", () => queueMicrotask(describe));
zoom(1);
document.body.dataset["ready"] = "true";
