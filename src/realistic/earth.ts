// The realistic Earth as a scene for kazoku-ui's shared renderer: a sphere with a day, a night and a water picture, a cloud
// layer, and an atmosphere's glow, lit by the Sun where it really stands. It draws only when asked (`invalidate`), and holds only
// the texture sizes the zoom needs. three.js is the page's own: this file takes it as an argument and never imports it.
import type { AuroraForecast } from "../aurora/forecast.ts";
import { createAuroraLayer } from "../aurora/layer.ts";
import type * as THREE from "three";
import type { AssetCache, BuildContext, Item3D, Scene3D } from "@johnmorrisdotca/kazoku-ui/renderer";
import type { GeoPoint, GlobeView } from "../types.ts";
import type { SatelliteRef } from "../satellites/types.ts";
import { HOME_VIEW, lookAt } from "../view.ts";
import { AIR_QUALITY, AIR_THICKNESS_DEFAULT, AIR_VERT, airFrag, airTop } from "./air.ts";
import { CLOUD_FRAG, SURFACE_FRAG, SURFACE_VERT } from "./shaders.ts";
import { cloudFade, CLOUD_FADE_DEFAULT } from "./cloud-fade.ts";
import { newLightFade, stepLightFade, type LightFade } from "./light-fade.ts";
import { prefersLessMotion } from "../meteors/note.ts";
import { greenwichSidereal, subsolarPoint, unitVector } from "./sun.ts";
import type { PathHit } from "../space/paths.ts";
import { createSatelliteLayer, newSatelliteState, type SatelliteLayer, type SatelliteScreen, type SatelliteState } from "../space/satellite-layer.ts";
import type { Layer } from "./tiers.ts";
import { createTextureSet, type ThreeParts } from "./textures.ts";
import { createTileSet, type TileSet, type TileSources } from "./tile-set.ts";
import type { SkyFrame } from "../sky/frame.ts";
import { createBodyLabelLayer, newBodyLabelState, type BodyLabelLayer, type BodyLabelState } from "./body-label.ts";
import { beginPlaceSprites, createPlaceSprites, type PlaceSpriteData, type PlaceSprites } from "../markers/place-sprites.ts";
import { createMeteorLayer, newMeteorState, type MeteorLayer, type MeteorState } from "../meteors/layer.ts";
import { createBorderLayer, newBorderState, type BorderLayer, type BorderState } from "../borders/layer.ts";
import { CLOUD_SHELL_NEAR } from "../space/cloud-shell.ts";
import { createGridLayer, newGridState, type GridLayer, type GridState } from "../grid/layer.ts";
import { createStandingLayer, newStandingState, type StandingLayer, type StandingState } from "../standing/layer.ts";
import { createRouteLayer, newRouteState, type RouteLayer, type RouteState } from "../route/layer.ts";
import { pointOnEarth } from "./tiles.ts";
import { paintMinute } from "../paint/buffer.ts";
import { createPaintTexture } from "../paint/texture.ts";
export type { ThreeParts };

type Three = ThreeParts;
const RAD = Math.PI / 180;
/**
 * The glow reaches this many radii from the centre; the globe at 1x is drawn to fit inside it.
 *
 * @example
 * ```ts
 * import { ATMOSPHERE_OUTER } from "@johnmorrisdotca/chikyu-earth/realistic";
 *
 * console.log(ATMOSPHERE_OUTER);
 * ```
 */
export const ATMOSPHERE_OUTER = 1.08;
/**
 * The radius of the clouds' shell in the realistic look (the Earth's radius is 1): the space view's near shell, about 10 km up. A shell 38 km up (1.006) stood above the ground at the Earth's edge wherever there
 * was cloud, a lump of 0.006 of the globe's radius in pixels (12 pixels on a 4096 pixel canvas). The picture is orthographic, so there is no distance to switch by, and the depth is linear (1 to 120 over 24 bits),
 * so the low shell never fights the ground; it stays above the finer map tiles' own shells (1.0008 at most) by more than a face of the sphere dips (`GRID_COLUMNS`).
 */
export const CLOUD_RADIUS = CLOUD_SHELL_NEAR;
/** The columns of the sphere the Earth, its clouds and its air are drawn on. */
export const GRID_COLUMNS = 128;
const LAYERS: Layer[] = ["day", "night", "clouds", "water"];

/** What the scene reads at each draw; the element changes it and requests a draw. */
/**
 * How the Earth is lit: `sun` (the true light, with the night side dark and the city lights on it), `lit` (always lit, as if by daylight from the camera's side, the day picture and no city lights: the night side is never a black frame)
 * or `boost` (the true terminator, with the night side raised so the land and coasts read).
 *
 * @example
 * ```ts
 * import type { LightMode } from "@johnmorrisdotca/chikyu-earth/realistic";
 *
 * const modes: LightMode[] = ["sun", "lit", "boost"];
 * console.log(modes.join(", "));
 * ```
 */
export type LightMode = "sun" | "lit" | "boost";

/**
 * How the camera is held: `ground` (the default) over a place on the ground, so the Earth keeps still and the clock moves the light across it; `space` held in the stars, so the Earth turns beneath it as the clock runs and the day and night line stays
 * where the Sun really puts it; `sun` held on the Sun's side, so the day and night line keeps its place on the screen while the Earth turns beneath.
 *
 * @example
 * ```ts
 * import type { CameraMode } from "@johnmorrisdotca/chikyu-earth/realistic";
 *
 * const modes: CameraMode[] = ["ground", "space", "sun"];
 * console.log(modes.join(", "));
 * ```
 */
export type CameraMode = "ground" | "space" | "sun";

export interface EarthModel {
  aurora?: AuroraForecast | null;
  /** The home centre; the shared controls' yaw and tilt are added to it as in the flat globe. */
  centre: GeoPoint;
  view: GlobeView;
  /** The moment shown, in milliseconds since the epoch: it fixes where the Sun is and how far the clouds have drifted. */
  time: number;
  clouds: boolean;
  lights: boolean;
  /** How the Earth is lit (see `LightMode`). */
  light: LightMode;
  /** The cross-fade between the true light and `lit`, stepped at each draw (src/realistic/light-fade.ts). */
  lightFade: LightFade;
  /** How the camera is held (see `CameraMode`). */
  camera: CameraMode;
  /** How many times its real thickness the air is drawn, 1 to 5 (`AIR_THICKNESS_DEFAULT` until the element says otherwise); read at every draw. */
  airThickness: number;
  /** How fast the cloud picture is made to move eastward against the ground, degrees an hour: 0 (the default) keeps the clouds where the picture has them. The picture is one snapshot, not a forecast; a drift is only for life. */
  cloudDrift: number;
  /** The texel width in device pixels at which the clouds are gone (`cloud-fade`), 0 for no fade; and the share of the clouds shown at the last draw. */
  cloudFade: number;
  cloudShown: number;
  /** For the `space` camera: the Earth's turn against the stars (degrees) when the camera was set; null until the next draw sets it. */
  cameraSpin: number | null;
  /** Game seconds a second (the clock's speed): the satellites are placed from it. */
  speed: number;
  /** The satellites shown, the one chosen, and what the last draw did with them. */
  satellites: SatelliteState;
  /** Where the camera looked at the last draw (the element decides from it whether a new draw is worth it). */
  drawn: { view: GlobeView; time: number; radius: number; centre: GeoPoint } | null;
  /** The map tiles laid over the pictures while the scene is built: what they are doing, for a page or a test. */
  tiles: TileSet | null;
  /** The page's path under a point of the view (CSS pixels), within a radius, once a draw has been made and one is there. */
  pathAt: ((x: number, y: number, radius: number) => Omit<PathHit, "pointer"> | null) | null;
  /** The satellite at a point of the view (CSS pixels), within a radius, once a draw has been made and one is there. */
  pick: ((x: number, y: number, radius: number) => SatelliteRef | null) | null;
  /** Where a satellite of a shown group is on the screen as of the last draw, or `null`. */
  placeSatellite: ((ref: SatelliteRef) => SatelliteScreen | null) | null;
  /** The pixel ratio the textures are chosen for. */
  ratio(): number;
  /** Meteors seen from space (src/meteors/layer.ts): off unless the element switches them on. */
  meteors: MeteorState;
  /** The name written on the Earth (src/realistic/body-label.ts): off unless the element sets it. */
  bodyLabel: BodyLabelState;
  /** The borders of the countries and of their regions (src/borders/layer.ts): off unless the element switches them on. */
  borders: BorderState;
  /** The meridians and parallels (src/grid/layer.ts): off unless the element switches them on. */
  grid: GridState;
  /** A route between two places (src/route/layer.ts): off unless the element sets it. */
  route: RouteState;
  /** The things that stand on the ground (src/standing/layer.ts): none unless a page adds them. */
  standing: StandingState;
}

export interface EarthDeps {
  assets: AssetCache;
  /** Ends with a slash. */
  textureBase: () => string;
  /** The widest texture, 4096 at most. */
  cap: () => number;
  /** The map source of each layer now (the data door's: a source a page added, else the `tiles` folder), or none: the Earth then keeps the package's own pictures. */
  sources?: () => TileSources;
  /** Told once when the tile set has been read: the width in pixels of the finest level of each of its layers. */
  onTiles?: (layers: Record<string, number>) => void;
  invalidate: () => void;
  onError?: (error: unknown) => void;
  onTier?: (layer: Layer, width: number) => void;
  /** How much the air costs: `full` (12 samples along the ray and 4 toward the Sun) or `light` (6 and 2, for a small or slow device). Read once, when the scene is built. */
  air?: () => "full" | "light";
  /** The satellites could not be drawn (the three.js parts passed in lack `Points`). */
  onSatellitesError?: (error: unknown) => void;
  /** Where the sky falls on the screen at this draw, for the names of the stars and the constellation lines laid over it: the directions seen along the picture's own axes. */
  onSky?: (frame: SkyFrame) => void;
  /** The name written on the Earth could not be made (the three.js passed in lacks a part, or the label could not be loaded). */
  onLabelError?: (error: unknown) => void;
  /** Told after the tiles were put right for a draw: what the draw shows from each source is known now. */
  onTiled?: () => void;
  /** Told at the start of every draw, before anything is read for it. */
  onDraw?: () => void;
  /** Told at every draw where the disc is, for what is laid over it (markers). */
  onPose?: (pose: { lon: number; lat: number; radius: number; cx: number; cy: number; width: number; height: number }) => void;
  /** Where the satellite under the pointer is, or null. Called at each draw while one is under the pointer (and once when it is let go). */
  onHover?: (place: { x: number; y: number; visible: boolean } | null) => void;
  /** The rings the places' layer wants drawn in one draw call, read right after `onPose`. */
  placeSprites?: () => PlaceSpriteData | null;
  /** Told once, when the rings of the places that are not markers of their own were first wanted: whether the picture can draw them (false when the three.js parts passed in lack `Points`). */
  onPlaceRings?: (drawn: boolean) => void;
  /** While a fly-to runs: the view it has `TILE_AHEAD_MS` from now, for the tiles to fetch ahead; else `null`. */
  ahead?: () => GlobeView | null;
  /** The painted satellite trail, when the element has one. Read at every draw; nothing is uploaded while `step` returns false. */
  paint?: { data(): Uint8Array; width: number; height: number; step(ms: number): boolean; span(): number; on(): boolean };
}

export const newModel = (): EarthModel => ({
  centre: { lon: 0, lat: 0 },
  view: { ...HOME_VIEW },
  time: Date.now(),
  clouds: true,
  lights: true,
  light: "sun",
  lightFade: newLightFade(),
  camera: "space",
  airThickness: AIR_THICKNESS_DEFAULT,
  cloudDrift: 0,
  cloudFade: CLOUD_FADE_DEFAULT,
  cloudShown: 1,
  cameraSpin: null,
  speed: 1,
  satellites: newSatelliteState(),
  drawn: null,
  tiles: null,
  pick: null,
  pathAt: null,
  placeSatellite: null,
  ratio: () => Math.min(globalThis.devicePixelRatio || 1, 2),
  meteors: newMeteorState(),
  bodyLabel: newBodyLabelState(),
  borders: newBorderState(),
  grid: newGridState(),
  route: newRouteState(),
  standing: newStandingState(),
});

/**
 * The disc's radius in CSS pixels in a box of `width` x `height` at `zoom`: it fits the glow in the box at 1x.
 *
 * @param width - The box's width in CSS pixels.
 * @param height - The box's height in CSS pixels.
 * @param zoom - The view's zoom, 1 at Fit.
 * @returns The radius in CSS pixels, at least 1.
 *
 * @example
 * ```ts
 * import { discRadius } from "@johnmorrisdotca/chikyu-earth/realistic";
 *
 * console.log(discRadius(400, 400, 1).toFixed(1));
 * ```
 */
export const discRadius = (width: number, height: number, zoom: number): number => Math.max(1, (Math.min(width, height) / 2 / ATMOSPHERE_OUTER - 1) * zoom);

export { lookAt };

/**
 * The place the camera looks at for a moment: the home centre as it is (`ground`), the home centre as it was when the camera was set, carried west by the Earth's turn since (`space`), or the home centre read from the Sun's own place (`sun`: `0,0` is straight at noon).
 * It sets `cameraSpin` when the `space` camera has none yet. Pure apart from that.
 *
 * @param model - The model: its centre, camera, camera spin and the moment shown.
 * @returns The longitude and latitude the view is turned from (yaw and tilt are added to it by `lookAt`).
 *
 * @example
 * ```ts
 * import { cameraCentre } from "@johnmorrisdotca/chikyu-earth/realistic";
 *
 * const start = Date.UTC(2026, 10, 2, 12);
 * const model = { centre: { lon: 10, lat: 30 }, camera: "space" as const, cameraSpin: null, time: start };
 * cameraCentre(model);
 * model.time = start + 6 * 3_600_000;
 * console.log(cameraCentre(model).lon.toFixed(1));
 * ```
 */
export function cameraCentre(model: Pick<EarthModel, "centre" | "camera" | "cameraSpin" | "time">): GeoPoint {
  if (model.camera === "space") {
    const spin = greenwichSidereal(model.time);
    model.cameraSpin ??= spin;
    return { lon: model.centre.lon - (spin - model.cameraSpin), lat: model.centre.lat };
  }
  if (model.camera === "sun") {
    const sun = subsolarPoint(model.time);
    return { lon: sun.lon + model.centre.lon, lat: Math.max(-90, Math.min(90, sun.lat + model.centre.lat)) };
  }
  return model.centre;
}

/** An equirectangular sphere: +z is longitude 0 on the equator, +x east, +y north; v is 0 at the north pole (the top row of the picture). */
export function sphere(three: Three, columns: number, rows: number): THREE.BufferGeometry {
  const positions = new Float32Array((columns + 1) * (rows + 1) * 3);
  const uvs = new Float32Array((columns + 1) * (rows + 1) * 2);
  let p = 0;
  let q = 0;
  for (let j = 0; j <= rows; j += 1) {
    const lat = (0.5 - j / rows) * Math.PI;
    for (let i = 0; i <= columns; i += 1) {
      const lon = (i / columns - 0.5) * 2 * Math.PI;
      positions[p++] = Math.cos(lat) * Math.sin(lon);
      positions[p++] = Math.sin(lat);
      positions[p++] = Math.cos(lat) * Math.cos(lon);
      uvs[q++] = i / columns;
      uvs[q++] = j / rows;
    }
  }
  const index: number[] = [];
  for (let j = 0; j < rows; j += 1) {
    for (let i = 0; i < columns; i += 1) {
      const a = j * (columns + 1) + i;
      const b = a + columns + 1;
      index.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const geometry = new three.BufferGeometry();
  geometry.setAttribute("position", new three.BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new three.BufferAttribute(uvs, 2));
  geometry.setIndex(index);
  return geometry;
}

export function createEarthItem(model: EarthModel, deps: EarthDeps): Item3D<Three> {
  return {
    key: "chikyu-earth:realistic",
    async build({ three, width, height }: BuildContext<Three>): Promise<Scene3D> {
      let size = { width, height };
      const textures = await createTextureSet(three, LAYERS, {
        assets: deps.assets,
        textureBase: deps.textureBase,
        cap: deps.cap,
        invalidate: deps.invalidate,
        ...(deps.onError ? { onError: deps.onError } : {}),
        ...(deps.onTier ? { onTier: deps.onTier } : {}),
      });
      const uniform = textures.uniforms as Record<Layer, { value: THREE.Texture | null }>;

      const sunDir = { value: new three.Vector3(1, 0, 0) };
      /** The Sun in the Earth's own axes (before the view turns it), which the surface needs to find where a cloud's shadow falls. */
      const sunLocal = { value: new three.Vector3(1, 0, 0) };
      const cloudShift = { value: 0 };
      const grid = sphere(three, GRID_COLUMNS, 64);
      const surface = new three.ShaderMaterial({
        vertexShader: SURFACE_VERT,
        fragmentShader: SURFACE_FRAG,
        uniforms: { dayMap: uniform.day, nightMap: uniform.night, waterMap: uniform.water, cloudMap: uniform.clouds, sunDir, sunLocal, cloudShift, lights: { value: 1 }, boost: { value: 0 }, ortho: { value: 1 } },
      });
      const paint = createPaintTexture(three, { data: () => deps.paint?.data() ?? new Uint8Array(4), width: deps.paint?.width ?? 1, height: deps.paint?.height ?? 1 });
      Object.assign(surface.uniforms, paint.uniforms);
      const cloudMaterial = new three.ShaderMaterial({
        vertexShader: SURFACE_VERT,
        fragmentShader: CLOUD_FRAG,
        uniforms: { cloudMap: uniform.clouds, sunDir, shift: cloudShift, opacity: { value: 0.9 } },
        transparent: true,
        depthWrite: false,
      });
      // the air: light scattered once on its way through a shell 100 km thick, calculated for each pixel and laid over the surface. A device that is small or slow takes fewer samples (the `light` quality).
      const atmosphere = new three.ShaderMaterial({
        vertexShader: AIR_VERT,
        fragmentShader: airFrag(AIR_QUALITY[deps.air?.() ?? "full"]),
        uniforms: { sunDir, ortho: { value: 1 }, thick: { value: model.airThickness } },
        transparent: true,
        premultipliedAlpha: true,
        depthWrite: false,
      });

      const turned = new three.Group();
      const earth = new three.Mesh(grid, surface);
      const aurora = createAuroraLayer(three, earth, grid, sunLocal);
      const tiles: TileSet = createTileSet(
        three,
        turned,
        { sunDir, lights: surface.uniforms["lights"] as { value: number }, boost: surface.uniforms["boost"] as { value: number }, ortho: surface.uniforms["ortho"] as { value: number }, water: uniform.water, night: uniform.night, extra: { cloudMap: uniform.clouds, sunLocal, cloudShift, ...paint.uniforms } },
        { assets: deps.assets, sources: () => deps.sources?.() ?? {}, cap: deps.cap, invalidate: deps.invalidate, ...(deps.onTiles ? { onManifest: deps.onTiles } : {}) },
      );
      model.tiles = tiles;
      const clouds = new three.Mesh(grid, cloudMaterial);
      clouds.scale.setScalar(CLOUD_RADIUS);
      clouds.renderOrder = 2;
      turned.add(earth, clouds);
      const glow = new three.Mesh(grid, atmosphere);
      glow.scale.setScalar(airTop(model.airThickness));
      glow.renderOrder = 3;
      glow.frustumCulled = false;
      const scene = new three.Scene();
      scene.add(turned, glow);
      // the satellites are placed in space's own axes (x to the vernal equinox, y north); this group turns them into the Earth's axes (by the Earth's turn against the stars) and then as the Earth is turned in the view
      const inertial = new three.Group();
      const spun = new three.Group();
      inertial.add(spun);
      scene.add(inertial);
      let layer: SatelliteLayer | undefined;
      let hoverShown = false;
      // far enough in front that a geostationary satellite (6.6 radii out) is never behind the camera: an orthographic picture is the same from anywhere on the line
      const camera = new three.OrthographicCamera(-1, 1, 1, -1, 1, 120);
      camera.position.set(0, 0, 50);
      // the meteors: made the first time they are switched on, and asking for their own next draw while a streak is alive or one is due
      let meteors: MeteorLayer | null = null;
      let meteorTimer: ReturnType<typeof setTimeout> | undefined;
      let nameOn: BodyLabelLayer | null = null;
      let borders: BorderLayer | null = null;
      const placeRings: { sprites: PlaceSprites | null; tried: boolean } = { sprites: null, tried: false };
      let gridLayer: GridLayer | null = null;
      let routeLayer: RouteLayer | null = null;
      let standing: StandingLayer | null = null;

      return {
        scene,
        camera,
        update() {
          deps.onDraw?.();
          const view = model.view;
          const centre = cameraCentre(model);
          const look = lookAt(centre, view);
          turned.rotation.set(look.lat * RAD, -look.lon * RAD, 0, "XYZ");
          inertial.rotation.copy(turned.rotation);
          const spin = greenwichSidereal(model.time);
          spun.rotation.set(0, -(spin + 90) * RAD, 0);
          const [sx, sy, sz] = unitVector(subsolarPoint(model.time));
          sunLocal.value.set(sx, sy, sz);
          aurora.sync(model.aurora ?? null);
          sunDir.value.set(sx, sy, sz).applyEuler(turned.rotation);
          const fade = stepLightFade(model.lightFade, model.light === "lit", performance.now(), prefersLessMotion());
          // one more frame while it moves, and none once it has arrived
          if (fade.fading) deps.invalidate();
          if (fade.mix > 0) {
            // between the true light and daylight from the camera's side: the direction is mixed, and a mix that cancels (the Sun straight behind) is the camera's side
            const x = sunDir.value.x * (1 - fade.mix);
            const y = sunDir.value.y * (1 - fade.mix);
            const z = sunDir.value.z * (1 - fade.mix) + fade.mix;
            const length = Math.hypot(x, y, z);
            if (length > 1e-6) sunDir.value.set(x / length, y / length, z / length);
            else sunDir.value.set(0, 0, 1);
          }
          cloudShift.value = -(((model.time / 3_600_000) * model.cloudDrift) % 360) / 360;
          atmosphere.uniforms["thick"]!.value = model.airThickness;
          glow.scale.setScalar(airTop(model.airThickness));
          surface.uniforms["lights"]!.value = model.lights ? 1 - fade.mix : 0;
          surface.uniforms["boost"]!.value = model.light === "boost" ? 1 : 0;
          const radius = discRadius(size.width, size.height, view.zoom);
          model.cloudShown = cloudFade(radius * model.ratio(), model.cloudFade);
          cloudMaterial.uniforms["opacity"]!.value = 0.9 * model.cloudShown;
          clouds.visible = model.clouds && model.cloudShown > 0;
          camera.left = (-size.width / 2 - view.panX) / radius;
          camera.right = (size.width / 2 - view.panX) / radius;
          camera.top = (size.height / 2 + view.panY) / radius;
          camera.bottom = (-size.height / 2 + view.panY) / radius;
          camera.updateProjectionMatrix();
          if (!layer && model.satellites.groups.size > 0) {
            try {
              layer = createSatelliteLayer(three, spun, model.satellites, model.ratio);
            } catch (error) {
              model.satellites.groups.clear();
              deps.onSatellitesError?.(error);
            }
          }
          layer?.update(model.time, model.speed, radius, size);
          model.pick = layer ? (x, y, radius) => layer!.pick(x, y, camera, size, radius) : null;
          model.pathAt = layer ? (x, y, radius) => layer!.pathAt(x, y, camera, size, radius) : null;
          model.placeSatellite = layer ? (ref) => layer!.placeOf(ref, camera, size) : null;
          if (layer && deps.onHover) {
            const hover = model.satellites.hover;
            const ref = hover.enabled && hover.ref && hover.fade > 0 ? hover.ref : null;
            const at = ref ? layer.placeOf(ref, camera, size) : null;
            const place = at ? { x: at.x, y: at.y, visible: at.visible } : null;
            if (place || hoverShown) deps.onHover(place);
            hoverShown = place !== null;
          }
          model.drawn = { view: { ...view }, time: model.time, radius, centre: { ...centre } };
          textures.sync(radius * model.ratio());
          const next = deps.ahead?.();
          const nextLook = next ? lookAt(centre, next) : null;
          const ahead = next && nextLook ? (most: number) => ({ lon: nextLook.lon, lat: nextLook.lat, width: size.width, height: size.height, panX: next.panX, panY: next.panY, radius: Math.min(most, discRadius(size.width, size.height, next.zoom)) }) : undefined;
          tiles.sync({ lon: look.lon, lat: look.lat, width: size.width, height: size.height, panX: view.panX, panY: view.panY, radius }, [sunDir.value.x, sunDir.value.y, sunDir.value.z], true, model.ratio(), ahead);
          deps.onTiled?.();
          // the name written on the Earth: the layer is made the first time the settings ask for it, and keeps itself right
          if (model.bodyLabel.settings && !nameOn) nameOn = createBodyLabelLayer(three, turned, model.bodyLabel, { invalidate: deps.invalidate, ...(deps.onLabelError ? { onError: deps.onLabelError } : {}) });
          nameOn?.sync(camera, radius);
          deps.onPose?.({ lon: look.lon, lat: look.lat, radius, cx: size.width / 2 + view.panX, cy: size.height / 2 + view.panY, width: size.width, height: size.height });
          // the sky after the places, the markers and the city names, so its names keep clear of what they take as it is laid out
          if (deps.onSky) {
            // the sky as the picture's own axes see it: a direction in space, turned as the satellites are into the picture's axes, falls where its sideways and upward parts say, in front when it points towards the viewer
            spun.updateWorldMatrix(true, false);
            const sky = new three.Vector3();
            const scale = Math.min(size.width, size.height) / 2;
            const cx = size.width / 2 + view.panX;
            const cy = size.height / 2 + view.panY;
            deps.onSky({
              width: size.width,
              height: size.height,
              discs: [{ x: cx, y: cy, radius: radius * airTop(model.airThickness) }],
              project(rightAscension, declination, out) {
                const r = rightAscension * RAD;
                const d = declination * RAD;
                sky.set(Math.cos(d) * Math.cos(r), Math.sin(d), -Math.cos(d) * Math.sin(r)).transformDirection(spun.matrixWorld);
                out.x = cx + scale * sky.x;
                out.y = cy - scale * sky.y;
                return sky.z > 0;
              },
            });
          }
          // the borders: made the first time a set is switched on, above the clouds and under the air
          if ((model.borders.countries || model.borders.regions) && !borders && !model.borders.stats.failed) {
            try {
              borders = createBorderLayer(three, turned, model.borders, deps.invalidate, 2.5);
            } catch (error) {
              model.borders.stats.failed = true;
              model.borders.onError?.(error);
            }
          }
          if (borders) {
            // the ground the view shows, as a grid of 5 by 5 points across the box, each reaching half a cell's diagonal and a margin for the ground leaning away towards the edge
            const pose = { lon: look.lon, lat: look.lat, width: size.width, height: size.height, panX: view.panX, panY: view.panY, radius };
            const points: GeoPoint[] = [];
            for (let i = 0; i <= 4; i += 1) for (let j = 0; j <= 4; j += 1) {
              const at = pointOnEarth(pose, (size.width * i) / 4, (size.height * j) / 4);
              if (at) points.push(at);
            }
            borders.sync({ points: points.length > 0 ? points : [look], angle: Math.asin(Math.min(1, (1.4 * Math.hypot(size.width, size.height)) / 8 / radius)) / RAD, radius });
          }
          const spriteData = deps.placeSprites?.() ?? null;
          if (beginPlaceSprites(placeRings, spriteData, () => createPlaceSprites(three, turned, sunDir))) {
            // told once: without `Points` the page's layer draws these rings itself
            deps.onPlaceRings?.(placeRings.sprites !== null);
          }
          placeRings.sprites?.sync(spriteData, model.ratio(), size.width, size.height, model.light === "lit");
          // the grid: made the first time it is switched on, over the ground and under the clouds
          if (model.grid.on && !gridLayer && !model.grid.stats.failed) {
            try {
              gridLayer = createGridLayer(three, turned, model.grid, sunDir, 1.5);
            } catch (error) {
              model.grid.stats.failed = true;
              model.grid.onError?.(error);
            }
          }
          gridLayer?.sync(radius);
          if ((model.route.ends || routeLayer) && !routeLayer && !model.route.failed) {
            try {
              routeLayer = createRouteLayer(three, turned, model.route);
            } catch (error) {
              model.route.failed = true;
              console.warn(error instanceof Error ? error.message : error);
            }
          }
          routeLayer?.sync();
          if (model.standing.items.size > 0 && !standing && !model.standing.failed) {
            try {
              standing = createStandingLayer(three, scene, model.standing, deps.invalidate);
            } catch (error) {
              model.standing.failed = true;
              console.warn(error instanceof Error ? error.message : error);
            }
          }
          standing?.sync({ look, radius, cx: size.width / 2 + view.panX, cy: size.height / 2 + view.panY });
          if (deps.paint) {
            const changed = deps.paint.step(model.time);
            paint.sync(deps.paint.on(), changed);
            paint.uniforms.paintNow.value = paintMinute(model.time);
            paint.uniforms.paintSpan.value = deps.paint.span();
            paint.uniforms.paintOn.value = deps.paint.on() ? 1 : 0;
          }
          if (model.meteors.on && !meteors) meteors = createMeteorLayer(three, turned, model.meteors);
          if (meteors) {
            const wait = meteors.step({ now: performance.now(), time: model.time, facing: unitVector({ lon: look.lon, lat: look.lat }), sun: [sx, sy, sz], radius, width: size.width, height: size.height });
            clearTimeout(meteorTimer);
            meteorTimer = Number.isFinite(wait) ? setTimeout(deps.invalidate, wait) : undefined;
          }
          return false;
        },
        resize(next, nextHeight) {
          size = { width: next, height: nextHeight };
        },
        dispose() {
          layer?.dispose();
          model.pick = null;
          model.pathAt = null;
          model.placeSatellite = null;
          clearTimeout(meteorTimer);
          meteors?.dispose();
          nameOn?.dispose();
          borders?.dispose();
          placeRings.sprites?.dispose();
          gridLayer?.dispose();
          routeLayer?.dispose();
          standing?.dispose();
          model.tiles = null;
          tiles.dispose();
          textures.dispose();
          aurora.dispose();
          grid.dispose();
          paint.dispose();
          surface.dispose();
          cloudMaterial.dispose();
          atmosphere.dispose();
        },
      };
    },
  };
}
