// <chikyu-space>: the Earth, the Moon, the Sun and the planets where they are at a date and time, drawn with three.js through kazoku-ui's shared renderer. Optional:
// the line globe and the Earth from space need neither this nor astronomy-engine. It draws only when something changes, at most 30 times a second.
import { upgradeProperties } from "../upgrade.ts";
import type { SharedRenderer, View } from "@johnmorrisdotca/kazoku-ui/renderer";
import { carryControls, wrapYaw, type ElementControls, type ViewController } from "@johnmorrisdotca/kazoku-ui/view-controls";
import { adoptStyles } from "../adopt.ts";
import type { GeoPoint } from "../types.ts";
import { airFor, readAirThickness } from "../realistic/air.ts";
import { readCloudFade } from "../realistic/cloud-fade.ts";
import { BODY_LABEL_ATTRIBUTES, bodyLabelText, loadMicromaJP, readBodyLabel, type BodyLabelSettings } from "../realistic/body-label.ts";
import { createSkyHost, SKY_ATTRIBUTES, SKY_STYLE, type SkyHost } from "../sky/host.ts";
import type { SkyKeepClear } from "../sky/keep-clear.ts";
import { keepOutBoxes, readKeepOut, type KeepOut, type NameBox } from "../cities/keep-out.ts";
import type { SkyLabelStyle } from "../sky/style.ts";
import { cleanPlaces, readPlaceGroups, readPlaceLayers, readPlaces, type Place, type PlaceLook, type PlaceView } from "../markers/places.ts";
import { readHereCity } from "../markers/here-city.ts";
import { createHereCity, type HereCityHost } from "../markers/here-city-host.ts";
import { bindPlaceKeys, type PlaceKeys } from "../markers/place-keys.ts";
import { createPlaceLayer, PLACE_STYLE, placeClick, placesLostNotice, readPlaceLook, type PlaceLayer, type SatelliteMark } from "../markers/place-layer.ts";
import { aimAt, findPlace, PLACE_GLIDE_MS } from "../markers/go-to-place.ts";
import { subsolarPoint } from "../realistic/sun.ts";
import { SHORT_NAMES } from "../satellites/names.ts";
import { CITY_NAMES_ATTRIBUTES, CITY_NAMES_STYLE, createCityHost, type CityHost, type CityNamesStyle } from "../cities/host.ts";
import { BORDER_ATTRIBUTES, BORDER_REGIONS_RADIUS, readBorders, type BorderSets } from "../borders/lines.ts";
import type { BorderData, BorderStats } from "../borders/layer.ts";
import { GRID_ATTRIBUTES, readGrid } from "../grid/lines.ts";
import { readRoute, routeLeg, routeText, type RouteLeg } from "../route.ts";
import { applyRoute } from "../route/layer.ts";
import type { GridStats } from "../grid/layer.ts";
import { BEAM_ATTRIBUTES, readBeam } from "../beam/geometry.ts";
import type { BeamStats } from "../beam/layer.ts";
import { COUNTRY_NAMES_ATTRIBUTES, type CountryFrame } from "../country-names/geometry.ts";
import { COUNTRY_NAMES_STYLE, createCountryHost, type CountryHost, type CountryNamesStats, type CountryNamesStyle } from "../country-names/host.ts";
import { REGION_LAYER, REGION_NAMES_ATTRIBUTES, REGION_NAMES_STYLE, regionShapes } from "../region-names/host.ts";
import { SEA_NAMES_ATTRIBUTES, readSeaNames } from "../sea-names/geometry.ts";
import { SEA_NAMES_STYLE, createSeaHost, type SeaHost, type SeaNamesStats } from "../sea-names/host.ts";

import { createGate, frameCap, smallDevice, type Gate } from "../realistic/gate.ts";
import { framesPerSecond, readSmoothFps, smoothCap, SMOOTH_UP_TO, waitFor, watchLowBattery } from "../realistic/pace.ts";
import { createFinerHolder, GIBS_ID } from "../door/gibs.ts";
import { folderSource } from "../door/map.ts";
import { TILE_AHEAD_MS, type TileSources, type TileStats } from "../realistic/tile-set.ts";
import { setThreeLoader, takeRenderer } from "../realistic/shared.ts";
import type { ThreeParts } from "../realistic/textures.ts";
import type { LightMode } from "../realistic/earth.ts";
import { NOTES_STYLE, setAirNote } from "../realistic/air-note.ts";
import { IMMERSIVE_STYLE, immersiveWheel } from "../realistic/immersive.ts";
import type { AuroraStatus } from "../aurora/forecast.ts";
import { auroraEnabled, createAuroraHost } from "../aurora/host.ts";
import { readMeteorStrength } from "../meteors/strength.ts";
import { METEOR_NOTE_STYLE, prefersLessMotion, setMeteorNote } from "../meteors/note.ts";
import { MAX_TEXTURE, type Layer } from "../realistic/tiers.ts";
import type { SatelliteInfo, SatelliteRef, Satellites } from "../satellites/types.ts";
import type { SatelliteHistory } from "../satellites/history.ts";
import { trailOrbits } from "./trail.ts";
import { descentFloorKm, FLY_HEIGHT_KM, FLY_MIN_KM, flyAim, flyAt, flyDistance, flyLonLat, flyStateAt, flyStill, planFly, type FlyPhase, type FlyPlan, type FlyPoint } from "./fly.ts";
import { AU_IN_EARTH_RADII, EARTH_RADIUS_KM, frameAt, type PlanetName } from "./ephemeris.ts";
import { MAX_ORBIT_GROUP, readStreakMax, type SatelliteScreen, type SatelliteStyle } from "./satellite-layer.ts";
import { applySatelliteFocus, satelliteEmphasis, satelliteGroupRows, shellRadiusOf, zoomForPerspectiveShell, type SatelliteOthers } from "./satellite-focus.ts";
import { claimPress } from "../sky/claim.ts";
import { bindPaths, emptyPathStats, pointerOf, readPathPriority, type PathControls, type PathStats } from "./path-controls.ts";
import { styleTable, type PathHit, type PathRequest, type PathStyle } from "./paths.ts";
import { bindSatelliteHover, hoverPathOn, hoverStyleOf, namesOnHover as namesHoverOn, type SatelliteHover } from "./satellite-hover.ts";
import { clampFollow, retargetFollow } from "./follow.ts";
import { COMPASS_HTML, COMPASS_STYLE, createCompass, readCompass, readCompassOffset, readCompassPlace, type Compass, type CompassOffset, type CompassPlace } from "./compass.ts";
import type { RideUp } from "./north-up.ts";
import { OUTSIDE_KM, RIDE_FACES, rideTiltLimits, rideTurnDegrees, type RideDrag, type RideFace, type RideLook, type RideModelSize, type RideViewpoint } from "./ride.ts";
import { placeAround, placeMoon, placeSun, RADIUS, type ScaleMode } from "./scale.ts";
import { BODY_NAMES, type CameraMode, createSpaceItem, DEFAULT_EARTH_SIZE, newSpaceModel, type BodyName, type BodyPainter, type BodyPlace, type RideTarget, type RideTrack, type SatellitePainter, type SpaceModel } from "./scene.ts";
import { createPaintState, paintedGround, paintedPeriod, type PaintSpec } from "../paint/buffer.ts";

export { BODY_NAMES, type BodyName, type CameraMode, type RideTarget };

let painter: BodyPainter | undefined;
let satellitePainter: SatellitePainter | undefined;

/**
 * Change how the Sun and the planets are drawn (before the first element connects): the space view keeps their places, sizes, light, names and orbits and asks
 * the painter only for what to draw at each place (see `BodyPainter`). Left alone, they are plain spheres in the right colours.
 *
 * @param next - The painter to use, or `undefined` for the plain one.
 *
 * @example
 * ```ts no-run
 * import { plainPainter } from "@johnmorrisdotca/chikyu-earth/space";
 * import { setBodyPainter } from "@johnmorrisdotca/chikyu-earth/space/element";
 *
 * setBodyPainter({ make: (three, name) => plainPainter.make(three, name) });
 * ```
 */
export function setBodyPainter(next: BodyPainter | undefined): void {
  painter = next;
}

/**
 * Where the 3D models of large satellites come from if the page has any: the package ships none. With a painter set, a satellite followed (`ride(ref, { view: "follow" })`) that the painter has a model for is drawn as that model, in the middle
 * of the picture at a readable size, pointed the way it flies, lit by the Sun; a satellite it has none for stays a dot. See `SatellitePainter`.
 *
 * @param next - The painter, or `undefined` for none.
 *
 * @example
 * ```ts no-run
 * import { setSatellitePainter } from "@johnmorrisdotca/chikyu-earth/space/element";
 *
 * setSatellitePainter({ has: (norad) => norad === 25544, make: async () => null });
 * ```
 */
export function setSatellitePainter(next: SatellitePainter | undefined): void {
  satellitePainter = next;
}

/** Mean radii in kilometres (IAU), for what a click tells. */
const RADIUS_KM: Record<BodyName, number> = { Sun: 695_700, Mercury: 2439.7, Venus: 6051.8, Earth: 6371, Moon: 1737.4, Mars: 3389.5, Jupiter: 69_911, Saturn: 58_232, Uranus: 25_362, Neptune: 24_622, Pluto: 1188.3 };

/**
 * What a page can tell a reader about a body now.
 *
 * @example
 * ```ts no-run
 * import type { BodyInfo } from "@johnmorrisdotca/chikyu-earth/space/element";
 *
 * const info: BodyInfo = { name: "Mars", radiusKm: 3389.5, distanceKm: 225_000_000 };
 * console.log(`${info.name}: ${info.radiusKm} km`);
 * ```
 */
export interface BodyInfo {
  name: BodyName;
  /** Mean radius, kilometres. */
  radiusKm: number;
  /** Distance from the Earth's centre now, kilometres (0 for the Earth). */
  distanceKm: number;
}

export { setThreeLoader };
type Three = ThreeParts;
/**
 * What the space view is doing: `loading`, `live`, `unavailable` (no WebGL), `lost` (the GPU took the context; it comes back by itself) or `idle` (another view has the page's one context).
 *
 * @example
 * ```ts no-run
 * import type { ChikyuSpace, SpaceState } from "@johnmorrisdotca/chikyu-earth/space/element";
 *
 * const stateOf = (space: ChikyuSpace): SpaceState => space.stats.state;
 * console.log(typeof stateOf);
 * ```
 */
export type SpaceState = "loading" | "live" | "unavailable" | "lost" | "idle";
/**
 * A named distance for `zoomFor`: the Earth, the Moon, the Sun, the inner planets, the whole solar system, or a planet with its nearer moons (`Jupiter-moons`: the zoom that shows them, when a body painter that draws moons is set).
 *
 * @example
 * ```ts no-run
 * import type { ChikyuSpace, SpacePreset } from "@johnmorrisdotca/chikyu-earth/space/element";
 *
 * const zoomTo = (space: ChikyuSpace, preset: SpacePreset): number => space.zoomFor(preset);
 * console.log(typeof zoomTo);
 * ```
 */
export type SpacePreset = "earth" | "moon" | "sun" | "inner" | "solar-system" | `${Exclude<PlanetName, "Mercury" | "Venus">}-moons`;

/**
 * How a ride along is done: `view` `from` (the default) puts the camera at the body looking at the Earth, `follow` keeps it a fixed distance from the body looking at it (`distanceKm`, 3000 by default,
 * for a satellite; a planet or the Moon is kept at the distance the zoom says); `above` (a satellite only; a body is followed) puts it on the line from the Earth's centre through the satellite, `distanceKm` (divided by the zoom) above it, looking straight down at it with the way it is going at the top
 * of the picture, the satellite held in the middle while the Earth turns beneath (a drag turns the picture about the satellite and tips the camera back or ahead of it); `look` `down` (the default) or `horizon` is where a camera at the body points; `face` opens looking one way (see `face`); `smooth` (the default) glides
 * from the old camera to the new one in about a second and a bit, and jumps instead for a reader who prefers reduced motion.
 *
 * @example
 * ```ts no-run
 * import type { RideOptions } from "@johnmorrisdotca/chikyu-earth/space/element";
 *
 * const options: RideOptions = { view: "from", look: "horizon" };
 * console.log(options.look);
 * ```
 */
export interface RideOptions {
  view?: "from" | "follow" | "above";
  look?: RideLook;
  /** Face this way as the ride opens (`face`). Left out of a ride above a satellite and of a body followed, which have no ways to face. */
  face?: RideFace;
  /** The radius of the ridden satellite's model as a share of the picture's height (0.02 to 1.2), for this ride: the element's `ride-model-share` when not given. Along the way it goes the default is 0.22, above the satellite 0.17 (its size at the lowest height). */
  modelShare?: number;
  /** Where the model's middle sits, as a share of the picture's height from the top (0.5 to 1.4: 0.5 the middle, 1 the bottom edge), for this ride along the way it goes: the element's `ride-model-seat` when not given; 0.86 by default. */
  modelSeat?: number;
  /** `outside` (the default, or the element\'s `ride-viewpoint`) shows the satellite: with `view: "from"` the camera is a little behind and above it (straight above it with `look: "down"`), and a satellite the page has no model for is drawn small from the package's own sketch of its kind. `inside` is the camera at the satellite, as before, and no sketch. A body is always ridden from inside. */
  viewpoint?: RideViewpoint;
  /** `distance` (the default, or the element's `ride-model-size`) lets the model of a satellite seen from above shrink as the camera rises and hand over to the ordinary mark, ring and name, between 1,000 and 2,000 km; `fixed` keeps one share of the picture at every height. */
  modelSize?: RideModelSize;
  /** What a drag does in an outside ride from the satellite (`view: "from"`): `head` (the default, or the element's `ride-drag`) turns the view where the camera is, like turning your head, so the camera keeps its place behind and above the satellite and the scene turns round it; `orbit` takes the camera round the satellite as it looks about, so the satellite stays in the same place in the picture and is seen from every side, as a ride did up to 0.51. */
  drag?: RideDrag;
  /** Which way is up in the view above a satellite (`view: "above"`): `travel` (the default, or the element's `ride-up`) puts the way the satellite is going at the top of the picture, `north` puts north there, so the satellite is seen to go the way it really goes over the ground. Within 3 degrees of a pole it is `travel` (mixed in smoothly out to 6). A drag turns the picture from there. */
  up?: RideUp;
  /** How far back the camera is kept from the satellite in an outside ride, in kilometres (`view: "from"`; the element's `ride-outside-km` when not given, else 25). It is never more than half the satellite's height. */
  outsideKm?: number;
  /** How long the glide to this ride lasts: a number of milliseconds (1200 by default), or `{ minMs, maxMs }` for a length that follows how far the camera has to move (`rideGlideMs`: 800 to 4000 ms by default, about 1.2 s for a 25 km hop and 3 s for 3,000 km; from one satellite to another, the way along the great circle, `satelliteGlideKm`). */
  glide?: number | { minMs?: number; maxMs?: number };
  distanceKm?: number;
  smooth?: boolean;
}

/**
 * What `observe` can be told: how many orbits of trail, its colour, and the ride's own distance and smoothness.
 *
 * @example
 * ```ts no-run
 * import type { ObserveOptions } from "@johnmorrisdotca/chikyu-earth/space/element";
 *
 * const options: ObserveOptions = { orbits: 5, colour: "#ffd479", distanceKm: 2000 };
 * console.log(options.orbits);
 * ```
 */
export interface ObserveOptions {
  /** How many orbits of the satellite's path before the moment shown are drawn as its trail: 0.25 to 20, 3 by default. */
  orbits?: number;
  /** Any CSS colour for the trail (default: a light blue). */
  colour?: string;
  /** How far back the camera keeps from the satellite, kilometres (3000 by default, as a followed satellite). */
  distanceKm?: number;
  /** Glide to the view (default: true); false, or a reader who prefers reduced motion, jumps. */
  smooth?: boolean;
}

/**
 * The options of `flyTo`.
 *
 * @example
 * ```ts no-run
 * import type { FlyOptions } from "@johnmorrisdotca/chikyu-earth/space/element";
 *
 * const options: FlyOptions = { height: 30, phase: "both" };
 * console.log(options.height);
 * ```
 */
export interface FlyOptions {
  /** The height to come down to, in kilometres above the ground (`FLY_HEIGHT_KM`, 30, by default; never under `FLY_MIN_KM`, 15). `across` keeps the height it has. */
  height?: number;
  /** `across`, `down` or `both` (the default): see `FlyPhase`. */
  phase?: FlyPhase;
  /** Fly (default: true); false, a reader who prefers reduced motion, or a picture that is not live yet, jumps there. */
  smooth?: boolean;
  /** Ends the move where it is, as a hand on the view does. */
  signal?: AbortSignal;
}

/**
 * How a fly-to ended, as `flyTo` gives it and `chikyu-fly-end` sends it: `arrived`, `redirected` (a new `flyTo` or `goToPlace` took it over, carrying its speed on), or `stopped` (a hand on the view, the
 * signal, a ride, or the element leaving the page); the place, the phase, the camera's height then, and what held the descent up (`held`: `no-finer` where no finer picture lies under the place,
 * `zoom-max` at a `zoom-max` the page set, else `null`).
 *
 * @example
 * ```ts no-run
 * import type { FlyEnd } from "@johnmorrisdotca/chikyu-earth/space/element";
 *
 * const say = (end: FlyEnd): string => `${end.reason} at ${Math.round(end.heightKm)} km`;
 * console.log(typeof say);
 * ```
 */
export interface FlyEnd {
  reason: "arrived" | "redirected" | "stopped";
  lon: number;
  lat: number;
  phase: FlyPhase;
  heightKm: number;
  held: FlyHeld;
}

/**
 * What held a descent above the height asked for: `no-finer` (no finer picture under the place: `FLY_FLOOR_KM`), `zoom-max` (the page's own `zoom-max`), or `null`.
 *
 * @example
 * ```ts no-run
 * import type { FlyHeld } from "@johnmorrisdotca/chikyu-earth/space/element";
 *
 * const held: FlyHeld = "no-finer";
 * console.log(held);
 * ```
 */
export type FlyHeld = "no-finer" | "zoom-max" | null;

/**
 * What the camera is riding along with now: the body or satellite, how (`from`, `follow` or `above`), where it looks, the facing it looks round from (`null` when none was chosen), and the distance kept for a satellite.
 *
 * @example
 * ```ts no-run
 * import type { Riding } from "@johnmorrisdotca/chikyu-earth/space/element";
 *
 * const describe = (ride: Riding | null): string => (ride ? `${ride.view} ${typeof ride.target === "string" ? ride.target : ride.target.group}` : "not riding");
 * console.log(typeof describe);
 * ```
 */
export interface Riding {
  target: RideTarget;
  view: "from" | "follow" | "above";
  look: RideLook;
  face: RideFace | null;
  distanceKm: number;
  /** `outside` or `inside` (see `RideOptions`). */
  viewpoint: RideViewpoint;
  /** How far back an outside ride keeps the camera, in kilometres (see `RideOptions`). */
  outsideKm: number;
  /** `distance` or `fixed` (see `RideOptions`). */
  modelSize: RideModelSize;
  /** `head` or `orbit` (see `RideOptions`). */
  drag: RideDrag;
  /** `travel` or `north` (see `RideOptions`). */
  up: RideUp;
}

const FACE_KEYS: Record<string, RideFace> = { w: "ahead", s: "behind", a: "left", d: "right", r: "up", f: "down" };

type SatelliteStats = { groups: number; placed: number; segments: number; tooFast: boolean; dotScale: number; longestStreakPx: number; streakCapPx: number; weight: number; fade: number; earthPx: number; epochMs: number; propagations: number; lastBatchMs: number; maxBatchMs: number; updateMs: number; maxUpdateMs: number; averageUpdateMs: number; updates: number; selectedRing: boolean; hoverPath: boolean; hoverOpacity: number; selectedOpacity: number; orbitLines: number; estimated: number; trailPoints: number; trailBuilds: number };

/** A `light` attribute: `lit` or `boost`, else the true sun. */
const readLight = (value: string | null): LightMode => (value === "lit" || value === "boost" ? value : "sun");
const RAD = Math.PI / 180;
/** A `camera` attribute: `ground` or `sun`, else the camera held in the stars (the default: the Earth turns beneath it). */
const readCamera = (value: string | null): CameraMode => (value === "ground" || value === "sun" ? value : "space");
/** A number attribute within a range, or the fallback. */
const readNumber = (value: string | null, fallback: number, min: number, max: number): number => {
  if (value === null || value.trim() === "") return fallback;
  const n = Number(value);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};
/** The Earth's own turn, degrees a second. */
const EARTH_RATE = 360 / 86_164.0905;
/** The fastest a satellite orbits, degrees a second (a low orbit: 88 minutes). */
const SATELLITE_RATE = 360 / (88 * 60);
const SATELLITE_COLORS = ["#ffd54f", "#7fd4ff", "#ff8fa3", "#9ef0a8"];
const REAL_TIME_TICK_MS = 60_000;
/** The least time between two `chikyu-timechange` events while time runs: a few a second at most, however fast the picture is drawn. */
const TIME_EVENT_MS = 250;
/**
 * Tilt to the poles. The zoom is the camera's distance: a millionth of Fit takes in the whole solar system (the views of the planets and their distances need that much), and 2.5 times is as close as the Earth's 4096 pixel picture and the body textures stay sharp.
 * Riding at a body looking at the Earth, the zoom only changes the camera's field of view: 0.5 to 40.
 */
const LIMITS = { tiltMax: 90, zoomMin: 0.000001, zoomMax: 2.5 };
/** What the controls say a reader's own hand did: any of these ends a fly-to where it is. */
const HANDS = new Set(["drag", "pinch", "wheel", "key", "zoom", "pan", "front", "fit"]);
/** A number from an attribute, clamped between `min` and `max`; `null` when it is absent or not a number. */
function readFrame(value: string | null, min: number, max: number): number | null {
  if (value === null || value.trim() === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : null;
}
/** The distance an outside ride keeps, in kilometres, from an option or an attribute: a positive number, else `null`. */
function readOutsideKm(value: number | string | null | undefined): number | null {
  const number = typeof value === "string" ? (value.trim() === "" ? NaN : Number(value)) : value;
  return typeof number === "number" && Number.isFinite(number) && number > 0 ? number : null;
}
/** The length of the glide to a ride: a number of milliseconds as given (0 to 20,000), or a length that follows the distance (the option's `minMs` and `maxMs`), with the length the glide has until the first draw knows the distance. */
function readGlide(value: RideOptions["glide"]): { duration: number; scaled?: { minMs: number; maxMs: number } } {
  if (typeof value === "number" && Number.isFinite(value)) return { duration: Math.min(20_000, Math.max(0, value)) };
  if (value && typeof value === "object") {
    const minMs = typeof value.minMs === "number" && Number.isFinite(value.minMs) ? Math.min(20_000, Math.max(0, value.minMs)) : 800;
    const maxMs = typeof value.maxMs === "number" && Number.isFinite(value.maxMs) ? Math.min(20_000, Math.max(minMs, value.maxMs)) : Math.max(minMs, 4000);
    return { duration: minMs, scaled: { minMs, maxMs } };
  }
  return { duration: 1200 };
}
/** An option's number clamped between `min` and `max`, or `undefined` when it is not given. */
function clampFrame(value: number | undefined, min: number, max: number): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : undefined;
}
const RIDE_ZOOM = { "zoom-min": "0.5", "zoom-max": "40" };

const readCentre = (value: string | null): GeoPoint | null => {
  if (!value) return null;
  const [lon, lat] = value.split(",").map((part) => Number(part.trim()));
  if (!Number.isFinite(lon) || !Number.isFinite(lat) || Math.abs(lon!) > 180 || Math.abs(lat!) > 90) return null;
  return { lon: lon!, lat: lat! };
};
const readTime = (value: string | null): number | "now" => {
  if (value === null || value === "" || value === "now") return "now";
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? ms : "now";
};

const STYLE = `:host{display:block;aspect-ratio:1/1;position:relative;overflow:hidden;isolation:isolate}${IMMERSIVE_STYLE}#stage,#labels{position:absolute;inset:0}#labels{pointer-events:none;overflow:hidden}:host([data-state="lost"]) #stage~*{visibility:hidden}.sp-label{position:absolute;left:0;top:0;margin:0;padding:0;border:0;background:none;font:12px/16px system-ui,-apple-system,sans-serif;color:#fff;white-space:nowrap;text-shadow:0 0 3px #000,0 0 3px #000;will-change:transform;pointer-events:none}.sp-label:focus-visible{outline:2px solid #6cd0ff;outline-offset:2px;border-radius:4px}.sp-label::before{content:"";display:inline-block;width:5px;height:5px;margin:0 5px 1px -2px;border-radius:50%;background:#fff}.sp-label[hidden]{display:none}.sp-sat{position:absolute;left:0;top:0;font:12px/16px system-ui,-apple-system,sans-serif;color:#fff;white-space:nowrap;text-shadow:0 0 3px #000,0 0 3px #000;will-change:transform;pointer-events:none}.sp-sat[hidden]{display:none}.sp-sat[data-hover]{transition:opacity 180ms linear}@media (prefers-reduced-motion: reduce){.sp-sat[data-hover]{transition:none}}${PLACE_STYLE}${SKY_STYLE}${COUNTRY_NAMES_STYLE}${REGION_NAMES_STYLE}${SEA_NAMES_STYLE}${CITY_NAMES_STYLE}${METEOR_NOTE_STYLE}${NOTES_STYLE}${COMPASS_STYLE}#labels,button,select,summary,label,input[type=range],input[type=checkbox],input[type=radio],[role=button],[role=tab]{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}`;

/**
 * The `<chikyu-space>` custom element: the Earth, Moon, Sun and planets where they are at a date and time, drawn with three.js through the shared renderer.
 *
 * Attributes include `center`, `time` (`now` or an ISO date), `speed` (1 is real time, 0 is paused, 86400 is a day a second, negative runs backwards), `scale` (`compressed` or `true`), and `labels` and `orbits` (`off` hides them). The browser computes positions with astronomy-engine, an optional peer dependency. The element draws only when something changes, and nothing while it is out of view.
 *
 * It has kazoku-ui's controls built in: dragging turns the view, two fingers pinch, Ctrl with the wheel zooms (the wheel alone at Fit scrolls the page), and the arrow keys, + and - work when it is focused. The zoom runs from a millionth of Fit (the whole solar system) to 2.5 times, or from 0.5 to 40 times while riding from a body. `controls="none"` turns the controls off, and `zoom-min` and `zoom-max` change the range. A `<kazoku-view-controls for="...">` for the element takes over from the built-in controls, and the page applies its events with `setView`. `immersive` is full-screen mode: the box can be any shape, the wheel alone zooms and dragging anywhere turns.
 *
 * If the body painter (`setBodyPainter`) has a `credit`, the credit for its pictures is written under the picture while it draws the bodies. `bodies-credit="off"` removes the line.
 *
 * While time runs (`speed` is not 0), the element sends `chikyu-timechange` with `detail: { time, running: true }`, where `time` is the time shown in milliseconds since 1970. It is sent at most four times a second, however fast the picture is drawn, and only while the tab is visible. With the clock at real time it is sent only as often as the clock steps: once a minute, or up to four times a second with satellites or a ride shown. When the clock stops (`speed` set to 0), it is sent once with `running: false`. Use it to keep a date box up to date. It is not sent when the page sets `time` itself. `chikyu-time` is an older event sent on every clock step (up to thirty a second), kept for pages that use it. To show the date, use `chikyu-timechange`.
 *
 * `borders` draws borders on the Earth's land as thin lines that turn with it, as on `<chikyu-earth-realistic>`: `countries`, `regions` (chizu's by default, or your own in `borderData.regions`, once the Earth is large enough), or both with a bare attribute. `chikyu-borders-unavailable` is sent if the shapes cannot be loaded.
 *
 * `beam` draws a beam of light from the chosen satellite (the one marked or ridden) to the ground below it: a soft cone ending in a lit footprint, which bounds the area where the satellite is at least `beam-elevation` degrees (default 25) above the horizon. `beam-cells` adds spot cells inside it (an illustration, not any operator's beam plan). `beam-cell-size`, `beam-color` and `beam-strength` adjust it, and each has a matching property. See also `stats.beam`.
 *
 * `grid` draws meridians and parallels on the Earth and `country-names` names its countries, as on `<chikyu-earth-realistic>`. The names keep clear of the names of bodies, places and cities and stay on the Earth's disc. `chikyu-country-names-unavailable` is sent if the outlines cannot be loaded.
 *
 * @example
 * ```ts no-run
 * import type { ChikyuSpace } from "@johnmorrisdotca/chikyu-earth/space/element";
 *
 * const space = document.createElement("chikyu-space") as ChikyuSpace;
 * space.setAttribute("time", "2026-11-02T12:00Z");
 * space.setAttribute("speed", "86400");
 * space.placeGroups = false; // place-groups="off": every place keeps its own ring
 * space.paint = { id: "25544", length: "1w", swath: "coverage" };
 * space.clearPaint();
 * space.setAttribute("star-names", "12");
 * space.addEventListener("chikyu-sky-pick", (event) => {
 *   const pick = (event as CustomEvent<{ kind: string; name?: string; abbreviation?: string }>).detail;
 *   console.log(pick.kind, pick.name ?? pick.abbreviation);
 * });
 * space.addEventListener("chikyu-timechange", (event) => {
 *   const { time, running } = (event as CustomEvent<{ time: number; running: boolean }>).detail;
 *   console.log(new Date(time).toISOString(), running ? "running" : "held");
 * });
 * document.body.append(space);
 * ```
 */
export class ChikyuSpace extends HTMLElement {
  static observedAttributes = ["cloud-drift", "cloud-fade", "camera", "earth-size", "earth-x", "earth-y", "center", "time", "speed", "scale", "labels", "orbits", "bodies", "light", "meteors", "meteors-label", "meteors-strength", "aurora", ...BODY_LABEL_ATTRIBUTES, ...SKY_ATTRIBUTES, ...CITY_NAMES_ATTRIBUTES, ...BORDER_ATTRIBUTES, ...GRID_ATTRIBUTES, ...BEAM_ATTRIBUTES, ...COUNTRY_NAMES_ATTRIBUTES, ...REGION_NAMES_ATTRIBUTES, ...SEA_NAMES_ATTRIBUTES, "air-thickness", "air-label", "lang", "places", "places-look", "place-groups", "place-layers", "here-city", "route", "bodies-credit", "satellite-tint", "satellite-streak-max", "tiles", "tiles-finer", "tiles-finer-layer", "tiles-finer-date", "tiles-finer-timeout", "ride-viewpoint", "ride-outside-km", "ride-model-size", "ride-drag", "hover-path", "names-on-hover", "selected-path", "path-light", "path-hit", "path-priority", "estimate-far", "follow", "follow-ease", "dim-occluded", "ride-model-share", "ride-model-seat", "ride-zoom", "ride-up", "compass", "compass-place", "compass-offset", "smooth-fps"];

  #model: SpaceModel = newSpaceModel();
  #auroraHost = createAuroraHost(this, (forecast) => {
    this.#model.aurora = forecast;
    if (this.isConnected) this.#gate?.request();
  });
  /** The finer imagery (NASA's tile service), one source while the attributes stay the same. Off unless `tiles-finer="gibs"`. */
  #finerHold = createFinerHolder(() => new Date(this.#model.time), () => this.#gate?.request());
  #finerNote: HTMLElement | undefined;
  #paint = createPaintState();
  #mode: number | "now" = "now";
  #speed = 1;
  #view: View | undefined;
  /** The page has set a `speed` since the element came into the page: for a reader who prefers reduced motion, that is the Play that lets meteors start. */
  #played = false;
  #note: HTMLElement | undefined;
  /** The names of the stars and the constellation lines (`star-names`, `constellation-lines`), and the look of the names. */
  #sky: SkyHost | undefined;
  #skyStyle: Partial<SkyLabelStyle> = {};
  #keepClear: SkyKeepClear[] = [];
  /** The rectangles the Earth's own names are kept out of (`keepOut`), and the same as boxes for the layers. */
  #keepOut: KeepOut[] = [];
  #keepOutBoxes: NameBox[] = [];
  /** The names of cities on the Earth (`city-names`), and the look of the names. */
  #cities: CityHost | undefined;
  #citiesStyle: CityNamesStyle = {};
  /** The names of the countries on the Earth (`country-names`), and the look of the names. */
  #countries: CountryHost | undefined;
  /** The names of the regions on the Earth (`region-names`), shown while the regions are. */
  #regions: CountryHost | undefined;
  #seas: SeaHost | undefined;
  #countriesStyle: CountryNamesStyle = {};
  #satNames: Record<number, string> = {};
  /** A ringed satellite's name, by `group:index`, for `#satLabelLang`. The name does not depend on the moment, so a frame reads it and does not propagate the orbit again. */
  #satLabelCache = new Map<string, string>();
  /** `en` or `ja` once that language has been read for the cached names; empty until the first read. */
  #satLabelLang = "";
  /** The ringed satellites of the last draw (`labelSatellites`), laid out with the places. */
  #marks: SatelliteMark[] = [];
  #airNote: HTMLElement | undefined;
  /** The compass on a ride's picture. */
  #compass: Compass | undefined;
  /** The heading last told to the page (`chikyu-ride-track`): whole degrees, ascending and sunlit, so a heading that has not changed is not told again. */
  #toldTrack = "";
  #bodiesNote: HTMLElement | undefined;
  #gate: Gate | undefined;
  /** Whether the battery is low (at 20% or less and not charging): the smooth frame rate is halved. */
  #lowBattery = false;
  /** What `#schedule` last calculated, for `stats`. */
  #pace = { pixelsPerSecond: 0, perSecond: 0, cap: 0, waitMs: 0 };
  #taken: { renderer: SharedRenderer<Three>; release(): void } | undefined;
  #stage: HTMLElement | undefined;
  #labelBox: HTMLElement | undefined;
  #state: SpaceState = "loading";
  #timer: ReturnType<typeof setTimeout> | undefined;
  #last = 0;
  #announced = -Infinity;
  #pool = new Map<BodyName, HTMLElement>();
  #places: Record<BodyName, BodyPlace | null> | undefined;
  #chosenLabel: HTMLElement | undefined;
  /** The name and the faint orbit while the pointer rests on a satellite. */
  #hover: SatelliteHover | undefined;
  #pathControls: PathControls | undefined;
  #pick: string | null = null;
  /** Paths and looks set while there is nothing to hand them to yet. */
  #early: ((controls: PathControls) => void)[] = [];
  /** The ease of `follow` from one share to the next, if one is running. */
  #followTimer: ReturnType<typeof setTimeout> | undefined;
  #focusBeforeRide: BodyName = "Earth";
  #histories = new Map<number, SatelliteHistory>();
  #observed = false;
  /** The yaw, tilt and zoom from before a satellite group was framed, put back when the focus is cleared. */
  #focusView: { yaw: number; tilt: number; zoom: number } | null = null;
  #lostTold = false;
  #names: Partial<Record<BodyName, string>> = {};
  #hint = "choose to look at it";
  #tiers: Record<string, number> = {};
  #hands: ElementControls | undefined;
  #ridden: Partial<Record<keyof typeof RIDE_ZOOM, string>> = {};
  #toldFacing: RideFace | null = null;
  #placeLayer: PlaceLayer | undefined;
  #placeKeys: PlaceKeys | undefined;
  #ownRole = false;
  /** The nearest city's name on a `here` marker (`here-city`), loaded only when that is on. */
  #here: HereCityHost | undefined;
  /** Whether the page has been told that places in view were left undrawn. */
  #placesLost = { told: false };
  #placeList: Place[] = [];
  /** Counts the moves asked for (`flyTo`, `goToPlace`), so one still finding its floor gives way to a later one. */
  #flyAsks = 0;
  /** The move running (`flyTo`, `goToPlace`): its plan and how to end it. */
  #flight: { plan: FlyPlan; phase: FlyPhase; finish(reason: FlyEnd["reason"]): void } | null = null;
  #flyStats = { moves: 0, redirects: 0, held: null as FlyHeld };
  /** A frame of the move is asked for and not yet run. */
  #flyAsked = false;
  /** The zoom limit under the attributes: the controls' own, raised once a fly-to has come lower. */
  #flyZoomMax = LIMITS.zoomMax;
  #nameBoxes = new Map<string, { width: number; height: number }>();
  /** A font that arrives after the names were measured: the boxes are read again on the next layout. The satellites' marks are not touched, or the page would be told again about each one already in view. */
  #onFonts = (): void => {
    this.#nameBoxes.clear();
  };

  /** The controller behind the element's built-in controls (`set`, `fit`, `state`), while it is in a page. */
  get controller(): ViewController | undefined {
    return this.#hands?.controller;
  }

  connectedCallback(): void {
    upgradeProperties(this);
    document.fonts?.addEventListener?.("loadingdone", this.#onFonts);
    this.#model.stepMs = Math.max(1000, Math.abs(this.#speed) * 1000);
    this.#model.speed = this.#speed;
    if (!this.hasAttribute("role")) {
      this.setAttribute("role", "img");
      this.#ownRole = true;
    }
    if (!this.hasAttribute("aria-label")) this.setAttribute("aria-label", "The Earth, the Moon, the Sun and the planets in their places for the date shown");

    const root = this.shadowRoot ?? this.attachShadow({ mode: "open" });
    root.innerHTML = `<div id="stage"></div><div id="places"></div><p id="place-live" role="status"></p><div id="labels" aria-hidden="true"></div>${COMPASS_HTML}<div id="notes"><p id="air-note" hidden></p><p id="meteor-note" hidden></p><p id="bodies-note" hidden></p><p id="finer-credit" hidden></p><p id="aurora-note" role="status" hidden></p></div>`;
    adoptStyles(root, STYLE, this.nonce);
    this.#compass = createCompass(root);
    this.#placeCompass();
    this.#stage = root.getElementById("stage")!;
    this.#labelBox = root.getElementById("labels")!;
    this.#note = root.getElementById("meteor-note")!;
    this.#airNote = root.getElementById("air-note")!;
    this.#bodiesNote = root.getElementById("bodies-note")!;
    this.#finerNote = root.getElementById("finer-credit")!;
    this.#sky = createSkyHost({
      root,
      attribute: (name) => this.getAttribute(name),
      language: () => ((this.closest("[lang]")?.getAttribute("lang") ?? "").toLowerCase().startsWith("ja") ? "ja" : "en"),
      onError: (error) => this.dispatchEvent(new CustomEvent("chikyu-sky-unavailable", { detail: { reason: error instanceof Error ? error.message : String(error) } })),
      loadFont: loadMicromaJP,
      taken: () => this.#boxesBeforeSky(),
    });
    this.#sky.setStyle(this.#skyStyle);
    this.#sky.setKeepClear(this.#keepClear);
    if (this.#pick !== null) this.#sky.pick(this.#pick);
    this.#placeLayer = createPlaceLayer(root.getElementById("places")!);
    this.#here = this.#openHereCity();
    this.#placeList = readPlaces(this.getAttribute("places"));
    this.#placeLayer.set(this.#here.named(this.#placeList));
    this.#placeLayer.look = readPlaceLook(this.getAttribute("places-look"));
    this.#placeLayer.grouping = readPlaceGroups(this.getAttribute("place-groups"));
    this.#placeLayer.layers = readPlaceLayers(this.getAttribute("place-layers"));
    this.#placeKeys = bindPlaceKeys(this, () => this.#placeLayer, () => root.getElementById("place-live"), () => ((this.closest("[lang]")?.getAttribute("lang") ?? "").toLowerCase().startsWith("ja") ? "ja" : "en"), this.#ownRole);
    this.#placeKeys.sync(this.#placeList.length);
    this.#placeLayer.dimOccluded = this.#dimOccluded;
    this.#cities = createCityHost({
      root,
      attribute: (name) => this.getAttribute(name),
      language: () => ((this.closest("[lang]")?.getAttribute("lang") ?? "").toLowerCase().startsWith("ja") ? "ja" : "en"),
      onError: (error) => this.dispatchEvent(new CustomEvent("chikyu-city-names-unavailable", { detail: { reason: error instanceof Error ? error.message : String(error) } })),
      onLayout: () => this.#relayNames(false, true),
    });
    this.#cities.setStyle(this.#citiesStyle);
    if (this.#keepOut.length > 0) this.#cities.setKeepOut(this.#keepOut);
    Object.assign(this.#model.borders, readBorders(this.getAttribute("borders")));
    this.#model.borders.onError = (error) => this.dispatchEvent(new CustomEvent("chikyu-borders-unavailable", { detail: { reason: error instanceof Error ? error.message : String(error) } }));
    this.#model.grid.on = readGrid(this.getAttribute("grid"));
    this.#applyBeam();
    this.#model.beam.onError = (error) => this.dispatchEvent(new CustomEvent("chikyu-beam-unavailable", { detail: { reason: error instanceof Error ? error.message : String(error) } }));
    this.#model.grid.onError = (error) => this.dispatchEvent(new CustomEvent("chikyu-grid-unavailable", { detail: { reason: error instanceof Error ? error.message : String(error) } }));
    this.#countries = createCountryHost({
      root,
      attribute: (name) => this.getAttribute(name),
      language: () => ((this.closest("[lang]")?.getAttribute("lang") ?? "").toLowerCase().startsWith("ja") ? "ja" : "en"),
      onError: (error) => this.dispatchEvent(new CustomEvent("chikyu-country-names-unavailable", { detail: { reason: error instanceof Error ? error.message : String(error) } })),
    });
    this.#countries.setStyle(this.#countriesStyle);
    this.#regions = createCountryHost({
      root,
      attribute: (name) => this.getAttribute(name),
      language: () => ((this.closest("[lang]")?.getAttribute("lang") ?? "").toLowerCase().startsWith("ja") ? "ja" : "en"),
      onError: () => undefined,
      layer: REGION_LAYER,
    });
    this.#model.borders.onRegions = (_code, shapes) => this.#regions?.add(regionShapes(shapes));
    this.#seas = createSeaHost({
      root,
      attribute: (name) => this.getAttribute(name),
      language: () => ((this.closest("[lang]")?.getAttribute("lang") ?? "").toLowerCase().startsWith("ja") ? "ja" : "en"),
    });
    this.#model.airThickness = readAirThickness(this.getAttribute("air-thickness"));
    this.#applyBodyLabel();
    setAirNote(this.#airNote, this, this.#model.airThickness);
    this.#showBodiesCredit();
    this.#played = false;
    this.#model.meteors.on = this.#meteorsAsked();
    this.#model.meteors.strength = readMeteorStrength(this.getAttribute("meteors-strength"));
    this.#model.meteors.running = () => this.#speed !== 0 && document.visibilityState !== "hidden" && (this.#played || !prefersLessMotion());
    this.#model.meteors.onShower = (shower, zhr) => this.dispatchEvent(new CustomEvent("chikyu-meteors", { detail: { shower, zhr } }));
    setMeteorNote(this.#note, this, this.#model.meteors.on);
    this.#pool.clear();
    this.#chosenLabel = undefined;

    const nav = navigator as Navigator & { deviceMemory?: number };
    this.#gate = createGate(1000 / frameCap(30, { deviceMemory: nav.deviceMemory, hardwareConcurrency: nav.hardwareConcurrency }), () => this.#view?.invalidate());
    this.#lowBattery = false;
    watchLowBattery(nav, () => {
      this.#lowBattery = true;
      this.#schedule();
    });
    this.#stage.addEventListener("webglcontextlost", this.#lost, true);
    this.#stage.addEventListener("webglcontextrestored", this.#restored, true);

    const taken = takeRenderer((state) => {
      if (state === "unavailable") this.#fail("WebGL is not available");
      // A context the browser never gave back is made again by the shared renderer, which then says so here (the canvas it makes sends no event of its own).
      else if (state === "restored") this.#set("live");
    });
    this.#taken = taken;
    const item = createSpaceItem(this.#model, {
      assets: taken.renderer.assets,
      textureBase: () => this.#textureBase(),
      cap: () => this.#textureCap(),
      air: () => airFor(this.getAttribute("air")),
      invalidate: () => this.#gate?.request(),
      onBodies: () => this.#showBodiesCredit(),
      onError: (error) => this.#fail(error instanceof Error ? error.message : String(error)),
      onTier: (layer: Layer, width: number) => {
        this.#tiers[layer] = width;
      },
      onLabels: (places) => this.#placeLabels(places),
      onSky: (sky) => this.#sky?.frame(sky),
      onPlaces: (view) => this.#drawPlaces(view),
      placeSprites: () => this.#placeLayer?.sprites ?? null,
      onCities: (frame) => this.#nameFrame(frame),
      onLabelError: (error) => this.dispatchEvent(new CustomEvent("chikyu-body-label-unavailable", { detail: { reason: error instanceof Error ? error.message : String(error) } })),
      onSatelliteMarks: (marks) => this.#showMarks(marks),
      onSelected: (place) => this.#placeChosen(place),
      onHover: (place) => this.#hover?.follow(place),
      onMoving: () => this.#gate?.request(),
      onRideLost: () => this.#rideLost(),
      onPlaceRings: (drawn) => this.#ringsDrawn(drawn),
      onSatellitesError: (error) => this.dispatchEvent(new CustomEvent("chikyu-satellites-unavailable", { detail: { reason: error instanceof Error ? error.message : String(error) } })),
      paint: {
        data: () => this.#paint.data,
        width: this.#paint.width,
        height: this.#paint.height,
        step: (ms) => this.#paint.step(ms, (at) => paintedGround(this.#model.satellites.groups, this.#paint.id, at), paintedPeriod(this.#model.satellites.groups, this.#paint.id)),
        span: () => this.#paint.spanMinutes,
        on: () => this.#paint.on,
      },
      ...(painter ? { painter } : {}),
      satellitePainter: () => satellitePainter,
      onPainterError: (error) => this.dispatchEvent(new CustomEvent("chikyu-bodies-unavailable", { detail: { reason: error instanceof Error ? error.message : String(error) } })),
      sources: () => this.#tileSources(),
      onTiles: (layers) => this.dispatchEvent(new CustomEvent("chikyu-tiles", { detail: { layers } })),
      onTilesDrawn: () => this.#showFinerCredit(),
      ahead: () => this.#flyAhead(),
    });
    this.#view = taken.renderer.view(this.#stage, item, { still: null });
    this.#set("loading");
    const view = this.#view;
    void view.focus().then((live) => {
      // the answer of a view this element has since let go (it was moved) says nothing about the one it has now
      if (this.#view !== view) return;
      if (live) {
        this.#set("live");
        this.dispatchEvent(new CustomEvent("chikyu-ready"));
      } else if (this.#state === "loading") this.#set("unavailable");
    });
    if (this.#mode === "now") this.#model.time = Date.now();
    this.#last = performance.now();
    this.#schedule();
    this.addEventListener("pointerdown", this.#down);
    this.#hover = bindSatelliteHover({
      element: this,
      state: this.#model.satellites,
      pick: (x, y) => this.#model.pick?.(x, y, 12) ?? null,
      place: (ref) => this.placeSatellite(ref),
      name: (ref) => this.satelliteInfo(ref)?.name,
      selected: () => this.selectedSatellite,
      request: () => this.#gate?.request(),
      labelParent: () => this.#labelBox ?? null,
      pathOn: () => hoverPathOn(this.getAttribute("hover-path"), this.getAttribute("names-on-hover")),
      namesOn: () => namesHoverOn(this.getAttribute("names-on-hover")),
      style: () => hoverStyleOf(this),
    });
    this.#hover.sync();
    this.#pathControls = bindPaths({
      element: this,
      state: this.#model.satellites,
      request: () => this.#gate?.request(),
      pathAt: (x, y, radius) => this.#model.pathAt?.(x, y, radius) ?? null,
      pick: (x, y) => this.#model.pick?.(x, y, 12) ?? null,
      riding: () => this.#model.ride !== null,
    });
    for (const set of this.#early.splice(0)) set(this.#pathControls);
    this.#pathControls.sync();
    // before the shared hands (which hear it after this): a plain wheel in an immersive view zooms
    this.addEventListener("wheel", this.#wheel, { capture: true, passive: false });
    this.addEventListener("keydown", this.#faceKey);
    if (!this.hasAttribute("tabindex")) this.tabIndex = 0;
    this.#hands = carryControls(this, {
      initial: this.#model.view,
      limits: { ...LIMITS, zoomMax: this.#flyZoomMax },
      onChange: (state, info) => {
        // a hand on the view ends a fly-to where it is
        if (HANDS.has(info.reason)) this.#flight?.finish("stopped");
        this.setView(state, info.final);
      },
    });
    this.#labelBox.addEventListener("click", this.#labelClick);
    this.#labelBox.addEventListener("focusin", this.#labelFocus);
    this.#auroraHost.connect(root.getElementById("aurora-note")!);
  }

  disconnectedCallback(): void {
    this.#auroraHost.disconnect();
    document.fonts?.removeEventListener?.("loadingdone", this.#onFonts);
    this.#marks = [];
    this.#markSeen.clear();
    this.#nameBoxes.clear();
    this.#hands?.unbind();
    this.#hands = undefined;
    this.#zoomRange(false);
    this.#hover?.stop();
    this.#hover = undefined;
    this.#pathControls?.stop();
    this.#pathControls = undefined;
    this.removeEventListener("pointerdown", this.#down);
    this.removeEventListener("wheel", this.#wheel, { capture: true });
    this.removeEventListener("keydown", this.#faceKey);
    window.removeEventListener("pointerup", this.#up, true);
    clearTimeout(this.#timer);
    this.#timer = undefined;
    clearTimeout(this.#followTimer);
    this.#followTimer = undefined;
    this.#gate?.cancel();
    this.#view?.dispose();
    this.#view = undefined;
    this.#taken?.release();
    this.#taken = undefined;
    if (this.#sky?.stats.loaded) this.#pick = this.#sky.picked;
    this.#sky?.dispose();
    this.#sky = undefined;
    this.#here?.dispose();
    this.#here = undefined;
    this.#placeKeys?.stop();
    this.#placeKeys = undefined;
    this.#placeLayer?.dispose();
    this.#placeLayer = undefined;
    this.#cities?.dispose();
    this.#countries?.dispose();
    this.#countries = undefined;
    this.#regions?.dispose();
    this.#regions = undefined;
    this.#seas?.dispose();
    this.#seas = undefined;
    this.#cities = undefined;
  }

  attributeChangedCallback(name: string, _old: string | null, value: string | null): void {
    if (name === "ride-viewpoint") this.#applyViewpoint();
    else if (name === "ride-model-size") this.#applyModelSize();
    else if (name === "ride-outside-km") this.#applyOutsideKm();
    else if (name === "ride-drag") this.#applyDrag();
    else if (name === "ride-up") this.#applyUp();
    else if (name === "compass") this.#showCompass();
    else if (name === "compass-place" || name === "compass-offset") {
      this.#placeCompass();
      // the names keep clear of where the compass is now: a draw lays them out again
      this.#gate?.request();
    }
    else if (name === "ride-model-share" || name === "ride-model-seat") this.#applyFrame();
    else if (name === "ride-zoom") this.#applyRideZoom();
    else if (name === "center") this.centre = readCentre(value) ?? { lon: 0, lat: 0 };
    else if (name === "time") this.time = readTime(value);
    else if (name === "speed") this.speed = this.#readSpeed();
    else if (name === "scale") this.scale = value === "true" ? "true" : "compressed";
    else if (name === "labels") this.labels = value !== "off";
    else if (name === "orbits") this.orbits = value !== "off";
    else if (name === "bodies") this.bodies = value ?? "";
    else if (name === "light") this.light = readLight(value);
    else if (name === "dim-occluded") this.dimOccluded = value !== "off";
    else if (name === "camera") this.camera = readCamera(value);
    else if (name === "cloud-drift") {
      this.#model.cloudDrift = Number.isFinite(Number(value ?? "0")) ? Number(value ?? "0") : 0;
      this.#gate?.request();
    }
    else if (name === "cloud-fade") {
      this.#model.cloudFade = readCloudFade(value);
      this.#gate?.request();
    }
    else if (name === "earth-size") this.earthSize = readNumber(value, DEFAULT_EARTH_SIZE, 0.02, 50);
    else if (name === "earth-x") this.earthX = readNumber(value, 0.5, -2, 3);
    else if (name === "earth-y") this.earthY = readNumber(value, 0.5, -2, 3);
    else if (name === "aurora") this.#auroraHost.sync();
    else if (name === "meteors") this.meteors = this.#meteorsAsked();
    else if (name === "meteors-strength") {
      this.#model.meteors.strength = readMeteorStrength(value);
      this.#gate?.request();
    }
    else if (name === "air-thickness") {
      this.#model.airThickness = readAirThickness(value);
      this.#gate?.request();
    }
    else if (name === "meteors-label" || name === "lang") {
      setMeteorNote(this.#note, this, this.#model.meteors.on);
      if (name === "lang") {
        this.#auroraHost.sync();
        this.#applyBodyLabel();
        this.#sky?.refresh();
        this.#cities?.refresh();
        this.#seas?.refresh();
        this.#countries?.refresh();
        this.#regions?.refresh();
        this.#here?.refresh();
      }
    } else if ((BODY_LABEL_ATTRIBUTES as readonly string[]).includes(name)) this.#applyBodyLabel();
    else if ((SKY_ATTRIBUTES as readonly string[]).includes(name)) this.#sky?.refresh();
    else if (name === "places") {
      this.#placeList = readPlaces(value);
      this.#applyPlaces();
    } else if (name === "here-city") {
      this.#here?.setLimit(readHereCity(value));
      this.#applyPlaces();
    } else if (name === "places-look" && this.#placeLayer) {
      this.#placeLayer.look = readPlaceLook(value);
      this.#gate?.request();
    } else if (name === "place-groups" && this.#placeLayer) {
      this.#placeLayer.grouping = readPlaceGroups(value);
      this.#gate?.request();
    } else if (name === "place-layers" && this.#placeLayer) {
      this.#placeLayer.layers = readPlaceLayers(value);
      this.#gate?.request();
    } else if (name === "route") {
      if (applyRoute(this.#model.route, readRoute(value))) this.#gate?.request();
    }
    else if ((CITY_NAMES_ATTRIBUTES as readonly string[]).includes(name)) this.#cities?.refresh();
    else if ((SEA_NAMES_ATTRIBUTES as readonly string[]).includes(name)) {
      this.#seas?.refresh();
      this.#seaFrame();
      this.#countryFrame();
      this.#regionFrame();
    }
    else if (name === "borders") {
      Object.assign(this.#model.borders, readBorders(value));
      this.#gate?.request();
    } else if (name === "grid") {
      this.#model.grid.on = readGrid(value);
      this.#gate?.request();
    } else if ((BEAM_ATTRIBUTES as readonly string[]).includes(name)) {
      this.#applyBeam();
      this.#gate?.request();
    } else if ((COUNTRY_NAMES_ATTRIBUTES as readonly string[]).includes(name)) this.#countries?.refresh();
    else if ((REGION_NAMES_ATTRIBUTES as readonly string[]).includes(name)) {
      this.#regions?.refresh();
      this.#regionFrame();
    }
    else if (name === "satellite-tint") {
      this.#model.satellites.orbitTint = value === "orbit";
      this.#gate?.request();
    } else if (name === "hover-path" || name === "names-on-hover") this.#hover?.sync();
    else if (name === "selected-path" || name === "path-light") this.#pathControls?.sync();
    else if (name === "estimate-far") this.#applyEstimate();
    else if (name === "path-hit") {
      /* read at each press and move */
    }
    else if (name === "follow") this.#easeFollow(clampFollow(Number(value)));
    else if (name === "satellite-streak-max") {
      this.#model.satellites.streakMax = readStreakMax(value);
      this.#gate?.request();
    } else if (name === "smooth-fps") this.#schedule();
    else if (name === "tiles" || name === "tiles-finer" || name === "tiles-finer-layer" || name === "tiles-finer-date" || name === "tiles-finer-timeout") this.#gate?.request();
    if (name === "air-thickness" || name === "air-label" || name === "lang") setAirNote(this.#airNote, this, this.#model.airThickness);
    if (name === "bodies-credit" || name === "lang") this.#showBodiesCredit();
    if (name === "lang") this.#showFinerCredit();
  }

  #wheel = (event: WheelEvent): void => immersiveWheel(this, event);

  /** The map source of each layer now: the folder of the `tiles` attribute, or none. */
  #showFinerCredit(): void {
    const note = this.#finerNote;
    if (!note) return;
    const count = this.#model.tiles?.stats.used[GIBS_ID] ?? 0;
    const lang = (this.closest("[lang]")?.getAttribute("lang") ?? "").toLowerCase().startsWith("ja") ? "ja" : "en";
    const finer = this.#finerHold.source((attr) => this.getAttribute(attr), false);
    const text = count > 0 && finer ? finer.info.credit[lang] : "";
    if (note.textContent !== text) note.textContent = text;
    if (note.lang !== lang) note.lang = lang;
    if (note.hidden !== (text === "")) note.hidden = text === "";
  }

  #tileSources(): TileSources {
    const folder = this.tiles === null ? undefined : folderSource(this.tiles);
    const finer = this.#finerHold.source((attr) => this.getAttribute(attr), false);
    return { ...(folder ? { day: folder, night: folder } : {}), ...(finer ? { finer } : {}) };
  }

  /** Where the finer map tiles are served from (a folder with `manifest.json`), or `null` for none; the attribute `tiles`. The Earth lays only the tiles in view over its own picture, at the level the camera's height needs, so a ride a few hundred kilometres above the ground sees sharp ground. */
  get tiles(): string | null {
    const given = this.getAttribute("tiles");
    if (!given) return null;
    return given.endsWith("/") ? given : `${given}/`;
  }
  set tiles(value: string | null) {
    if (value === null || value === "") this.removeAttribute("tiles");
    else this.setAttribute("tiles", value);
  }

  /**
   * Finer imagery than the package's own tiles, read by the browser from NASA's imagery service. `gibs` turns it on. See `<chikyu-earth-realistic>` for the layer and the day.
   */
  get tilesFiner(): string | null {
    return this.getAttribute("tiles-finer") === "gibs" ? "gibs" : null;
  }
  set tilesFiner(value: string | null) {
    if (value === "gibs") this.setAttribute("tiles-finer", "gibs");
    else this.removeAttribute("tiles-finer");
  }

  /** The body painter's credit under the picture, in the element's or the page's language: shown while the painter draws the bodies (not `plain`), unless `bodies-credit` is `off`. */
  /** The painter's credit as last told to the page (`chikyu-bodies-credit`): both languages, or empty for none. */
  #creditKey = "";
  #showBodiesCredit(): void {
    const note = this.#bodiesNote;
    if (!note) return;
    const lang = (this.closest("[lang]")?.getAttribute("lang") ?? "").toLowerCase().startsWith("ja") ? "ja" : "en";
    // read again at each redraw a body asks for (a picture arrived, a window of tiles changed): a painter's credit names the pictures on the screen now. Written only when the text changed, never at every frame.
    const given = painter?.credit;
    // a page that writes the credit itself (`bodies-credit="off"`) hears when the painter's credit changed
    const key = given ? `${given.en}\n${given.ja}` : "";
    if (key !== this.#creditKey) {
      this.#creditKey = key;
      this.dispatchEvent(new CustomEvent("chikyu-bodies-credit", { detail: given ? { en: given.en, ja: given.ja } : null }));
    }
    const credit = given?.[lang] ?? "";
    if (note.textContent !== credit) note.textContent = credit;
    if (note.lang !== lang) note.lang = lang;
    // the painter holds no picture while no body is big enough in the view for its map: a painter that has made nothing names all its pictures, so no line then
    const hidden = credit === "" || this.#model.painted.mapped === 0 || this.bodies === "plain" || this.getAttribute("bodies-credit") === "off";
    if (note.hidden !== hidden) note.hidden = hidden;
  }

  /**
   * True for the full-screen mode (the `immersive` attribute): the element fills its box in any shape (the Earth fits the shorter side with its glow inside it, `earth-size`), a plain wheel zooms instead of scrolling
   * the page, a drag anywhere on it turns the view, and a touch drag turns it instead of scrolling. A notch of the wheel is about 1.2 times; out far enough the Moon, the Sun and the planets come into view.
   */
  get immersive(): boolean {
    return this.hasAttribute("immersive");
  }
  set immersive(value: boolean) {
    this.toggleAttribute("immersive", value);
  }

  /** Draw the NOAA SWPC aurora forecast (`aurora` attribute). Off until enabled. */
  get aurora(): boolean {
    return auroraEnabled(this);
  }
  set aurora(value: boolean) {
    if (value) this.setAttribute("aurora", "");
    else this.removeAttribute("aurora");
  }

  #meteorsAsked(): boolean {
    return this.hasAttribute("meteors") && this.getAttribute("meteors") !== "off";
  }

  /**
   * Meteors seen from space, on or off (the attribute `meteors`): short streaks where meteors burn, on the dark side of the Earth and in its twilight, more of them under an active shower, only while the
   * clock runs, and for a reader who prefers reduced motion only once the page has set a `speed` (a Play). Each streak's place and moment are drawn at random, and a line under the picture says so
   * (`meteors-label="off"` removes it); how often they appear, where, how high and when follow real data (`@johnmorrisdotca/chikyu-earth/meteors`). None are drawn while the Earth is under 40 pixels in radius.
   * `chikyu-meteors` is sent when the strongest active shower changes, with `detail: { shower, zhr }`. Off by default, and nothing of theirs is made until they are first switched on.
   */
  get meteors(): boolean {
    return this.#model.meteors.on;
  }
  set meteors(value: boolean) {
    if (value !== this.#meteorsAsked()) {
      if (value) this.setAttribute("meteors", "");
      else this.removeAttribute("meteors");
      return;
    }
    this.#model.meteors.on = value;
    setMeteorNote(this.#note, this, value);
    this.#gate?.request();
  }

  /**
   * How strongly the meteors are drawn, from 0 to 1 (the attribute `meteors-strength`; 1, the full look, by default): it scales how bright each streak is and how many are drawn, so 0.3 is
   * fewer and fainter and 0 draws none. It changes nothing that is real: the rates, the showers and `chikyu-meteors` are the same at every strength, and the line under the picture still says the streaks are an illustration.
   * A number outside the range is brought to its nearest end; setting the property writes the attribute.
   */
  get meteorsStrength(): number {
    return this.#model.meteors.strength;
  }
  set meteorsStrength(value: number) {
    this.setAttribute("meteors-strength", String(value));
  }

  /**
   * The name written on the Earth, as the family's body label: `EARTH` (`地球` on a Japanese page) laid on the globe so it turns with it, the surface showing through the letters. Off (`null`) unless the page sets it. The plain attributes are the family's:
   * `body-label` (`painted`, `etched`, `outline` or `burned`; absent, no label), `body-label-strength` (0 to 1, 0.5), `body-label-repeat` (`once`, `both` or `around`), `body-label-latitude` (degrees), `body-label-facing` (present: always facing the reader),
   * `body-label-font` (a CSS font family the page has loaded; Microma JP, fetched once, by default) and `body-label-fallback-font` (for letters the font has none of, such as kanji). The property is the same options as an object, or `null`; setting it writes the attributes.
   * Nothing of it is fetched or made until it is first set, it is not drawn while the Earth is under 24 pixels in radius, and nothing is drawn at rest. A three.js passed in with `setThreeLoader` must include `CanvasTexture`, `SphereGeometry`, `MeshLambertMaterial`, `SRGBColorSpace`, `NormalBlending`
   * and `AdditiveBlending`; without them `chikyu-body-label-unavailable` is sent and the name is not drawn.
   */
  get bodyLabel(): BodyLabelSettings | null {
    return readBodyLabel((name) => this.getAttribute(name));
  }
  set bodyLabel(value: Partial<BodyLabelSettings> | null) {
    for (const name of BODY_LABEL_ATTRIBUTES) this.removeAttribute(name);
    if (value === null) return;
    this.setAttribute("body-label", value.look ?? "painted");
    if (value.strength !== undefined) this.setAttribute("body-label-strength", String(value.strength));
    if (value.repeat !== undefined) this.setAttribute("body-label-repeat", value.repeat);
    if (value.latitude !== undefined) this.setAttribute("body-label-latitude", String(value.latitude));
    if (value.facing) this.setAttribute("body-label-facing", "");
    if (value.font) this.setAttribute("body-label-font", value.font);
    if (value.fallbackFont) this.setAttribute("body-label-fallback-font", value.fallbackFont);
  }

  /**
   * The names of the brightest stars and the constellations as faint lines, laid over the sky the page draws (hoshi-stars' `sky-labels`, an optional peer loaded only when one of these is set). The plain attributes are hoshi's: `star-names` (a count of the brightest stars in view and not covered by the
   * Earth, the Moon or the Sun; bare is 10), `star-names-magnitude` (only stars at least that bright) and `constellation-lines` (the 88 figures as lines at this strength, 0 to 1; bare is 0.16). With none of them set, nothing is loaded. The figure under the pointer or touched is at full strength and shows its name. Names are in the
   * page's language and never overlap. Nothing is redrawn at rest. `chikyu-sky-unavailable` is sent when hoshi-stars is not there. The property is the look of the names, a partial `SkyLabelStyle` (font, size, case, ring, leader and the rest).
   */
  get skyStyle(): Partial<SkyLabelStyle> {
    return { ...this.#skyStyle };
  }
  set skyStyle(value: Partial<SkyLabelStyle>) {
    this.#skyStyle = { ...value };
    this.#sky?.setStyle(this.#skyStyle);
  }

  /**
   * The constellation that is picked, by its IAU abbreviation (`Ori`), or `null`. A reader picks one by a click or a tap on its lines or inside its figure (and with the key `C`, or `Shift`+`C` for the previous, while the element has the focus); a click on empty sky, or `Escape`, lets it go. The picked figure's lines are lit and its name is
   * shown at the middle of the part of it in view, until another is picked or it is let go. A page sets the property to pick one itself, which sends no event. `chikyu-constellation-pick` is sent at each pick of the reader's, with `detail` `{ abbreviation, id, name, english, japanese, kind, culture }` (`culture` is `iau` unless `constellation-culture` names another), and `null` when it is let go; `chikyu-constellation-hover` is sent the same way as a mouse rests on a figure and leaves it.
   * A press or a tap on a named star, or on a figure, also sends `chikyu-sky-pick`: a star is `{ kind: "star", hr, name, designation, x, y, pointerType }` (`name` as drawn, `x` and `y` CSS pixels inside the element) and a figure is `{ kind: "constellation", abbreviation, pointerType }`. Each named star and each figure in view is a button, so a keyboard reaches it and Enter picks it, and the pick is read out; the keys `C` and `Shift`+`C` (the next and the previous figure) send it too. Nothing is drawn at rest.
   * Picking needs `constellation-lines`. `constellation-culture` (`iau` by default, `western`, `japanese` or `chinese`; each is fetched only when asked for, and the value is exactly what the page sets) makes the figures, the pick and the names those of that sky culture. The attribute `constellation-names` (off by default) writes the name of every figure in view at the middle of the part of it that is on the picture, quieter than the star names and clear of them, of the Earth, the Moon, the Sun, the places and satellites named, and of the places kept clear (`keepClear`).
   */
  get constellation(): string | null {
    return this.#sky ? this.#sky.picked : this.#pick;
  }
  set constellation(value: string | null) {
    this.#pick = value;
    this.#sky?.pick(value);
  }

  /**
   * Rectangles of the view the Earth's own names (the cities', the countries' and the seas' and oceans') are kept out of: the page's bar, its cards, its notices laid over the element. Each is `{ x, y, w, h }` in the element's own box, in CSS pixels from its top left
   * (the shape `<wakusei-space>`'s `keepOut` takes). A name whose box would touch one moves round its dot or its place if there is room, and is left out if there is not; a city whose dot is under one is not named at all. An empty list (the default) keeps nothing out. It is a property only
   * (a list of rectangles is not an attribute); the rectangles are used at every layout, as they were set, so a page whose boxes move or resize sets the property again, and nothing is redrawn at rest. Not the sky's names, which have `keepClear`.
   *
   * @example
   * ```ts
   * import "@johnmorrisdotca/chikyu-earth/space/element";
   *
   * const earth = document.querySelector("chikyu-space")!;
   * earth.keepOut = [{ x: 0, y: 270, w: 400, h: 30 }];
   * ```
   */
  get keepOut(): KeepOut[] {
    return this.#keepOut.map((one) => ({ ...one }));
  }
  set keepOut(value: readonly KeepOut[] | null) {
    this.#keepOut = readKeepOut(value);
    this.#keepOutBoxes = keepOutBoxes(this.#keepOut);
    this.#cities?.setKeepOut(this.#keepOut);
    if (this.#placeList.length > 0) this.#gate?.request();
  }

  /**
   * Places on the picture where the sky's names must not go: a page's own text laid over the element, say. Each is a rectangle in the element's own CSS pixels from its top left (`{ x, y, width, height }`), or an element of the page whose box is read. A star name whose box touches
   * one is left out, and so is a star whose point is in one (the next star is named instead); the picked constellation's name is moved clear of it. The lines are still drawn. The boxes are read when the list changes, when the page or an element is resized or scrolled, and not at each frame: a
   * page that moves its text without resizing it sets the property again. The attribute `keep-clear` takes a CSS selector for the same (`keep-clear=".hero h1, .hero .lead"`). Nothing is redrawn at rest.
   */
  get keepClear(): SkyKeepClear[] {
    return [...this.#keepClear];
  }
  set keepClear(value: readonly SkyKeepClear[] | null) {
    this.#keepClear = value ? [...value] : [];
    this.#sky?.setKeepClear(this.#keepClear);
  }

  /**
   * Places marked on the Earth (the attribute `places`, a JSON array): each `{ id, lon, lat, label, kind, color }`, `kind` being `here` (where the reader is: drawn bright and taller, with a quiet pulse) or `favourite`
   * (the default: quieter), and `color` an optional CSS colour of its own. The first `PLACE_MARKS` in view (`here` first, then the places that have a `label`, then the rest in the order given) stand up out of the ground with their names; every other place
   * is a ring on the ground, all of them one draw call, and places that crowd are gathered into one ring with their count. They turn with the Earth, are hidden on its far side, are dimmer on its night side
   * and keep their size in pixels at any zoom. Names never overlap one another or the bodies' names; one with no room is left out. The element stores nothing and sends nothing: the page hands the places
   * over and keeps them where it likes. Setting the property writes the attribute; at most `MAX_PLACES` are drawn. Nothing is drawn again at rest: the pulse is the page's own animation, stopped out of view
   * and for a reader who prefers reduced motion. A place may also have a `layer` (shown or hidden with `place-layers`), a `size` (`small`, or a number: the ring's radius in CSS pixels, 1.5 to 14), a `look` of its own (over `places-look`) and a `namePriority` (`low` lays
   * its name after the cities' names). A press on a place sends `chikyu-place-click` with `detail: { id, kind, layer, label, lon, lat, x, y }`. With the element focused, `P` and `Shift`+`P` move between the places in the picture from the left (a ring shows which, and its name is said in a live region, in English or Japanese), `Enter` sends the same event and `Escape` lets go.
   */
  get places(): Place[] {
    return this.#placeList.map((place) => ({ ...place }));
  }
  set places(value: readonly Place[]) {
    const clean = cleanPlaces(value);
    if (clean.length === 0) this.removeAttribute("places");
    else this.setAttribute("places", JSON.stringify(clean));
  }

  /**
   * Name each `here` place with the nearest city (the attribute `here-city`). `false` (the default) leaves the page's label and loads nothing.
   * `true` looks within 100 km (`HERE_CITY_KM`). A number is that limit in kilometres, at most 20,000 (`HERE_CITY_MAX_KM`); a city further away is not used, and the page's label stays.
   * The cities are kuni's capitals, the other cities of a million and the others of 100,000, an optional peer loaded only when this is on and a `here` place is set. The name follows the page's language
   * (the short Japanese name, then the Japanese name, else English). `places` is not changed: only the drawn name is. Nothing is drawn again at rest.
   *
   * @example
   * ```ts no-run
   * import type { ChikyuSpace } from "@johnmorrisdotca/chikyu-earth/space/element";
   *
   * const space = document.querySelector("chikyu-space") as ChikyuSpace;
   * space.hereCity = true;
   * console.log(space.hereCity); // 100
   * space.hereCity = false;
   * ```
   */
  get hereCity(): false | number {
    return readHereCity(this.getAttribute("here-city"));
  }
  set hereCity(value: false | true | number) {
    if (value === true) this.setAttribute("here-city", "");
    else if (value === false) this.removeAttribute("here-city");
    else {
      const km = readHereCity(String(value));
      if (km === false) this.removeAttribute("here-city");
      else this.setAttribute("here-city", String(km));
    }
  }

  /** The cities for `here-city`, asked for only when the attribute is on. */
  #openHereCity(): HereCityHost {
    const host = createHereCity({
      language: () => ((this.closest("[lang]")?.getAttribute("lang") ?? "").toLowerCase().startsWith("ja") ? "ja" : "en"),
      onChange: () => {
        if (this.isConnected) this.#applyPlaces();
      },
      onError: (error) => this.dispatchEvent(new CustomEvent("chikyu-here-city-unavailable", { detail: { reason: error instanceof Error ? error.message : String(error) } })),
    });
    host.setLimit(readHereCity(this.getAttribute("here-city")));
    return host;
  }

  /** Hand the places to the layer, with a here marker's city name when one is known, and draw once. */
  #applyPlaces(): void {
    const layer = this.#placeLayer;
    if (!layer) return;
    layer.set(this.#here?.named(this.#placeList) ?? this.#placeList);
    this.#placeKeys?.sync(this.#placeList.length);
    this.#gate?.request();
  }

  /**
   * A route between two places (the attribute `route`, `lon,lat,lon,lat`). Null, the default, draws none. The line is the WGS84 geodesic, split at the date line, and it turns with the Earth.
   * Setting the property writes the attribute. Nothing is drawn again at rest: the line is drawn with the picture, and only when the route or the view changes.
   */
  get route(): { from: GeoPoint; to: GeoPoint } | null {
    return readRoute(this.getAttribute("route"));
  }
  set route(value: { from: GeoPoint; to: GeoPoint } | null) {
    if (!value) this.removeAttribute("route");
    else this.setAttribute("route", routeText(value));
  }

  /** The distance, bearings and flight-time estimate for `route`, or null when none is set. The flight time assumes 900 km/h. */
  get routeInfo(): RouteLeg | null {
    const route = this.route;
    return route ? routeLeg(route.from, route.to) : null;
  }

  /**
   * Turn the view so a place of `places` is in the middle, at a pace a reader can follow (at once with `smooth: false`, for a reader who prefers reduced motion, or before the picture is live); the zoom stays.
   * The place is named by its `id`, or by its label in any case. The camera must be looking at the Earth: while it rides along or looks at another body nothing moves. The tilt is held to 90 degrees either
   * way, so a place more than 90 degrees of latitude from `center` comes as near the middle as that allows. A new `goToPlace` or `flyTo` while it turns does not stop it: the turn keeps its speed and
   * the way it is going and curves to the new place. A hand on the view, or `signal`, ends it where it is.
   *
   * @param text - The place's id or label.
   * @param options - `smooth` (true by default) and `signal`.
   * @returns The place, once the turn has started; `undefined` when there is no such place or the camera is not looking at the Earth.
   */
  async goToPlace(text: string, options: { smooth?: boolean; signal?: AbortSignal } = {}): Promise<Place | undefined> {
    const place = findPlace(this.#placeList, text);
    if (!place || !this.#model.lookBase || this.#model.ride) return undefined;
    this.#flyAsks += 1;
    if (!options.signal?.aborted) this.#startFlight(place, { phase: "across", heightKm: null, acrossMs: PLACE_GLIDE_MS, smooth: options.smooth !== false, held: null, ...(options.signal ? { signal: options.signal } : {}) });
    return { ...place };
  }

  /**
   * Fly the camera to a place: across, the Earth turns under the camera at the height it has until the place is below (along a great circle, eased), then down, a descent to `height` kilometres over
   * it (30 by default). `phase` asks for one part alone, so a page can take a reader there one press at a time. A new `flyTo` or `goToPlace` while one is moving does not stop it: the camera keeps its
   * speed and the way it is going and curves smoothly into the new move, and a descent cut short slows to rest without turning back before the new move goes across. A hand on the view (a drag, a pinch,
   * the wheel, a key) or `signal` ends it where it is; a reader who prefers reduced motion, `smooth: false` or a picture that is not live yet goes there at once. The controls' own turn (Auto-turn) is
   * paused, so the place stays below.
   *
   * The descent comes all the way down only where finer pictures lie under the place (`tiles-finer`, over land from 60 degrees south to 80 degrees north); elsewhere it stops at `FLY_FLOOR_KM` (400 km), and
   * at a `zoom-max` the page set, and says so in `held` and `stats.fly`. Once a fly-to has come below about 320 km the zoom reaches as low as it came. The camera must be looking at the Earth: while it
   * rides along or looks at another body nothing moves. `chikyu-fly-start` is sent when it starts, with `{ lon, lat, phase, heightKm, held }`, and `chikyu-fly-end` when it ends, with what it resolves to.
   *
   * @param lat - Degrees north.
   * @param lon - Degrees east.
   * @param options - `height`, `phase`, `smooth` and `signal` (`FlyOptions`).
   * @returns How it ended, once it has; `undefined` when it cannot fly (a latitude or longitude that is not a number, or the camera not looking at the Earth).
   */
  async flyTo(lat: number, lon: number, options: FlyOptions = {}): Promise<FlyEnd | undefined> {
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90) return undefined;
    const ask = (this.#flyAsks += 1);
    const phase = options.phase ?? "both";
    let heightKm = phase === "across" ? null : Math.max(FLY_MIN_KM, Number.isFinite(options.height) ? options.height! : FLY_HEIGHT_KM);
    let held: FlyHeld = null;
    if (heightKm !== null) {
      const finer = this.tilesFiner !== null;
      // only with finer pictures asked for is it worth knowing whether the place is on land: the outlines are loaded then, and once
      const land = finer ? await import("../place/land.ts").then(({ landAt }) => landAt(lon, lat)).then((answer) => answer.country !== null || answer.near !== null) : false;
      const floor = descentFloorKm({ finer, land, lat });
      if (floor !== null && floor > heightKm) {
        heightKm = floor;
        held = "no-finer";
      }
    }
    const where = { lon, lat, phase, heightKm: this.#model.lookBase ? this.#heightKm() : 0, held };
    // a later move was asked for while this one found its floor
    if (ask !== this.#flyAsks) return { ...where, reason: "redirected" };
    if (!this.#model.lookBase || this.#model.ride) return undefined;
    if (options.signal?.aborted) return { ...where, reason: "stopped" };
    return new Promise((resolve) => {
      this.#startFlight({ lon, lat }, {
        phase,
        heightKm,
        smooth: options.smooth !== false,
        held,
        ...(options.signal ? { signal: options.signal } : {}),
        pause: true,
        start: (detail) => this.dispatchEvent(new CustomEvent("chikyu-fly-start", { detail, bubbles: true, composed: true })),
        done: (end) => {
          this.dispatchEvent(new CustomEvent("chikyu-fly-end", { detail: end, bubbles: true, composed: true }));
          resolve(end);
        },
      });
    });
  }

  /** The camera's height above the ground in kilometres while it looks at the Earth, from the zoom and the box's fit. */
  #heightKm(zoom = this.#model.view.zoom): number {
    return (Math.max(this.#model.nearest, this.#model.fit / Math.max(1e-9, zoom)) - 1) * EARTH_RADIUS_KM;
  }

  /**
   * Start a move to `to`: the one running hands its speed and turn on to it and ends `redirected`. A descent first lets the controls' zoom reach its height (under a `zoom-max` the page set, which holds it).
   */
  #startFlight(
    to: GeoPoint,
    options: { phase: FlyPhase; heightKm: number | null; acrossMs?: number; smooth: boolean; held: FlyHeld; signal?: AbortSignal; pause?: boolean; start?: (detail: { lon: number; lat: number; phase: FlyPhase; heightKm: number; held: FlyHeld }) => void; done?: (end: FlyEnd) => void },
  ): void {
    const base = this.#model.lookBase!;
    const at = performance.now();
    const view = this.#model.view;
    const now = this.#flight ? flyStateAt(this.#flight.plan, at) : flyStill(flyAim(base.lon - view.yaw, Math.max(-90, Math.min(90, base.lat - view.tilt))), this.#heightKm());
    if (this.#flight) {
      this.#flyStats.redirects += 1;
      this.#flight.finish("redirected");
    }
    let heightKm = options.heightKm;
    let held = options.held;
    if (heightKm !== null) {
      const zoom = this.#model.fit / flyDistance(heightKm);
      this.#model.nearest = Math.min(this.#model.nearest, flyDistance(heightKm));
      if (zoom > this.#flyZoomMax) {
        this.#flyZoomMax = zoom;
        this.#hands?.setLimits({ zoomMax: zoom });
      }
      const limit = (this.#controls() as { limits?: { zoomMax: number } } | undefined)?.limits?.zoomMax ?? zoom;
      if (zoom > limit * (1 + 1e-9)) {
        heightKm = (this.#model.fit / limit - 1) * EARTH_RADIUS_KM;
        held = "zoom-max";
      }
    }
    this.#flyStats.moves += 1;
    this.#flyStats.held = held;
    // the view's own turn would carry the place away from below the camera
    if (options.pause) (this.#controls() as { pause?(): void } | undefined)?.pause?.();
    const plan = planFly(now, flyAim(to.lon, to.lat), { at, phase: options.phase, ...(heightKm !== null ? { heightKm } : {}), ...(options.acrossMs !== undefined ? { acrossMs: options.acrossMs } : {}) });
    const lifts = plan.lifts.length > 0;
    const abort = (): void => flight.finish("stopped");
    const flight: { plan: FlyPlan; phase: FlyPhase; finish(reason: FlyEnd["reason"]): void } = {
      plan,
      phase: options.phase,
      finish: (reason: FlyEnd["reason"]): void => {
        if (this.#flight !== flight) return;
        this.#flight = null;
        options.signal?.removeEventListener("abort", abort);
        bar?.removeEventListener("kazoku-viewchange", hand);
        options.done?.({ reason, lon: to.lon, lat: to.lat, phase: options.phase, heightKm: this.#heightKm(), held });
      },
    };
    // a bar bound to the view has the hands: a change it makes for one ends the move too
    const bar = this.#bar();
    const hand = (event: Event): void => {
      if (HANDS.has((event as CustomEvent<{ reason?: string }>).detail?.reason ?? "")) flight.finish("stopped");
    };
    this.#flight = flight;
    options.signal?.addEventListener("abort", abort, { once: true });
    bar?.addEventListener("kazoku-viewchange", hand);
    options.start?.({ lon: to.lon, lat: to.lat, phase: options.phase, heightKm: heightKm ?? this.#heightKm(), held });
    if (!options.smooth || prefersLessMotion() || this.#view?.live !== true) {
      this.#flyView(flyAt(plan, plan.end), true, base, lifts);
      flight.finish("arrived");
      return;
    }
    this.#askFlyFrame();
  }

  /**
   * Where the move running has the camera `TILE_AHEAD_MS` from now, for the tiles to fetch ahead, or `null` at rest. Never below half the height it has now: a tile level is twice as fine as the one
   * before, so the camera ahead is at most one level ahead and sees the whole of that level where the camera will first need it.
   */
  #flyAhead(): FlyPoint | null {
    if (!this.#flight) return null;
    const now = performance.now();
    const next = flyAt(this.#flight.plan, now + TILE_AHEAD_MS);
    return { aim: next.aim, heightKm: Math.max(next.heightKm, flyAt(this.#flight.plan, now).heightKm / 2) };
  }

  /** Ask for the next frame of the move running, once: a move that takes over another goes on in the frame already asked for. */
  #askFlyFrame(): void {
    if (this.#flyAsked) return;
    this.#flyAsked = true;
    requestAnimationFrame(this.#flyFrame);
  }

  /** One frame of the move running: the point it has now handed to the view, until it ends or the camera stops looking at the Earth. */
  #flyFrame = (): void => {
    this.#flyAsked = false;
    const flight = this.#flight;
    if (!flight) return;
    const looking = this.#model.lookBase;
    if (!looking || this.#model.ride || !this.isConnected) {
      flight.finish("stopped");
      return;
    }
    const now = performance.now();
    const last = now >= flight.plan.end;
    this.#flyView(flyAt(flight.plan, now), last, looking, flight.plan.lifts.length > 0);
    if (last) flight.finish("arrived");
    else this.#askFlyFrame();
  };

  /** Hand one point of a move to the controls (or the view, with none): the yaw and tilt that put it in the middle, and the zoom of its height when the move changes the height. */
  #flyView(point: FlyPoint, final: boolean, base: GeoPoint, lifts: boolean): void {
    const view = this.#model.view;
    const turn = aimAt(base, flyLonLat(point.aim), view);
    const next = { yaw: turn.yaw, tilt: turn.tilt, zoom: lifts ? this.#model.fit / flyDistance(point.heightKm) : view.zoom };
    const controls = this.#controls();
    if (controls) controls.set(next, final, "fly");
    else this.setView(next, final);
  }

  /**
   * Whether places that crowd are gathered into one ring with their count (the attribute `place-groups`): on by default, `off` leaves every place its own ring. Setting the property writes the attribute.
   *
   * @example
   * ```ts no-run
   * import type { ChikyuSpace } from "@johnmorrisdotca/chikyu-earth/space/element";
   *
   * const space = document.querySelector("chikyu-space") as ChikyuSpace;
   * space.placeGroups = false;
   * space.getAttribute("place-groups"); // "off"
   * space.placeGroups = true;
   * space.hasAttribute("place-groups"); // false
   * ```
   */
  get placeGroups(): boolean {
    return this.#placeLayer?.grouping ?? readPlaceGroups(this.getAttribute("place-groups"));
  }
  set placeGroups(value: boolean) {
    if (value) this.removeAttribute("place-groups");
    else this.setAttribute("place-groups", "off");
  }

  /**
   * Which layers of places are shown (the attribute `place-layers`, a JSON object of a layer's name to true or false): a place whose `layer` is named `false` is left out, and so is its name; any other place, and any layer not
   * named, is shown. The page passes in every place once and switches the layers, instead of building a list for each switch. Setting the property writes the attribute; an empty object removes it.
   * `stats.places.hidden` counts the places left out.
   *
   * @example
   * ```ts no-run
   * import type { ChikyuSpace } from "@johnmorrisdotca/chikyu-earth/space/element";
   *
   * const space = document.querySelector("chikyu-space") as ChikyuSpace;
   * space.placeLayers = { harbours: false };
   * space.getAttribute("place-layers"); // '{"harbours":false}'
   * space.setPlaceLayer("harbours", true);
   * space.placeLayers; // { harbours: true }
   * ```
   */
  get placeLayers(): Record<string, boolean> {
    return { ...(this.#placeLayer?.layers ?? readPlaceLayers(this.getAttribute("place-layers"))) };
  }
  set placeLayers(value: Readonly<Record<string, boolean>>) {
    const names = Object.keys(value);
    if (names.length === 0) this.removeAttribute("place-layers");
    else this.setAttribute("place-layers", JSON.stringify(value));
  }

  /**
   * Show or hide one layer of places, leaving the others as they are: the same as setting `placeLayers` with that layer changed.
   *
   * @param name - The layer's name, as in a place's `layer`.
   * @param shown - Whether its places are shown.
   *
   * @example
   * ```ts no-run
   * import type { ChikyuSpace } from "@johnmorrisdotca/chikyu-earth/space/element";
   *
   * const space = document.querySelector("chikyu-space") as ChikyuSpace;
   * space.setPlaceLayer("airports", false);
   * ```
   */
  setPlaceLayer(name: string, shown: boolean): void {
    this.placeLayers = { ...this.placeLayers, [name]: shown };
  }

  /** The picture said whether it can draw the rings of the places that are not markers of their own. Without `Points` the places' layer draws them itself. */
  #ringsDrawn(drawn: boolean): void {
    if (!this.#placeLayer || this.#placeLayer.ringsInPicture === drawn) return;
    this.#placeLayer.ringsInPicture = drawn;
    this.#gate?.request();
  }

  /** Tell the page once when places in view had no room among the fallback circles. Missing `Points` alone leaves them drawn, so it says nothing. */
  #notePlacesLost(): void {
    const notice = placesLostNotice(this.#placesLost, this.#placeLayer?.stats.omitted ?? 0);
    if (!notice) return;
    this.dispatchEvent(new CustomEvent("chikyu-places-unavailable", { detail: notice }));
  }

  /** How the places are drawn (the attribute `places-look`): `beam` (a light rising out of the ground with a ring at its foot, the default), `pin` (a thin stick with a round head) or `ring` (only the ring on the ground). */
  get placesLook(): PlaceLook {
    return this.#placeLayer?.look ?? readPlaceLook(this.getAttribute("places-look"));
  }
  set placesLook(value: PlaceLook) {
    this.setAttribute("places-look", value);
  }

  /** Lays the places on the picture just drawn, clear of the bodies' names shown beside it. */
  #drawPlaces(view: PlaceView): void {
    const layer = this.#placeLayer;
    if (!layer || (this.#placeList.length === 0 && this.#marks.length === 0 && layer.stats.shown === 0 && layer.stats.rings === 0 && layer.stats.satelliteNames === 0)) return;
    layer.frame(view, [...this.#bodyNameBoxes(), ...this.#keepOutBoxes], this.#marks, this.#model.light === "lit" ? null : subsolarPoint(this.#model.time));
    this.#notePlacesLost();
  }

  /** Tells the names of cities, then of countries, where the Earth is in the picture just drawn; the countries' names keep clear of the bodies', the places' and the cities'. */
  #nameFrame(frame: CountryFrame | null): void {
    this.#lastNameFrame = frame;
    this.#tellModel();
    this.#showCompass();
    this.#relayNames(true, false);
  }

  /**
   * Lays the names that come after the places out on the last frame, in the order of the layers: the cities' names clear of the bodies' names and the places' names, rings and marks; the countries' names clear of those and the cities'; the stars' and constellations' names
   * clear of all of them. `cities` says whether the cities are laid out again (a new frame), or only what follows them (the cities told that they changed); `sky` says whether the stars' names are laid out again, which a draw does itself after the names.
   */
  #relayNames(cities: boolean, sky: boolean): void {
    if (cities) this.#cities?.frame(this.#lastNameFrame, this.#boxesBeforeCities());
    this.#placeLayer?.late(() => [...this.#bodyNameBoxes(), ...(this.#cities?.boxes ?? [])]);
    this.#seaFrame();
    this.#countryFrame();
    this.#regionFrame();
    if (sky) this.#sky?.relayout();
  }

  /** What the cities' names keep off: the bodies' names and what the places layer takes (names, rings, marks). The list is refilled, not made again. */
  #beforeCities: { left: number; top: number; width: number; height: number }[] = [];
  #boxesBeforeCities(): readonly { left: number; top: number; width: number; height: number }[] {
    const out = this.#beforeCities;
    out.length = 0;
    out.push(...this.#bodyNameBoxes(), ...(this.#placeLayer?.earlyBoxes ?? []));
    return out;
  }

  /** What the stars' and constellations' names keep off: everything before them, the cities' names last. The list is refilled, not made again. */
  #beforeSky: { left: number; top: number; width: number; height: number }[] = [];
  #boxesBeforeSky(): readonly { left: number; top: number; width: number; height: number }[] {
    const out = this.#beforeSky;
    out.length = 0;
    if (!this.#lastNameFrame) return out;
    out.push(...this.#bodyNameBoxes(), ...(this.#placeLayer?.boxes ?? []), ...(this.#cities?.boxes ?? []), ...(this.#seas?.boxes ?? []));
    return out;
  }

  /** The frame the names were last laid out on. */
  #lastNameFrame: CountryFrame | null = null;

  /** Lays the ocean, sea and continent names out on the last frame, clear of the bodies', the places' and the cities'. A city placed first keeps the space. */
  #seaFrame(): void {
    const seas = this.#seas;
    if (!seas) return;
    const frame = this.#lastNameFrame;
    seas.frame(frame, seas.stats.on && frame ? [...this.#bodyNameBoxes(), ...(this.#placeLayer?.boxes ?? []), ...(this.#cities?.boxes ?? []), ...this.#keepOutBoxes] : []);
  }

  /** Lays the countries' names out on the last frame, clear of the bodies', the places', the cities' and the sea names as they are now. */
  #countryFrame(): void {
    const countries = this.#countries;
    if (!countries) return;
    const frame = this.#lastNameFrame;
    countries.frame(frame, countries.stats.on && frame ? [...this.#bodyNameBoxes(), ...(this.#placeLayer?.boxes ?? []), ...(this.#cities?.boxes ?? []), ...(this.#seas?.boxes ?? []), ...this.#keepOutBoxes] : []);
  }

  /** Lays the regions' names out on the last frame, while the regions' borders are drawn, clear of the bodies', the places', the cities', the seas' and the countries' names as they are now. */
  #regionFrame(): void {
    const regions = this.#regions;
    if (!regions) return;
    // the regions are showing when they are switched on and the Earth is large enough: read here, not from what the last draw reported, which the layer sets after the names are laid out
    const last = this.#lastNameFrame;
    const frame = last && this.#model.borders.regions && last.radius >= BORDER_REGIONS_RADIUS ? last : null;
    regions.frame(frame, regions.stats.on && frame ? [...this.#bodyNameBoxes(), ...(this.#placeLayer?.boxes ?? []), ...(this.#cities?.boxes ?? []), ...(this.#seas?.boxes ?? []), ...(this.#countries?.boxes ?? []), ...this.#keepOutBoxes] : []);
  }

  /** The box of the ridden satellite's model as last told to the page (`chikyu-ride-model`), or null when none was told or it has gone. */
  #toldModel: { left: number; top: number; right: number; bottom: number } | null = null;

  /**
   * Tells the page where the ridden satellite's model is, when that has changed by more than a pixel (or it has come or gone): `chikyu-ride-model` with `detail: { box, radiusPx, x, y }` (CSS pixels from the element's top left; `box` is `null` when no model is drawn),
   * so a page can keep its own labels clear of it as the package keeps its own names clear. Nothing is sent while the box stands still, so a view at rest sends nothing.
   */
  #tellModel(): void {
    const now = this.#model.followModel;
    const was = this.#toldModel;
    const box = now ? now.box : null;
    const moved = box === null || was === null ? box !== was : Math.abs(box.left - was.left) > 1 || Math.abs(box.top - was.top) > 1 || Math.abs(box.right - was.right) > 1 || Math.abs(box.bottom - was.bottom) > 1;
    if (!moved) return;
    this.#toldModel = box ? { ...box } : null;
    this.dispatchEvent(new CustomEvent("chikyu-ride-model", { detail: { box, radiusPx: now?.radiusPx ?? 0, x: now?.x ?? 0, y: now?.y ?? 0 } }));
  }

  /** The boxes the bodies' names take beside them in the picture just drawn, the ride's compass (the dial and its heading label, which sit in the shadow root where the page's `keepOut` cannot reach them), and the box of the ridden satellite's model, which is nearer than anything on the ground and so keeps the names clear of it. */
  #bodyNameBoxes(): { left: number; top: number; width: number; height: number }[] {
    const taken: { left: number; top: number; width: number; height: number }[] = [];
    const modelBox = this.#model.followModel?.box;
    if (modelBox) taken.push({ left: modelBox.left, top: modelBox.top, width: modelBox.right - modelBox.left, height: modelBox.bottom - modelBox.top });
    if (this.#compassBox) taken.push({ ...this.#compassBox });
    if (this.#model.labels && this.#places) {
      for (const name of BODY_NAMES) {
        const at = this.#places[name];
        const label = this.#pool.get(name);
        if (!at || !label || label.hidden) continue;
        const text = label.textContent ?? "";
        let box = this.#nameBoxes.get(text);
        if (!box) {
          const rect = label.getBoundingClientRect();
          box = { width: Math.ceil(rect.width), height: Math.ceil(rect.height) };
          if (box.width > 0) this.#nameBoxes.set(text, box);
        }
        taken.push({ left: at.x + Math.max(4, Math.min(at.r, 40)), top: at.y - 8, ...box });
      }
    }
    return taken;
  }

  /**
   * The look of the names of cities (`city-names`): font, size, weight, colour, the outline round the text, and the dot's colour and size. Any of them may be left out; the Earth's size, the language and the data are not set here.
   */
  get cityNamesStyle(): CityNamesStyle {
    return { ...this.#citiesStyle };
  }
  set cityNamesStyle(value: CityNamesStyle) {
    this.#citiesStyle = { ...value };
    this.#cities?.setStyle(this.#citiesStyle);
  }

  /** Read the beam's attributes into the model. */
  #applyBeam(): void {
    const { on, elevation, cells, cellSize, colour, strength } = readBeam((name) => this.getAttribute(name));
    Object.assign(this.#model.beam, { on, elevation, cells, cellSize, colour, strength });
  }

  /**
   * Whether a beam of light is drawn from the chosen satellite down to the ground below it (the attribute `beam`, off unless set). The chosen satellite is the one marked with `selectSatellite` or a press,
   * or the one ridden (Ride along and Ride above, where the camera looks down the beam). The beam is a soft cone, brighter at the satellite and fading towards the ground, ending in a lit ring on the
   * surface: the footprint, the circle from which the satellite stands above `beamElevation` degrees (25), true to its height. Behind the Earth it is cut off by the limb. It is drawn with the draw that
   * moves the satellite, and nothing is drawn at rest. Setting it writes the attribute, or removes it; `stats.beam` says the footprint's radius in kilometres.
   *
   * @example
   * ```ts no-run
   * import type { ChikyuSpace } from "@johnmorrisdotca/chikyu-earth/space/element";
   *
   * const space = document.querySelector<ChikyuSpace>("chikyu-space")!;
   * space.beam = true;
   * space.beamElevation = 30;
   * console.log(space.stats.beam.radiusKm);
   * ```
   */
  get beam(): boolean {
    return readBeam((name) => this.getAttribute(name)).on;
  }
  set beam(value: boolean) {
    if (value) this.setAttribute("beam", "selected");
    else this.removeAttribute("beam");
  }

  /** The least elevation, in degrees, from which the footprint counts the satellite as seen (the attribute `beam-elevation`, 25). Setting it writes the attribute. */
  get beamElevation(): number {
    return readBeam((name) => this.getAttribute(name)).elevation;
  }
  set beamElevation(value: number) {
    this.setAttribute("beam-elevation", String(value));
  }

  /** How many spot cells are drawn inside the footprint, 0 for none (the attribute `beam-cells`, up to 91). They are an illustration of a satellite that serves the ground in cells, not any operator's plan. */
  get beamCells(): number {
    return readBeam((name) => this.getAttribute(name)).cells;
  }
  set beamCells(value: number) {
    this.setAttribute("beam-cells", String(value));
  }

  /** A spot cell's radius on the ground in kilometres, at most what fits (the attribute `beam-cell-size`, 0 for the fit). */
  get beamCellSize(): number {
    return readBeam((name) => this.getAttribute(name)).cellSize;
  }
  set beamCellSize(value: number) {
    this.setAttribute("beam-cell-size", String(value));
  }

  /** The beam's colour, any CSS colour (the attribute `beam-color`, a pale blue). */
  get beamColor(): string {
    return readBeam((name) => this.getAttribute(name)).colour;
  }
  set beamColor(value: string) {
    this.setAttribute("beam-color", value);
  }

  /** How strong the beam is, from 0 to 1 (the attribute `beam-strength`, 0.6). */
  get beamStrength(): number {
    return readBeam((name) => this.getAttribute(name)).strength;
  }
  set beamStrength(value: number) {
    this.setAttribute("beam-strength", String(value));
  }

  /** Whether the meridians and parallels are drawn on the Earth (the attribute `grid`). Setting it writes the attribute, or removes it. */
  get grid(): boolean {
    return readGrid(this.getAttribute("grid"));
  }
  set grid(value: boolean) {
    if (value) this.setAttribute("grid", "");
    else this.removeAttribute("grid");
  }

  /**
   * The look of the names of countries (`country-names`): font, weight, colour, the outline round the text, and the smallest and largest text size. Any of them may be left out; the Earth's size, the
   * language and the data are not set here.
   */
  get countryNamesStyle(): CountryNamesStyle {
    return { ...this.#countriesStyle };
  }
  set countryNamesStyle(value: CountryNamesStyle) {
    this.#countriesStyle = { ...value };
    this.#countries?.setStyle(this.#countriesStyle);
  }

  /**
   * Names of oceans, seas and continents (the attribute `sea-names`). Off unless set: a bare attribute is on. Oceans and continents from far out, seas once the Earth is large on the screen. A city name keeps the space where both fit only one. Nothing is drawn again at rest.
   *
   * @example
   * ```ts no-run
   * import type { ChikyuSpace } from "@johnmorrisdotca/chikyu-earth/space/element";
   *
   * const space = document.querySelector("chikyu-space") as ChikyuSpace;
   * space.seaNames = true;
   * console.log(space.seaNames);
   * space.seaNames = false;
   * ```
   */
  get seaNames(): boolean {
    return readSeaNames(this.getAttribute("sea-names"));
  }
  set seaNames(value: boolean) {
    if (value) this.setAttribute("sea-names", "");
    else this.removeAttribute("sea-names");
  }

  /**
   * Which borders are drawn on the Earth (the attribute `borders`): the countries' at any size, and the regions' (provinces, states, prefectures) once the Earth is large enough on the screen to tell them apart.
   * Setting it writes the attribute: both sets as `borders="countries regions"`, one as its own word, none takes the attribute away.
   */
  get borders(): BorderSets {
    return readBorders(this.getAttribute("borders"));
  }
  set borders(value: BorderSets) {
    const words = [value.countries ? "countries" : "", value.regions ? "regions" : ""].filter(Boolean);
    if (words.length === 0) this.removeAttribute("borders");
    else this.setAttribute("borders", words.join(" "));
  }

  /**
   * Where the borders' shapes come from (see `BorderData`): `countries` in place of chizu's `world-geo`, `detail` in place of its finer `world-geo-detail`, and `regions`, a country's regions by its code, in place of chizu's `divisions-geo`.
   * Set it before `borders` is switched on: shapes already loaded are kept.
   */
  get borderData(): BorderData {
    return { ...this.#model.borders.data };
  }
  set borderData(value: BorderData) {
    this.#model.borders.data = { ...value };
    this.#gate?.request();
  }

  /** Puts the name's settings and text right from the attributes (`body-label` and its family, `lang`). */
  #applyBodyLabel(): void {
    this.#model.bodyLabel.settings = readBodyLabel((name) => this.getAttribute(name));
    this.#model.bodyLabel.text = bodyLabelText((this.closest("[lang]")?.getAttribute("lang") ?? "").toLowerCase().startsWith("ja") ? "ja" : "en");
    this.#gate?.request();
  }

  /**
   * How many times its real thickness the air is drawn, from 1 (the true thickness) to 5 (the attribute `air-thickness`; 3 by default): see `<chikyu-earth-realistic>`. While it is above 1 the element says so in a line
   * under the picture (`air-label="off"` removes the line, for a page that says it itself).
   */
  get airThickness(): number {
    return this.#model.airThickness;
  }
  set airThickness(value: number) {
    this.setAttribute("air-thickness", String(value));
  }

  get centre(): GeoPoint {
    return { ...this.#model.centre };
  }
  set centre(value: GeoPoint) {
    if (!Number.isFinite(Number(value?.lat)) || !Number.isFinite(Number(value?.lon))) return;
    this.#model.centre = { ...value };
    this.#model.cameraSpin = null;
    this.#gate?.request();
  }

  /**
   * How the camera is held (the `camera` attribute). `space` (the default): held in the stars, looking at the place `center` names as it is at the moment the camera is set (when the element opens, and again when `time` or `center` is set), so the Earth
   * turns beneath it as the clock runs, with the day and night line where the Sun really is. `ground`: held over `center` on the ground, so the Earth keeps still and the clock moves the light across it. `sun`: held on the Sun's side, `center` being the
   * longitude and latitude from the sub-solar point (`0,0` looks straight at the noon place), so the day and night line keeps its place on the screen while the Earth turns beneath.
   */
  get camera(): CameraMode {
    return this.#model.camera;
  }
  set camera(value: CameraMode) {
    this.#model.camera = value;
    this.#model.cameraSpin = null;
    this.#gate?.request();
  }

  /**
   * How much of the Earth's turn the space camera takes, from 0 to 1. 0, the default, holds the stars: the Earth turns beneath the camera, which is what `camera="space"` already does, so a page that sets nothing keeps that.
   * 1 turns with the Earth, so the ground under the middle stays. A value between takes that share of the turn. Changing it does not move the longitude under the middle. `follow-ease` is how many seconds the change takes (0.4 by default, 0 for none; at once when the reader asks for reduced motion). It asks for no frame of its own once the change has settled, and none while the clock is stopped.
   */
  get follow(): number {
    return clampFollow(Number(this.getAttribute("follow")));
  }
  set follow(value: number) {
    const next = clampFollow(value);
    const text = String(next);
    if (this.getAttribute("follow") === text) this.#easeFollow(next);
    else this.setAttribute("follow", text);
  }

  /** Seconds `follow` takes to change. If omitted, 0.4. `0` changes at once. */
  get followEase(): number {
    const raw = this.getAttribute("follow-ease");
    if (raw === null || raw === "") return 0.4;
    const value = Number(raw);
    return Number.isFinite(value) && value > 0 ? value : 0;
  }
  set followEase(value: number) {
    this.setAttribute("follow-ease", String(value));
  }

  /** The longitude, in degrees, under the middle of the view, or null before the first draw. */
  get centreLongitude(): number | null {
    const base = this.#model.lookBase;
    if (!base) return null;
    return ((((base.lon - this.#model.view.yaw) % 360) + 540) % 360) - 180;
  }

  /** The moment of the last draw, in milliseconds, or null before the first. The longitude under the middle belongs to this moment. */
  get shownTime(): number | null {
    return this.#model.drawn?.frame.ms ?? null;
  }

  /** Move `follow` to `next`, keeping the longitude under the middle, and ask for the frames of the ease. */
  #easeFollow(next: number): void {
    if (this.#followTimer !== undefined) {
      clearTimeout(this.#followTimer);
      this.#followTimer = undefined;
    }
    const to = clampFollow(next);
    const from = this.#model.follow;
    const seconds = prefersLessMotion() ? 0 : this.followEase;
    if (!(seconds > 0) || to === from) {
      this.#applyFollow(to);
      return;
    }
    const started = performance.now();
    const step = (): void => {
      const t = Math.min(1, (performance.now() - started) / (seconds * 1000));
      const eased = t * t * (3 - 2 * t);
      this.#applyFollow(from + (to - from) * eased);
      if (t < 1 && this.isConnected) this.#followTimer = setTimeout(step, 32);
      else this.#followTimer = undefined;
    };
    step();
  }

  #applyFollow(value: number): void {
    const spin = this.#model.drawn?.frame.spin;
    if (this.#model.camera === "space" && this.#model.cameraSpin !== null && spin !== undefined) {
      const turned = retargetFollow(this.#model.cameraSpin, spin, this.#model.follow, value, this.#model.view.yaw);
      this.#model.cameraSpin = turned.anchor;
      if (turned.yaw !== this.#model.view.yaw) {
        this.#model.view = { ...this.#model.view, yaw: turned.yaw };
        this.#controls()?.set({ yaw: turned.yaw, tilt: this.#model.view.tilt, zoom: this.#model.view.zoom }, value === this.follow, "follow");
      }
    }
    this.#model.follow = clampFollow(value);
    this.#gate?.request();
  }

  /** The share of the view's shorter side the Earth's disc fills at zoom 1 (the `earth-size` attribute): 0.9 by default, so the atmosphere's glow is never cut at any shape of box. Above 1 the Earth is larger than the view. */
  get earthSize(): number {
    return this.#model.earth.size;
  }
  set earthSize(value: number) {
    this.#model.earth.size = Number.isFinite(value) ? Math.min(50, Math.max(0.02, value)) : DEFAULT_EARTH_SIZE;
    this.#gate?.request();
  }

  /** Where the Earth's centre is across the view (the `earth-x` attribute): 0 at the left edge, 0.5 in the middle (the default), 1 at the right edge. */
  get earthX(): number {
    return this.#model.earth.x;
  }
  set earthX(value: number) {
    this.#model.earth.x = Number.isFinite(value) ? value : 0.5;
    this.#gate?.request();
  }

  /** Where the Earth's centre is down the view (the `earth-y` attribute): 0 at the top, 0.5 in the middle (the default), 1 at the bottom. */
  get earthY(): number {
    return this.#model.earth.y;
  }
  set earthY(value: number) {
    this.#model.earth.y = Number.isFinite(value) ? value : 0.5;
    this.#gate?.request();
  }

  /** The moment shown: milliseconds since the epoch, or "now" to follow the clock. Setting it points the camera at the same place on the ground again. */
  get time(): number {
    return this.#model.time;
  }
  set time(value: number | Date | "now") {
    const at = value instanceof Date ? value.getTime() : typeof value === "number" ? value : readTime(value ?? null);
    this.#mode = at === "now" || Number.isNaN(new Date(at).getTime()) ? "now" : at;
    this.#model.time = this.#mode === "now" ? Date.now() : this.#mode;
    this.#model.cameraSpin = null;
    this.#last = performance.now();
    this.#schedule();
    this.#gate?.request();
  }

  /** Seconds of game time per second: 1 is real time, 0 holds still, negative runs backwards. */
  get speed(): number {
    return this.#speed;
  }
  set speed(value: number) {
    // time up to this moment is calculated at the old speed, so a hold keeps the moment the reader saw last
    if (this.#speed !== 0 && this.isConnected && this.#stage) this.#advance(performance.now());
    const was = this.#speed;
    if (this.isConnected && this.#view) this.#played = true;
    this.#speed = Number.isFinite(value) ? value : 1;
    this.#model.speed = this.#speed;
    this.#model.stepMs = Math.max(1000, Math.abs(this.#speed) * 1000);
    this.#last = performance.now();
    this.#schedule();
    this.#gate?.request();
    if (this.#speed === 0 && was !== 0) this.#announce(false);
  }

  get scale(): ScaleMode {
    return this.#model.mode;
  }
  set scale(value: ScaleMode) {
    this.#model.mode = value;
    this.#gate?.request();
  }

  get labels(): boolean {
    return this.#model.labels;
  }
  set labels(value: boolean) {
    this.#model.labels = value;
    if (!value) for (const label of this.#pool.values()) label.hidden = true;
    this.#gate?.request();
  }

  /**
   * How the Sun, the planets, Pluto and their moons are drawn: one of the `looks` of the body painter set with `setBodyPainter` (wakusei-planets has `realistic` and `painted`), or `plain` (the sphere in the right colour, no moons); empty for the painter's first.
   * With no painter they are plain spheres and this does nothing. Changing it draws the bodies again with the new look.
   */
  get bodies(): string {
    return this.#model.bodies;
  }
  set bodies(value: string) {
    this.#model.bodies = value;
    this.#showBodiesCredit();
    this.#gate?.request();
  }

  #dimOccluded = true;

  /**
   * Dim the name of a satellite the Earth hides, and leave its ring off (the attribute `dim-occluded`). On by default. `off` leaves that name out.
   *
   * @example
   * ```ts
   * import type { ChikyuSpace } from "@johnmorrisdotca/chikyu-earth/space/element";
   *
   * const space = document.createElement("chikyu-space") as ChikyuSpace;
   * space.dimOccluded = false;
   * console.log(space.dimOccluded);
   * ```
   */
  get dimOccluded(): boolean {
    return this.#dimOccluded;
  }
  set dimOccluded(value: boolean) {
    if (value === this.#dimOccluded) return;
    this.#dimOccluded = value;
    if (this.#placeLayer) this.#placeLayer.dimOccluded = value;
    this.#gate?.request();
  }

  /** How the Earth is lit: `sun` (true, the default), `lit` (always lit, as if by daylight from the camera's side, so a ride on the night side is never a black frame) or `boost` (the true terminator, with the night side raised). The Sun, the Moon and the planets keep their true places. */
  get light(): LightMode {
    return this.#model.light;
  }
  set light(value: LightMode) {
    this.#model.light = value;
    this.#gate?.request();
  }

  /** The looks the body painter offers (empty with no painter), for a page to build its choice from. */
  get bodyLooks(): readonly string[] {
    return painter?.looks ?? [];
  }

  get orbits(): boolean {
    return this.#model.orbits;
  }
  set orbits(value: boolean) {
    this.#model.orbits = value;
    this.#gate?.request();
  }

  /**
   * The shared controls' camera: yaw and tilt turn the view (the Earth's surface moves right for a drag right and up for a drag up), zoom brings the camera in (1 shows the Earth, less shows the sky round it). Pan is not used. A turn that moves nothing on the screen by half a pixel is kept
   * for the next draw but does not cause one unless `final` is true (the default), so an Auto-turn at the Earth's own rate costs a draw every half minute, not thirty a second.
   *
   * @param view - The controls' yaw and tilt in degrees and zoom.
   * @param final - False for the frames of a turn that is still going on (Auto-turn, a drag); true when it has settled.
   */
  setView(view: { yaw: number; tilt: number; zoom: number }, final = true): void {
    const now = this.#model.view;
    if (view.yaw === now.yaw && view.tilt === now.tilt && view.zoom === now.zoom) return;
    const model = this.#model;
    // a riding camera that looks round adds up its turn change by change: the controls wrap their yaw into -180..180, so the yaw alone cannot say how far round the camera has gone, and a change of zoom must not swing it
    if (view.yaw !== now.yaw) model.rideTurn += rideTurnDegrees(wrapYaw(view.yaw - now.yaw), view.zoom);
    // and the tilt is held to what does something in the look: past it a drag would have to come back before anything moved (the controls driving the view are handed the held tilt, the bar's own when one is bound)
    let tilt = view.tilt;
    const limits = model.ride && model.ride.view === "from" && model.rideDistance !== null ? rideTiltLimits(model.rideDistance, model.ride.look, view.zoom, model.ride.face) : null;
    if (limits) tilt = Math.max(limits.min, Math.min(limits.max, tilt));
    this.#model.view = { yaw: view.yaw, tilt, zoom: view.zoom };
    // the whole view is handed back, the yaw as it is, so the controls keep what they held and the element hears nothing it did not already have
    if (tilt !== view.tilt) this.#controls()?.set({ yaw: view.yaw, tilt, zoom: view.zoom }, final, "ride");
    const drawn = this.#model.drawnView;
    if (drawn && !final && view.zoom === drawn.zoom) {
      const turned = Math.max(Math.abs(view.yaw - drawn.yaw), Math.abs(view.tilt - drawn.tilt)) * RAD;
      if (turned * (this.#model.heightPx / 2) < 0.5) return;
    }
    this.#gate?.request();
    this.#tellFacing();
  }

  /**
   * The controls that are driving this view: a `<kazoku-view-controls for="...">` bound to it (it is then the only input, and its controller holds the yaw and tilt), else the element's built-in controls.
   */
  #controls(): { set(view: { yaw: number; tilt: number; zoom: number }, final: boolean, why: string): void } | undefined {
    const bar = this.#bar();
    const held = bar ? (Reflect.get(bar, "controller") as { set(view: unknown, final: boolean, why: string): void } | undefined) : undefined;
    return held ?? this.#hands?.controller;
  }

  /** The `<kazoku-view-controls for="...">` bound to this view, when there is one. */
  #bar(): Element | null {
    if (!this.hasAttribute("data-kazoku-bar") || !this.id) return null;
    return (this.getRootNode() as Document | ShadowRoot).querySelector?.(`kazoku-view-controls[for="${CSS.escape(this.id)}"]`) ?? null;
  }

  /** The body the camera looks at: at zoom 1 it fills the view; the yaw and tilt turn the camera round it. */
  get body(): BodyName {
    return this.#model.focus;
  }
  set body(name: BodyName) {
    if (!BODY_NAMES.includes(name)) return;
    this.#model.focus = name;
    this.#gate?.request();
  }

  // --- riding along -------------------------------------------------------------------------------------------------------------------------------
  /**
   * Ride along with a body or a satellite. By default the camera sits at it and looks at the Earth, with the way it is going at the top of the picture, at its real place for the moment shown, so the
   * Earth turns and slides beneath as it moves along its orbit (an ISS view goes round about every 90 minutes). A drag looks about from there (a drag right turns the camera to its left and a drag up tips it towards the bottom of its picture, so the ground follows the pointer), the shared controls' zoom narrows the view.
   * A satellite is `{ group, index }` of a group set with `setSatellites`; it is placed exactly, one SGP4 call a frame, at any speed. Another call switches smoothly; `null` stops. From one satellite to another the glide goes round the Earth along the great circle, never through it and at least 100 km above the ground, with the look carried along so a facing stays level (`satelliteGlide`); the glide back is the same flight the other way. The draw rate follows how
   * fast the picture moves, never more than 30 a second (one a second for a reader who prefers reduced motion), and nothing is drawn out of view.
   * Whatever the view, facing, drag or glide, the camera is never under the ground: one that would be lower than 1 km above it is held there. A camera that looks at a satellite comes in towards it along its line of sight, so the satellite stays where it is in the picture; any other moves out along its line from the Earth's centre.
   *
   * @param target - A body name (`"Moon"`, `"Mars"`, ...) or a satellite `{ group, index }`, or `null` to stop.
   * @param options - `view`, `look`, `distanceKm`, `smooth` (see `RideOptions`).
   */
  ride(target: RideTarget | null, options: RideOptions = {}): void {
    const model = this.#model;
    const reduced = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    const wasRiding = model.ride !== null;
    const was = model.ride?.target;
    // from one satellite to another the glide goes round the Earth along the great circle (`satelliteGlide`), never through it; any other change of ride glides in a straight line
    const round = !!was && typeof was !== "string" && !!target && typeof target !== "string" && (was.group !== target.group || was.index !== target.index);
    model.rideFrame.share = clampFrame(options.modelShare, 0.02, 1.2) ?? this.rideModelShare;
    model.rideFrame.seat = clampFrame(options.modelSeat, 0.5, 1.4) ?? this.rideModelSeat;
    model.rideFrame.ms = reduced ? 0 : 400;
    model.rideFrame.fresh = true;
    if (target === null) {
      model.ride = null;
      model.rideTurn = 0;
      model.focus = this.#focusBeforeRide;
    } else {
      if (typeof target === "string" && !BODY_NAMES.includes(target)) return;
      if (typeof target !== "string" && !model.satellites.groups.get(target.group)) return;
      if (!wasRiding) this.#focusBeforeRide = model.focus;
      // the heading starts from the yaw the controls already hold (an address that carries `yaw` is read before the ride begins), so a ride opened from the address looks where the one that was dragged there looked
      model.rideTurn = rideTurnDegrees(model.view.yaw, model.view.zoom);
      const asked = options.view ?? "from";
      // above a body is meant for a satellite: a body is followed
      const view = typeof target === "string" && (target === "Earth" || asked === "above") ? "follow" : asked;
      // a body followed (a planet, the Moon, the Earth) is looked at from round it as the view turns, and the view above a satellite looks down on it: neither has ways to face
      const faceable = !(view === "follow" && typeof target === "string") && view !== "above";
      const face = faceable && options.face && RIDE_FACES.includes(options.face) ? options.face : null;
      model.ride = { target: typeof target === "string" ? target : { group: target.group, index: target.index }, view, look: face && view === "from" ? "horizon" : (options.look ?? "down"), face, distanceKm: Math.max(100, options.distanceKm ?? 3000), viewpoint: options.viewpoint === "inside" || options.viewpoint === "outside" ? options.viewpoint : this.rideViewpoint, outsideKm: readOutsideKm(options.outsideKm) ?? this.rideOutsideKm ?? OUTSIDE_KM, modelSize: options.modelSize === "fixed" || options.modelSize === "distance" ? options.modelSize : this.rideModelSize, drag: options.drag === "head" || options.drag === "orbit" ? options.drag : this.rideDrag, up: options.up === "north" || options.up === "travel" ? options.up : this.rideUp };
      if (face) {
        model.view = { yaw: 0, tilt: 0, zoom: model.view.zoom };
        model.rideTurn = 0;
        this.#controls()?.set({ yaw: 0, tilt: 0, zoom: model.view.zoom }, true, "ride");
      }
      if (typeof target === "string" && view === "follow") model.focus = target;
      else if (wasRiding) model.focus = this.#focusBeforeRide;
    }
    this.#zoomRange(model.ride?.view === "from");
    this.#lostTold = false;
    const pose = model.pose;
    const glide = readGlide(options.glide);
    model.transition = (options.smooth ?? true) && !reduced && pose.valid ? { start: performance.now(), duration: glide.duration, ...(glide.scaled ? { scaled: glide.scaled } : {}), ...(round ? { round } : {}), from: { p: [pose.p[0], pose.p[1], pose.p[2]], q: [pose.q[0], pose.q[1], pose.q[2], pose.q[3]], fov: pose.fov } } : null;
    this.#last = performance.now();
    this.#schedule();
    this.#gate?.request();
    this.dispatchEvent(new CustomEvent("chikyu-ride", { detail: this.riding }));
    this.#tellFacing();
  }

  /**
   * Face one way while riding: `ahead` along the way it goes, `behind`, `left` or `right` (as seen facing ahead), `down` straight at the Earth, `up` straight away from it.
   * The camera glides there in half a second (at once for a reader who prefers reduced motion) and keeps the zoom.
   * The facing stays pressed until the view is turned or tipped. `chikyu-ride-face` is sent with `{ face }` (`null` when it is let go). Keys, while the element is focused: W ahead, S behind, A left, D right, R up, F down. The arrow keys stay with the view controls.
   *
   * @param face - The way to face.
   * Following a body (a planet, the Moon) there is no way to face, and none in the view above a satellite (`view: "above"`, which looks down on it): it returns `false` and the camera stays as it was. Held keys do not repeat, and keys typed in a field or in editable text are left to it.
   *
   * @returns Whether the camera faces that way now (`true` too when it already did, and nothing moves).
   */
  face(face: RideFace): boolean {
    const model = this.#model;
    const ride = model.ride;
    if (!ride || !RIDE_FACES.includes(face)) return false;
    // following a body there is no way to face, nor above a satellite (the view looks down on it): only from a body or a satellite, or following a satellite
    if ((ride.view === "follow" && typeof ride.target === "string") || ride.view === "above") return false;
    // already facing that way: nothing to turn, and no glide started again
    if (this.facing === face) return true;
    const reduced = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    const pose = model.pose;
    const zoom = model.view.zoom;
    model.ride = { ...ride, look: ride.view === "from" ? "horizon" : ride.look, face };
    model.view = { yaw: 0, tilt: 0, zoom };
    model.rideTurn = 0;
    this.#controls()?.set({ yaw: 0, tilt: 0, zoom }, true, "ride");
    model.rideTurn = 0;
    model.view = { yaw: 0, tilt: 0, zoom };
    model.transition = !reduced && pose.valid ? { start: performance.now(), duration: 500, from: { p: [pose.p[0], pose.p[1], pose.p[2]], q: [pose.q[0], pose.q[1], pose.q[2], pose.q[3]], fov: pose.fov } } : null;
    this.#last = performance.now();
    this.#schedule();
    this.#gate?.request();
    this.#tellFacing();
    return true;
  }

  /** The facing (`face`), while the view has not been turned or tipped from it; `null` otherwise. */
  get facing(): RideFace | null {
    const ride = this.#model.ride;
    const view = this.#model.view;
    return ride?.face && view.yaw === 0 && view.tilt === 0 ? ride.face : null;
  }

  #tellFacing(): void {
    const now = this.facing;
    if (now === this.#toldFacing) return;
    this.#toldFacing = now;
    this.dispatchEvent(new CustomEvent("chikyu-ride-face", { detail: { face: now } }));
  }

  /** W ahead, S behind, A left, D right, R up, F down, while this element is focused and a ride is on. */
  #faceKey = (event: KeyboardEvent): void => {
    // a held key repeats: the first press turns, the repeats would only start the glide again and again
    if (event.ctrlKey || event.metaKey || event.altKey || event.defaultPrevented || event.repeat) return;
    // typing in a field anywhere on the way to this element (its own shadow root and slots included), or in editable text, is typing, not facing
    const typing = event.composedPath().some((node) => node instanceof HTMLElement && (node.matches("input, textarea, select") || node.isContentEditable));
    if (typing) return;
    const face = FACE_KEYS[event.key.toLowerCase()];
    if (face && this.face(face)) event.preventDefault();
  };

  /** From a body the zoom only changes the field of view, so the range is 0.5 to 40: the `zoom-min` and `zoom-max` attributes, unless the page set them itself. */
  #zoomRange(from: boolean): void {
    for (const name of ["zoom-min", "zoom-max"] as const) {
      const mine = this.#ridden[name];
      if (this.hasAttribute(name) && this.getAttribute(name) !== mine) continue;
      if (from) {
        this.#ridden[name] = RIDE_ZOOM[name];
        this.setAttribute(name, RIDE_ZOOM[name]);
      } else {
        if (mine !== undefined) this.removeAttribute(name);
        delete this.#ridden[name];
      }
    }
  }

  /**
   * The satellites the page has a model for (`setSatellitePainter`) in the groups now set, each with its name in the page's language: the large satellites that can be followed as a model. Empty with no painter.
   */
  largeSatellites(): { ref: SatelliteRef; noradId: number; name: string }[] {
    const out: { ref: SatelliteRef; noradId: number; name: string }[] = [];
    if (!satellitePainter) return out;
    this.#prepareSatLabelLang();
    for (const [group, state] of this.#model.satellites.groups) {
      state.satellites.sets.forEach((set, index) => {
        if (satellitePainter!.has(set.NORAD_CAT_ID)) out.push({ ref: { group, index }, noradId: set.NORAD_CAT_ID, name: this.#satelliteName({ group, index }) });
      });
    }
    return out;
  }

  /**
   * Follow the next (or, with a negative `step`, the previous) of the large satellites in `largeSatellites()`, going round: the first when none is followed yet. The followed satellite stays in the middle of the picture, as a model where the page has one,
   * with the Earth turning and sliding beneath. Returns the satellite now followed, or `null` when there is none to follow.
   *
   * @param step - How many places to hop: 1 (the default) is the next.
   */
  followNext(step = 1): { ref: SatelliteRef; noradId: number; name: string } | null {
    const list = this.largeSatellites();
    if (list.length === 0) return null;
    const ride = this.#model.ride;
    const current = ride && typeof ride.target !== "string" ? list.findIndex((one) => one.ref.group === (ride.target as SatelliteRef).group && one.ref.index === (ride.target as SatelliteRef).index) : -1;
    const next = list[(((current < 0 ? (step > 0 ? -1 : 0) : current) + step) % list.length + list.length) % list.length]!;
    this.ride(next.ref, { view: "follow" });
    return next;
  }

  /**
   * How far back an outside ride keeps the camera from the satellite, in kilometres (the attribute `ride-outside-km`), or `null` for the package's own, `OUTSIDE_KM` (25). It is the default for the next `ride` (`RideOptions.outsideKm`) and, set while riding,
   * moves the camera there in a glide of 0.8 s (a jump for a reader who prefers reduced motion). The camera is never more than half the satellite's height back.
   *
   * @example
   * ```ts
   * import type { ChikyuSpace } from "@johnmorrisdotca/chikyu-earth/space/element";
   *
   * const space = document.createElement("chikyu-space") as ChikyuSpace;
   * space.rideOutsideKm = 100;
   * console.log(space.rideOutsideKm);
   * ```
   */
  get rideOutsideKm(): number | null {
    return readOutsideKm(this.getAttribute("ride-outside-km"));
  }
  set rideOutsideKm(value: number | null) {
    if (readOutsideKm(value) === null) this.removeAttribute("ride-outside-km");
    else this.setAttribute("ride-outside-km", String(value));
  }

  #applyOutsideKm(): void {
    const model = this.#model;
    const ride = model.ride;
    const next = this.rideOutsideKm ?? OUTSIDE_KM;
    if (!ride || ride.outsideKm === next) return;
    const reduced = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    const pose = model.pose;
    model.ride = { ...ride, outsideKm: next };
    // only an outside ride from the satellite has a camera that far back: the others have nothing to glide
    const moves = ride.view === "from" && ride.viewpoint === "outside" && typeof ride.target !== "string";
    model.transition = moves && !reduced && pose.valid ? { start: performance.now(), duration: 800, from: { p: [pose.p[0], pose.p[1], pose.p[2]], q: [pose.q[0], pose.q[1], pose.q[2], pose.q[3]], fov: pose.fov } } : null;
    this.#last = performance.now();
    this.#schedule();
    this.#gate?.request();
    this.dispatchEvent(new CustomEvent("chikyu-ride", { detail: this.riding }));
  }

  /**
   * Where a ride puts the camera: `outside` (the default; the attribute `ride-viewpoint`) shows the satellite, `inside` puts the camera at it. It is the default for the next `ride` and, set while riding, moves the ride there in one eased glide (a jump for a reader who prefers reduced motion), keeping the ride and the clock.
   * See `RideOptions.viewpoint`.
   */
  get rideViewpoint(): RideViewpoint {
    return this.getAttribute("ride-viewpoint") === "inside" ? "inside" : "outside";
  }
  set rideViewpoint(value: RideViewpoint) {
    this.setAttribute("ride-viewpoint", value === "inside" ? "inside" : "outside");
  }

  /**
   * How the model of a satellite seen from above is sized as the camera rises: `distance` (the default; the attribute `ride-model-size`) lets it shrink with the height and hand over to the ordinary mark (ring and name) between 1,000 and 2,000 km, `fixed` keeps the same share of the picture at every height, as 0.46.1 did.
   * It is the default for the next `ride` and, set while riding, changes the one ridden at the next draw. See `RideOptions.modelSize`.
   *
   * @example
   * ```ts
   * import type { ChikyuSpace } from "@johnmorrisdotca/chikyu-earth/space/element";
   *
   * const space = document.createElement("chikyu-space") as ChikyuSpace;
   * space.rideModelSize = "fixed";
   * console.log(space.rideModelSize);
   * ```
   */
  get rideModelSize(): RideModelSize {
    return this.getAttribute("ride-model-size") === "fixed" ? "fixed" : "distance";
  }
  set rideModelSize(value: RideModelSize) {
    this.setAttribute("ride-model-size", value === "fixed" ? "fixed" : "distance");
  }

  /**
   * What a drag does in an outside ride from the satellite: `head` (the default; the attribute `ride-drag`) turns the view where the camera is, like turning your head, so the camera keeps its place behind and above the satellite and the scene turns round it (look away and the satellite
   * leaves the picture); `orbit` takes the camera round the satellite as it looks about, as a ride did up to 0.51: the satellite stays where it is in the picture and is seen from every side. It makes no difference inside the satellite, above it or behind it, or riding a body.
   * It is the default for the next `ride` and, set while riding, moves the camera in one eased glide (a jump for a reader who prefers reduced motion), keeping the ride and the clock. See `RideOptions.drag`.
   *
   * @example
   * ```ts
   * import type { ChikyuSpace } from "@johnmorrisdotca/chikyu-earth/space/element";
   *
   * const space = document.createElement("chikyu-space") as ChikyuSpace;
   * space.rideDrag = "orbit";
   * console.log(space.rideDrag);
   * ```
   */
  get rideDrag(): RideDrag {
    return this.getAttribute("ride-drag") === "orbit" ? "orbit" : "head";
  }
  set rideDrag(value: RideDrag) {
    this.setAttribute("ride-drag", value === "orbit" ? "orbit" : "head");
  }

  #applyDrag(): void {
    const model = this.#model;
    const ride = model.ride;
    const next = this.rideDrag;
    if (!ride || ride.drag === next) return;
    const reduced = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    const pose = model.pose;
    model.ride = { ...ride, drag: next };
    // only an outside ride from the satellite looks different: the others have nothing to glide
    const moves = ride.view === "from" && ride.viewpoint === "outside" && typeof ride.target !== "string";
    model.transition = moves && !reduced && pose.valid ? { start: performance.now(), duration: 1200, from: { p: [pose.p[0], pose.p[1], pose.p[2]], q: [pose.q[0], pose.q[1], pose.q[2], pose.q[3]], fov: pose.fov } } : null;
    this.#last = performance.now();
    this.#schedule();
    this.#gate?.request();
    this.dispatchEvent(new CustomEvent("chikyu-ride", { detail: this.riding }));
  }

  /**
   * Which way is up in the picture of a ride above a satellite (the attribute `ride-up`): `travel` (the default) keeps the way the satellite is going at the top, so the picture turns as the heading does; `north` keeps north at the top, so the satellite is seen to go south-east, or whichever way
   * it really goes over the ground. Within 3 degrees of a pole north-up gives way to travel-up (mixed in smoothly out to 6 degrees), because there north's direction swings round faster than a picture can follow. A drag turns the picture from the up it has, so with `north` a drag turns it away from north, and the compass shows where north has gone.
   * It is the default for the next `ride` and, set while riding, turns the picture to the new up in one eased glide (a jump for a reader who prefers reduced motion), keeping the ride and the clock. The other views (`from`, `follow`) keep the way it is going at the top. See `RideOptions.up`.
   *
   * @example
   * ```ts
   * import type { ChikyuSpace } from "@johnmorrisdotca/chikyu-earth/space/element";
   *
   * const space = document.createElement("chikyu-space") as ChikyuSpace;
   * space.rideUp = "north";
   * console.log(space.rideUp);
   * ```
   */
  get rideUp(): RideUp {
    return this.getAttribute("ride-up") === "north" ? "north" : "travel";
  }
  set rideUp(value: RideUp) {
    this.setAttribute("ride-up", value === "north" ? "north" : "travel");
  }

  #applyUp(): void {
    const model = this.#model;
    const ride = model.ride;
    const next = this.rideUp;
    if (!ride || ride.up === next) return;
    const reduced = prefersLessMotion();
    const pose = model.pose;
    model.ride = { ...ride, up: next };
    // only the view above a satellite looks different
    const moves = ride.view === "above" && typeof ride.target !== "string";
    model.transition = moves && !reduced && pose.valid ? { start: performance.now(), duration: 800, from: { p: [pose.p[0], pose.p[1], pose.p[2]], q: [pose.q[0], pose.q[1], pose.q[2], pose.q[3]], fov: pose.fov } } : null;
    this.#last = performance.now();
    this.#schedule();
    this.#gate?.request();
    this.dispatchEvent(new CustomEvent("chikyu-ride", { detail: this.riding }));
  }

  /**
   * Where the ridden satellite is over the ground and how it is going, as of the last draw: `lat`, `lon`, `heightKm`, `bearingDeg` (the way its ground track runs, degrees clockwise from north, with the Earth's turn taken out), `ascending` (going north), `sunlit` (the Sun lights it; the Earth's shadow is a cylinder),
   * and where north is in the picture: `northDeg` (degrees clockwise from the top; 0 means north is at the top) and `travelDeg` (the way it goes, in the picture). `null` when no satellite is ridden or followed. A page that prints "heading SE 128°" reads `bearingDeg` and needs no maths of its own;
   * `chikyu-ride-track` is sent with the same object when the whole degree of the heading, `ascending` or `sunlit` changes, never on a timer. It is calculated by the draws the picture makes, so it is as new as the last draw.
   *
   * @example
   * ```ts
   * import type { ChikyuSpace } from "@johnmorrisdotca/chikyu-earth/space/element";
   *
   * const space = document.createElement("chikyu-space") as ChikyuSpace;
   * console.log(space.rideTrack);
   * ```
   */
  get rideTrack(): RideTrack | null {
    return this.#model.rideTrack ? { ...this.#model.rideTrack } : null;
  }

  /**
   * The corner of the picture the compass of a ride is in (the attribute `compass-place`): `top-left` (the default, and where it always was), `top-right`, `bottom-left` or `bottom-right`. Anything else reads as `top-left`.
   * Set while riding, it moves the compass at once. The compass is held inside the picture on every side, so on a narrow picture it is still all there. See `compassOffset`.
   *
   * @example
   * ```ts
   * import type { ChikyuSpace } from "@johnmorrisdotca/chikyu-earth/space/element";
   *
   * const space = document.createElement("chikyu-space") as ChikyuSpace;
   * space.compassPlace = "top-right";
   * console.log(space.compassPlace);
   * ```
   */
  get compassPlace(): CompassPlace {
    return readCompassPlace(this.getAttribute("compass-place"));
  }
  set compassPlace(value: CompassPlace) {
    this.setAttribute("compass-place", value);
  }

  /**
   * How far in from its corner the compass of a ride is, in pixels (the attribute `compass-offset`, written `x,y`, such as `16,96`, or one number for both): `x` from the side, `y` from the top or the bottom. It is `{ x: 8, y: 8 }` by default, where the compass always was.
   * A value that is not two numbers of 0 or more reads as the default. The offset is held to the room the picture has, so a large one leaves the compass against the far edge, not outside it. Set while riding, it moves the compass at once. See `compassPlace`.
   *
   * @example
   * ```ts
   * import type { ChikyuSpace } from "@johnmorrisdotca/chikyu-earth/space/element";
   *
   * const space = document.createElement("chikyu-space") as ChikyuSpace;
   * space.compassOffset = { x: 16, y: 96 };
   * console.log(space.compassOffset);
   * ```
   */
  get compassOffset(): CompassOffset {
    return readCompassOffset(this.getAttribute("compass-offset"));
  }
  set compassOffset(value: CompassOffset) {
    this.setAttribute("compass-offset", `${value.x},${value.y}`);
  }

  #placeCompass(): void {
    this.#compass?.place(this.compassPlace, this.compassOffset);
    this.#compassBox = this.#compass?.box ?? null;
  }

  /** The compass's box (the dial and the heading label) as the last draw found it, which every layer of names keeps clear of; `null` when no compass is shown. */
  #compassBox: { left: number; top: number; width: number; height: number } | null = null;

  /** Shows the compass for the last draw (the language, the mode of the attribute `compass`), and tells the page when the heading changed by a whole degree, or the satellite went into or out of the Earth's shadow. Called with the draw. */
  #showCompass(): void {
    const track = this.#model.rideTrack;
    const lang = (this.closest("[lang]")?.getAttribute("lang") ?? "").toLowerCase().startsWith("ja") ? "ja" : "en";
    this.#compass?.update(track, lang, readCompass(this.getAttribute("compass")));
    this.#compassBox = this.#compass?.box ?? null;
    const key = track ? `${Math.round(track.bearingDeg) % 360}|${track.ascending}|${track.sunlit}` : "";
    if (key === this.#toldTrack) return;
    this.#toldTrack = key;
    if (track) this.dispatchEvent(new CustomEvent("chikyu-ride-track", { detail: { ...track } }));
  }

  #applyModelSize(): void {
    const ride = this.#model.ride;
    const next = this.rideModelSize;
    if (!ride || ride.modelSize === next) return;
    this.#model.ride = { ...ride, modelSize: next };
    this.#gate?.request();
    this.dispatchEvent(new CustomEvent("chikyu-ride", { detail: this.riding }));
  }

  /**
   * The radius of the ridden satellite's model as a share of the picture's height, 0.02 to 1.2 (the attribute `ride-model-share`), or `null` for the ride's own: 0.22 along the way it goes, 0.17 above the satellite (its size at the lowest height; `ride-model-size="distance"` still shrinks it as the ride rises).
   * Set while riding it glides in 0.4 s (at once for a reader who prefers reduced motion). `stats.followModel.share` is the share in use.
   *
   * @example
   * ```ts
   * import type { ChikyuSpace } from "@johnmorrisdotca/chikyu-earth/space/element";
   *
   * const space = document.createElement("chikyu-space") as ChikyuSpace;
   * space.rideModelShare = 0.4;
   * console.log(space.rideModelShare);
   * ```
   */
  get rideModelShare(): number | null {
    return readFrame(this.getAttribute("ride-model-share"), 0.02, 1.2);
  }
  set rideModelShare(value: number | null) {
    if (value === null || !Number.isFinite(value)) this.removeAttribute("ride-model-share");
    else this.setAttribute("ride-model-share", String(value));
  }

  /**
   * Where the middle of the ridden model sits in a ride along the way it goes, as a share of the picture's height from the top, 0.5 to 1.4 (the attribute `ride-model-seat`; 0.5 the middle, 1 the bottom edge), or `null` for the ride's own (0.86). The camera moves to keep the satellite there.
   * Set while riding it glides in 0.4 s (at once for a reader who prefers reduced motion). `stats.followModel.seat` is the seat in use.
   *
   * @example
   * ```ts
   * import type { ChikyuSpace } from "@johnmorrisdotca/chikyu-earth/space/element";
   *
   * const space = document.createElement("chikyu-space") as ChikyuSpace;
   * space.rideModelSeat = 1;
   * console.log(space.rideModelSeat);
   * ```
   */
  get rideModelSeat(): number | null {
    return readFrame(this.getAttribute("ride-model-seat"), 0.5, 1.4);
  }
  set rideModelSeat(value: number | null) {
    if (value === null || !Number.isFinite(value)) this.removeAttribute("ride-model-seat");
    else this.setAttribute("ride-model-seat", String(value));
  }

  #applyFrame(): void {
    const frame = this.#model.rideFrame;
    frame.share = this.rideModelShare;
    frame.seat = this.rideModelSeat;
    frame.ms = prefersLessMotion() ? 0 : 400;
    this.#schedule();
    this.#gate?.request();
  }

  /**
   * The zoom of a ride, 0.5 to 40 (the attribute `ride-zoom`): the field of view is 60 degrees over it from the satellite, so 40 looks at 1.5 degrees of the ground below. Set while riding the view glides in 0.4 s (at once for a reader who prefers reduced motion).
   * It is the shared controls' zoom, so their pinch, wheel and keys move it too. `stats.ride.groundKm` says how many kilometres of ground the picture spans, to stop where the tiles stop being sharp.
   *
   * @example
   * ```ts
   * import type { ChikyuSpace } from "@johnmorrisdotca/chikyu-earth/space/element";
   *
   * const space = document.createElement("chikyu-space") as ChikyuSpace;
   * space.rideZoom = 8;
   * console.log(space.rideZoom);
   * ```
   */
  get rideZoom(): number {
    return this.#model.view.zoom;
  }
  set rideZoom(value: number) {
    if (Number.isFinite(value)) this.setAttribute("ride-zoom", String(value));
  }

  #applyRideZoom(): void {
    const wanted = readFrame(this.getAttribute("ride-zoom"), 0.5, 40);
    if (wanted === null) return;
    const model = this.#model;
    if (Math.abs(wanted - model.view.zoom) < 1e-9) return;
    const pose = model.pose;
    const glide = model.ride !== null && !prefersLessMotion() && pose.valid;
    if (glide) model.transition = { start: performance.now(), duration: 400, from: { p: [pose.p[0], pose.p[1], pose.p[2]], q: [pose.q[0], pose.q[1], pose.q[2], pose.q[3]], fov: pose.fov } };
    const next = { yaw: model.view.yaw, tilt: model.view.tilt, zoom: wanted };
    const controls = this.#controls();
    if (controls) controls.set(next, true, "ride");
    else this.setView(next);
    this.#last = performance.now();
    this.#schedule();
    this.#gate?.request();
  }

  #applyViewpoint(): void {
    const model = this.#model;
    const ride = model.ride;
    const next = this.rideViewpoint;
    if (!ride || ride.viewpoint === next) return;
    const reduced = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    const pose = model.pose;
    model.ride = { ...ride, viewpoint: next };
    model.rideFrame.ms = reduced ? 0 : 400;
    model.transition = !reduced && pose.valid ? { start: performance.now(), duration: 1200, from: { p: [pose.p[0], pose.p[1], pose.p[2]], q: [pose.q[0], pose.q[1], pose.q[2], pose.q[3]], fov: pose.fov } } : null;
    this.#last = performance.now();
    this.#schedule();
    this.#gate?.request();
    this.dispatchEvent(new CustomEvent("chikyu-ride", { detail: this.riding }));
  }

  /** What the camera is riding along with now, or null. */
  get riding(): Riding | null {
    const ride = this.#model.ride;
    return ride ? { ...ride, target: typeof ride.target === "string" ? ride.target : { ...ride.target } } : null;
  }

  #rideLost(): void {
    if (this.#lostTold) return;
    this.#lostTold = true;
    this.dispatchEvent(new CustomEvent("chikyu-ride-lost", { detail: this.riding }));
  }

  // --- satellites ---------------------------------------------------------------------------------------------------------------------------------
  /**
   * Colour each satellite by its orbit class (low, medium, geostationary, highly elliptical, other). Off by default, so a group keeps the colour it was given. The attribute is `satellite-tint="orbit"`.
   */
  get satelliteTint(): "off" | "orbit" {
    return this.#model.satellites.orbitTint ? "orbit" : "off";
  }
  set satelliteTint(value: "off" | "orbit") {
    if (value === "orbit") this.setAttribute("satellite-tint", "orbit");
    else this.removeAttribute("satellite-tint");
  }

  /**
   * The longest a satellite's streak may be on the screen, in CSS pixels (the attribute `satellite-streak-max`; 8 by default; `0` or `off` for no cap). Above 60 times real time each satellite is drawn as a streak along its orbit
   * for the stretch one frame spans, and at a fast clock that stretch is long: at an hour a second a low satellite would cross a tenth of the Earth in one frame. The cap is a length on the screen, so a low and a high satellite are drawn equally long, and the streak keeps the look it has at 10 minutes a second at any speed. It is the smaller of this number of pixels and 0.025 of the Earth's drawn radius (about 160 km of orbit, what a low satellite covers in a frame at 10 minutes a second), so as the Earth is drawn smaller the streak shrinks in proportion, to a dot, instead of staying as long on a small Earth as on a large one. The marks also lose weight on a small Earth: below a drawn radius of 150 pixels the streaks are fainter and the dark rim of the dots fades, gone at 40 pixels, and a crowd of satellites on a small Earth is drawn fainter in proportion so thousands of them do not wash it. Pointing along the orbit and ending at the satellite, it is the same length at any frame rate. Off restores the whole stretch.
   *
   * @example
   * ```ts
   * import "@johnmorrisdotca/chikyu-earth/space/element";
   *
   * const space = document.querySelector("chikyu-space")!;
   * space.satelliteStreakMax = 12;
   * ```
   */
  get satelliteStreakMax(): number {
    return this.#model.satellites.streakMax;
  }
  set satelliteStreakMax(value: number) {
    if (Number.isFinite(value) && value >= 0) this.setAttribute("satellite-streak-max", String(value));
    else this.removeAttribute("satellite-streak-max");
  }

  /**
   * The most frames a second drawn for a clock at real time (the attribute `smooth-fps`; 15 by default; 1 to 30). The picture is drawn each time the fastest thing in it (the Earth's turn at this zoom, a satellite dot,
   * the ridden craft and the camera in a ride) has moved half a pixel, at least once a second while anything but the Earth is moving, and at most this many. Half as many on a small device or a battery at 20% or lower; one a second for a reader who prefers reduced motion. A faster clock, up to 60 times real time, also draws at least once for each pixel moved, up to 30 a second.
   *
   * @example
   * ```ts
   * import "@johnmorrisdotca/chikyu-earth/space/element";
   *
   * const space = document.querySelector("chikyu-space")!;
   * space.smoothFps = 24;
   * ```
   */
  get smoothFps(): number {
    return readSmoothFps(this.getAttribute("smooth-fps"));
  }
  set smoothFps(value: number) {
    if (Number.isFinite(value) && value > 0) this.setAttribute("smooth-fps", String(value));
    else this.removeAttribute("smooth-fps");
  }

  /**
   * Show a group of satellites (made by `createSatellites`) under a name, or take the group away with `null`. A group is one draw call however many satellites it holds. Giving the name of a group
   * that is already shown replaces it. `style`: `color` and `size` (CSS pixels) of the dots, and `orbits` to draw every orbit (only for a group of 40 or fewer, such as the stations).
   * The groups are placed by SGP4 about once a second and interpolated between. Above `MAX_SATELLITE_SPEED` each satellite is a short streak along its orbit instead of being hidden.
   *
   * @param group - The group's name, for `showSatellites`, `selectSatellite` and the events.
   * @param satellites - The group, or `null` to remove it.
   * @param style - How to draw it.
   */
  /**
   * Paint one satellite's path on the Earth. `id` is a NORAD catalogue number or `group:index`. `length` is how long the trail is kept, in simulated time (`1d` by default, or `1w`, `1m`). `swath` is `track` (the point under the satellite, the default) or `coverage` (where it is at least 10° above the horizon). Setting another satellite clears the trail. `null` clears it.
   */
  get paint(): PaintSpec | null {
    return this.#paint.on ? { id: this.#paint.id, length: this.#paint.length, swath: this.#paint.swath } : null;
  }
  set paint(value: PaintSpec | null) {
    this.#paint.set(value);
    this.#gate?.request();
  }

  /** Take the painted trail off the Earth. */
  clearPaint(): void {
    this.#paint.clear();
    this.#gate?.request();
  }

  /** Texels the trail has painted. 0 after `clearPaint`, and again when the painted satellite changes. */
  get paintPixels(): number {
    return this.#paint.pixels;
  }

  setSatellites(group: string, satellites: Satellites | null, style: Partial<SatelliteStyle> = {}): void {
    const groups = this.#model.satellites.groups;
    if (satellites === null) {
      groups.delete(group);
      if (this.#model.satellites.selected?.group === group) this.#model.satellites.selected = null;
      if (this.#model.satellites.focus?.name === group) {
        this.#model.satellites.focus = null;
        this.#restoreFocusView();
        this.dispatchEvent(new CustomEvent("chikyu-satellite-focus", { detail: { group: null, count: 0 }, bubbles: true, composed: true }));
      }
      if (this.#model.satellites.hover.ref?.group === group) {
        this.#model.satellites.hover.ref = null;
        this.#model.satellites.hover.fade = 0;
      }
    } else {
      const was = groups.get(group);
      groups.set(group, {
        satellites,
        color: style.color ?? was?.color ?? SATELLITE_COLORS[groups.size % SATELLITE_COLORS.length]!,
        size: style.size ?? was?.size ?? 3,
        orbits: (style.orbits ?? was?.orbits ?? false) && satellites.count <= MAX_ORBIT_GROUP,
        visible: was?.visible ?? true,
      });
      if (typeof this.hasAttribute === "function" && this.hasAttribute("estimate-far")) satellites.estimateFar = this.estimateFar;
    }
    // a group's index may now be a different satellite, so a cached name for that ref is no longer its name
    this.#satLabelCache.clear();
    this.#last = performance.now();
    this.#schedule();
    this.#gate?.request();
  }

  /**
   * Give a satellite its history: a series of element sets, with its launch and decay dates, made by `createSatelliteHistory` (from `@johnmorrisdotca/chikyu-earth/satellites`, which needs satellite.js; this element does not import it).
   * The satellite is set as the group `history:<id>` (one satellite, index 0) and is placed at any moment from the set nearest that moment: not drawn before its launch or after it has come down, shaded after its newest set
   * (a prediction, with its uncertainty stated by `history.describe(ms)`). `null` removes it. The page brings the sets: nothing is fetched.
   *
   * @param id - The NORAD catalogue number.
   * @param history - What `createSatelliteHistory(sets, options)` returned, or `null` to remove it.
   * @returns `{ group, index }` of the satellite, for `ride`, `observe` and `selectSatellite`, or `null` when removed or the history has no usable set.
   */
  setSatelliteHistory(id: number, history: SatelliteHistory | null): SatelliteRef | null {
    const name = `history:${id}`;
    if (history === null || history.sets.length === 0) {
      this.#histories.delete(id);
      this.setSatellites(name, null);
      return null;
    }
    this.#histories.set(id, history);
    this.setSatellites(name, history.group, { orbits: false });
    return { group: name, index: 0 };
  }

  /** The history given to `setSatelliteHistory` for a satellite, or `undefined`: its `describe(ms)` says whether it is launched, tracked, predicted or down, and when. */
  satelliteHistory(id: number): SatelliteHistory | undefined {
    return this.#histories.get(id);
  }

  /**
   * The Observe view: the camera outside a satellite (the follow view, 3000 km back by default) with the Earth turning and sliding beneath, and the satellite's trail over its last `orbits` orbits drawn behind it as one line.
   * The trail is the satellite's own path before the moment shown, placed by the same SGP4 (from the set nearest each moment, for a satellite with a history), so it runs back at any clock speed and is shorter where the satellite
   * was not yet launched. It is drawn only while the view is on, rebuilt only when the clock moves, and never at rest or out of view. `null` stops, and so does any other `ride`.
   *
   * @param target - `{ group, index }`, or a NORAD number: first the history set with `setSatelliteHistory`, else the first group that has it.
   * @param options - `orbits`, `colour`, `distanceKm`, `smooth`.
   * @returns False when the satellite is not set (nothing changes).
   */
  observe(target: SatelliteRef | number | null, options: ObserveOptions = {}): boolean {
    const state = this.#model.satellites;
    if (target === null) {
      state.trail.ref = null;
      state.trail.version += 1;
      if (this.observing) this.ride(null);
      this.#observed = false;
      // the trail comes off at the next draw
      this.#schedule();
      this.#gate?.request();
      return true;
    }
    let ref: SatelliteRef | null = null;
    if (typeof target === "number") {
      if (this.#histories.has(target)) ref = { group: `history:${target}`, index: 0 };
      else {
        for (const [group, entry] of state.groups) {
          const index = entry.satellites.sets.findIndex((set) => set.NORAD_CAT_ID === target);
          if (index >= 0) {
            ref = { group, index };
            break;
          }
        }
      }
    } else if (state.groups.get(target.group)) ref = { group: target.group, index: target.index };
    if (!ref) return false;
    state.trail.ref = ref;
    state.trail.orbits = trailOrbits(options.orbits);
    if (typeof options.colour === "string" && options.colour !== "") state.trail.colour = options.colour;
    state.trail.version += 1;
    this.#observed = true;
    this.ride(ref, { view: "follow", distanceKm: options.distanceKm ?? 3000, ...(options.smooth === undefined ? {} : { smooth: options.smooth }) });
    return true;
  }

  /** What `observe` is showing now (`{ ref, orbits }`), or null. */
  get observing(): { ref: SatelliteRef; orbits: number } | null {
    const t = this.#model.satellites.trail;
    const riding = this.riding;
    const on = t.ref !== null && this.#observed && riding !== null && typeof riding.target === "object" && riding.target.group === t.ref.group && riding.target.index === t.ref.index;
    return on && t.ref ? { ref: { ...t.ref }, orbits: t.orbits } : null;
  }

  /** Show or hide a group without losing it. */
  showSatellites(group: string, on: boolean): void {
    const found = this.#model.satellites.groups.get(group);
    if (!found || found.visible === on) return;
    found.visible = on;
    this.#schedule();
    this.#gate?.request();
  }

  /**
   * The groups now set. `count` is how many satellites the group holds, `visible` is the shown state from `showSatellites` (a focus does not change it), `placed` is how many the last draw placed (0 when the group is not drawn) and `emphasis` is how a focus treats it: `focus`, `dim`, `hidden` or `plain` (no focus).
   */
  get satelliteGroups(): { name: string; count: number; visible: boolean; placed: number; emphasis: "focus" | "dim" | "hidden" | "plain" }[] {
    return satelliteGroupRows(this.#model.satellites);
  }

  /** The group `focusSatelliteGroup` is showing on its own, or `null`. */
  get focusedSatelliteGroup(): string | null {
    return this.#model.satellites.focus?.name ?? null;
  }

  /**
   * Show one group on its own. The others are drawn dimmer (`others: "dim"`, the default, through the same dimming an old element set uses) or not drawn (`"hide"`). `frame` (true by default) pulls the camera back, by this view's own zoom, until the group's orbits fit: the distance is the greatest apogee of the group, from each satellite's mean motion and eccentricity, and it stops at 8 Earth radii. `null` puts every group back to the shown state it had, and puts the camera back when it was moved. A name that `setSatellites` has not set returns `{ ok: false, reason: "not-set" }` and changes nothing. It does not throw. When the choice changes, `chikyu-satellite-focus` is sent with `{ group, count }`.
   *
   * @param name - The group's name, or `null` to clear the focus.
   * @param options - `others` and `frame`.
   * @returns `{ ok: true, group, count }` when the group is set (`group` is `null` and `count` is 0 when cleared). `{ ok: false, reason: "not-set" }` when it is not.
   */
  focusSatelliteGroup(name: string | null, options: { others?: SatelliteOthers; frame?: boolean } = {}): { ok: true; group: string | null; count: number } | { ok: false; reason: "not-set" } {
    const answer = applySatelliteFocus(this.#model.satellites, name, options);
    if (!answer.ok || answer.group === undefined || answer.count === undefined) return { ok: false, reason: "not-set" };
    if (answer.group === null) this.#restoreFocusView();
    else if (options.frame !== false) this.#frameSatelliteShell(answer.group);
    if (answer.changed) this.dispatchEvent(new CustomEvent("chikyu-satellite-focus", { detail: { group: answer.group, count: answer.count }, bubbles: true, composed: true }));
    // which groups are drawn decides how often time is drawn, so the next step is recalculated, as for `showSatellites`
    this.#schedule();
    this.#gate?.request();
    return { ok: true, group: answer.group, count: answer.count };
  }

  /** The view's own zoom, far enough that the group's shell fills the picture. A ride is left, because the camera has to look at the Earth to see the shell. */
  #frameSatelliteShell(name: string): void {
    const group = this.#model.satellites.groups.get(name);
    if (!group) return;
    const box = this.getBoundingClientRect();
    if (box.width < 2 || box.height < 2) return;
    if (!this.#focusView) this.#focusView = { yaw: this.#model.view.yaw, tilt: this.#model.view.tilt, zoom: this.#model.view.zoom };
    if (this.#model.ride) this.ride(null);
    const zoom = zoomForPerspectiveShell(shellRadiusOf(group.satellites.sets), this.earthSize, box.width / box.height, LIMITS.zoomMin, LIMITS.zoomMax);
    this.#moveView({ yaw: this.#model.view.yaw, tilt: this.#model.view.tilt, zoom });
  }

  /** Put back the yaw, tilt and zoom from before the shell was framed. */
  #restoreFocusView(): void {
    const saved = this.#focusView;
    this.#focusView = null;
    if (saved) this.#moveView(saved);
  }

  /** Hand a camera to the controls that are driving the view, or to the view itself when those are not there yet. */
  #moveView(view: { yaw: number; tilt: number; zoom: number }): void {
    const controls = this.#controls();
    if (controls) controls.set(view, true, "satellites");
    else this.setView(view, true);
  }

  /**
   * Draw a faint orbit while the pointer rests on a satellite. On unless `hover-path="off"`. Left unset, it is on when `names-on-hover` is on.
   * The colour and the opacity are the custom properties `--chikyu-hover-path` and `--chikyu-hover-path-opacity`.
   */
  get hoverPath(): boolean {
    return hoverPathOn(this.getAttribute("hover-path"), this.getAttribute("names-on-hover"));
  }
  set hoverPath(value: boolean) {
    if (value) this.setAttribute("hover-path", "");
    else this.setAttribute("hover-path", "off");
  }

  /** Show a satellite's name while the pointer rests on it. On unless `names-on-hover="off"`. A touch does not rest, so it shows nothing. */
  get namesOnHover(): boolean {
    return namesHoverOn(this.getAttribute("names-on-hover"));
  }
  set namesOnHover(value: boolean) {
    if (value) this.removeAttribute("names-on-hover");
    else this.setAttribute("names-on-hover", "off");
  }

  /** Mark one satellite: a larger ring round it, its orbit drawn, and its name beside it. `null` lets it go. */
  selectSatellite(ref: SatelliteRef | null): void {
    const found = ref ? this.#model.satellites.groups.get(ref.group) : undefined;
    this.#model.satellites.selected = ref && found && ref.index >= 0 && ref.index < found.satellites.count ? { group: ref.group, index: ref.index } : null;
    if (this.#chosenLabel) this.#chosenLabel.hidden = true;
    this.#gate?.request();
  }

  /**
   * Keep placing satellites that are far from their element sets, as an estimate (the attribute `estimate-far`, off unless set; `estimate-far="off"` is off). A satellite is left out when the moment shown is more than `maxAgeDays` (30) from its elements; on, it is carried forward or back by the same SGP4 code
   * instead, and drawn lighter than a dimmed one. **An estimate is where the satellite would be if its orbit had not changed since the elements were taken.** It is worst for low orbits (drag changes them within days, and a manoeuvre moves the satellite along its path, so after weeks the estimate can be far along the orbit from the truth, and a satellite that has re-entered is not there at all) and for a long time away; a high orbit changes slowly and is close for months. Never before a satellite's launch or after its decay when its elements carry `LAUNCH_DATE` and `DECAY_DATE` (else the year of its `OBJECT_ID` is the earliest);
   * one SGP4 cannot carry that far, or brings down below about 120 km, is left out and is not counted as placed. Each estimated satellite is `estimated: true`, with `estimatedDays`, in `placeSatellite`, `satelliteInfo`, `chikyu-satellite-visibility` and `chikyu-satellite-click`, and `stats.satellites.estimated` counts them.
   * **`estimate-far="steady"`** (the property set to `"steady"`) switches the air drag off beyond `maxAgeDays`, so a satellite keeps its usual orbit for as long as the clock runs instead of sinking in the model and being left out; the place does not jump where the drag is switched off.
   * It applies to every group, those the page made with `createSatellites(sets, { estimateFar: true })` too.
   *
   * @example
   * ```ts
   * import type { ChikyuSpace } from "@johnmorrisdotca/chikyu-earth/space";
   *
   * const farFromToday = (space: ChikyuSpace): void => {
   *   space.estimateFar = true;
   *   space.addEventListener("chikyu-satellite-click", (event) => console.log((event as CustomEvent).detail.estimated, (event as CustomEvent).detail.estimatedDays));
   * };
   * console.log(typeof farFromToday);
   * ```
   */
  get estimateFar(): boolean | "steady" {
    const value = this.getAttribute("estimate-far");
    if (value === null || value === "off") return false;
    return value.trim().toLowerCase() === "steady" ? "steady" : true;
  }
  set estimateFar(value: boolean | "steady") {
    if (value === "steady") this.setAttribute("estimate-far", "steady");
    else if (value) this.setAttribute("estimate-far", "");
    else this.removeAttribute("estimate-far");
  }
  /** What an event says of a satellite's place: whether it is an estimate, and how far the moment shown is from its elements' own, in days. */
  #estimateOf(ref: SatelliteRef): { estimated: boolean; estimatedDays: number } {
    const info = this.#model.satellites.groups.get(ref.group)?.satellites.info(ref.index, this.#model.time);
    return { estimated: info?.estimated ?? false, estimatedDays: info?.estimatedDays ?? 0 };
  }
  #applyEstimate(): void {
    const on = this.estimateFar;
    for (const group of this.#model.satellites.groups.values()) group.satellites.estimateFar = on;
    this.#gate?.request();
  }

  /** The satellite marked by `selectSatellite` or by a press on it, if any. */
  get selectedSatellite(): SatelliteRef | null {
    const chosen = this.#model.satellites.selected;
    return chosen ? { ...chosen } : null;
  }

  // --- paths -------------------------------------------------------------------------------------------------------------------------------------
  /**
   * Draw these satellites' orbits at once, each in a look from the table (`pathStyles`), without a satellite being chosen. One draw call for all of them and the chosen satellite's own orbit, and nothing is drawn at rest. At most 16 are kept, the last of the list.
   * `id` is a NORAD catalogue number or `group:index` (`stations:0`); an id that matches no satellite is skipped (`stats.paths.unresolved`). A satellite asked for twice is drawn once, in the later look. `style` is the name of a look (`selected`, `hovered`, `favourite`, `path`, or one of the page's own)
   * or a partial look over `path`. `[]` takes them all away. Where the pointer is on one, `chikyu-path-hover` and `chikyu-path-click` say which (`path-hit`).
   *
   * @param list - The paths, oldest first.
   *
   * @example
   * ```ts
   * import type { ChikyuSpace } from "@johnmorrisdotca/chikyu-earth/space";
   *
   * const show = (space: ChikyuSpace): void => space.setPaths([{ id: 25544, style: "favourite" }, { id: "stations:1", style: { color: "#7fdbff", dash: [8, 4] } }]);
   * console.log(typeof show);
   * ```
   */
  setPaths(list: readonly PathRequest[]): void {
    if (this.#pathControls) this.#pathControls.setPaths(list);
    else {
      const kept = [...list];
      this.#early.push((controls) => controls.setPaths(kept));
    }
  }
  /** The paths in use, as set (the last 16). Setting it is `setPaths`. */
  get paths(): PathRequest[] {
    return this.#pathControls?.paths ?? [];
  }
  set paths(list: readonly PathRequest[]) {
    this.setPaths(list);
  }
  /**
   * Change the looks the paths are drawn in, by name. Each entry is a partial look over the built-in one of that name (or over `path`, for a name of the page's own); `null` takes the page's entry away. Without `replace` the entries are added to those already set.
   * The built-in looks differ by width and dash as well as colour: `selected` (white, 2 px, solid, also the look of the chosen satellite's own orbit), `hovered` (white, 1.5 px, dashed), `favourite` (amber, 1.75 px, dotted) and `path` (white, 1.5 px, solid).
   * A look is `{ color, width (0.5 to 8 CSS pixels), opacity (0 to 1), dash ([dash, gap] in CSS pixels, or null) }`.
   *
   * @param table - The entries by name.
   * @param replace - `true` to drop the entries set before.
   *
   * @example
   * ```ts
   * import type { ChikyuSpace } from "@johnmorrisdotca/chikyu-earth/space";
   *
   * const quiet = (space: ChikyuSpace): void => space.setPathStyles({ selected: { color: "#ffd166", width: 3, dash: null } });
   * console.log(typeof quiet);
   * ```
   */
  setPathStyles(table: Readonly<Record<string, Partial<PathStyle> | null>>, replace = false): void {
    if (this.#pathControls) this.#pathControls.setStyles(table, replace);
    else this.#early.push((controls) => controls.setStyles(table, replace));
  }
  /** The table of looks in use, whole: the built-in ones with the page's own over them. A copy. */
  get pathStyles(): Record<string, PathStyle> {
    return this.#pathControls?.styles ?? styleTable({});
  }
  set pathStyles(table: Readonly<Record<string, Partial<PathStyle> | null>>) {
    this.setPathStyles(table, true);
  }
  /**
   * Draw the chosen satellite's own orbit (the attribute `selected-path`; on unless `off`). Off, `selectSatellite` still rings and names the satellite and a ride still follows it, but no line is drawn: the page draws it, with `setPaths` and the `selected` look, or its own. The look of the line when it is on is the `selected` entry of `pathStyles`.
   */
  get selectedPath(): boolean {
    return this.getAttribute("selected-path") !== "off";
  }
  set selectedPath(value: boolean) {
    if (value) this.removeAttribute("selected-path");
    else this.setAttribute("selected-path", "off");
  }
  /**
   * Colour the chosen satellite's own orbit by the light on it (the attribute `path-light`; on unless `off`): amber where the satellite is in sunlight and blue where it is in the Earth's shadow (a cylinder of the Earth's radius along the line from the Sun; `--chikyu-path-sun` and `--chikyu-path-shadow` change the two colours, read when the attribute, `selected-path` or the element changes). The width, opacity and dash are still those of the `selected` look.
   * Off, the whole orbit is the `selected` look's one colour, as the orbit always was. The page's other paths (`setPaths`) are not coloured by light. The light is calculated for the moment the orbit was last laid out (it is again every half hour of the clock), and the Sun is taken as fixed over the one revolution the path is.
   */
  get pathLight(): boolean {
    return !/^(off|false|no|0)$/i.test((this.getAttribute("path-light") ?? "").trim());
  }
  set pathLight(value: boolean) {
    if (value) this.removeAttribute("path-light");
    else this.setAttribute("path-light", "off");
  }
  /**
   * How near, in CSS pixels, the pointer has to be to a path for the pick and hover events to report it (the attribute `path-hit`; 8 by default, 0 to 40; `0` or `off` turns the test off). A touch is given twice that, and at least 16.
   * The test covers the page's paths and the chosen satellite's own orbit, not the part of an orbit the Earth hides, and a satellite's dot under the pointer comes first. In a ride from a satellite the test is off unless the attribute is set.
   */
  get pathHit(): number {
    return this.#pathControls?.hit ?? 8;
  }
  set pathHit(value: number) {
    if (Number.isFinite(value) && value >= 0) this.setAttribute("path-hit", String(value));
    else this.removeAttribute("path-hit");
  }
  /**
   * Which is heard first where a satellite's dot and a path lie under the pointer (the attribute `path-priority`): `dots`, the default, or `paths`. With `dots` a press or a hover is the dot's, and a path is heard only where no dot is within 12 px: on a crowded low orbit with thousands of dots, a path can go unheard.
   * With `paths` a path of the page's (`setPaths`, or the chosen satellite's own orbit) is heard before a dot, **except** a dot of a satellite that is itself one of the paths' satellites or the chosen or ridden one: that satellite's own dot still wins, and a press on it is `chikyu-satellite-click`.
   * Either way one press has one meaning, in this order. `dots`: any dot, then a path, then the sky. `paths`: a listed or chosen satellite's dot, then a path, then any other dot, then the sky. Anything but `paths` reads as `dots`.
   */
  get pathPriority(): "dots" | "paths" {
    return readPathPriority(this.getAttribute("path-priority"));
  }
  set pathPriority(value: "dots" | "paths") {
    if (value === "paths") this.setAttribute("path-priority", "paths");
    else this.removeAttribute("path-priority");
  }
  /**
   * The path under a point of the element, from the last draw: its id as given, the satellite (`ref`, the same shape as in `chikyu-satellite-click`), the name of its look, the nearest point on it and the distance to it, or `null`.
   *
   * @param x - CSS pixels from the element's left.
   * @param y - CSS pixels from its top.
   * @param radiusPx - How near the point must be, 0 to 200; `path-hit` by default.
   * @returns The path, or `null` when none is within reach.
   *
   * @example
   * ```ts
   * import type { ChikyuSpace } from "@johnmorrisdotca/chikyu-earth/space";
   *
   * const name = (space: ChikyuSpace, x: number, y: number): string => space.pathAt(x, y, 10)?.style ?? "none";
   * console.log(typeof name);
   * ```
   */
  pathAt(x: number, y: number, radiusPx?: number): PathHit | null {
    return this.#pathControls?.at(x, y, radiusPx) ?? null;
  }

  /**
   * Ring and name every satellite of a group (or stop): a ring round each and its name beside it, in the page's language (the ISS, Tiangong and Hubble by their short names, the rest as their elements name them, or as `satelliteNames` says), never over another name, a place's or a ring's.
   * Names and rings are drawn with the places, only for satellites that are in the picture and not behind the Earth, and nothing is drawn at rest. `chikyu-satellite-visibility` is sent with `detail: { ref, visible }` when a labelled satellite comes into view or goes out of it (not at every frame).
   * At most 80 satellites are ringed, over all the groups. A group that is not set, or is not shown, has none.
   *
   * @param group - The group's name, as given to `setSatellites`.
   * @param on - `true` to ring and name its members (the default), `false` to stop.
   */
  labelSatellites(group: string, on = true): void {
    if (on) this.#model.satellites.marked.add(group);
    else this.#model.satellites.marked.delete(group);
    this.#gate?.request();
  }

  /**
   * Ring and name these satellites, besides any group `labelSatellites` names. Pass an empty list to take them off. One draw, then nothing at rest.
   *
   * @param refs - The satellites, by group and index, as `setSatellites` knows them.
   */
  ringSatellites(refs: readonly SatelliteRef[]): void {
    this.#model.satellites.pinned = refs.map((ref) => ({ group: ref.group, index: ref.index }));
    this.#gate?.request();
    this.#gate?.soon();
  }

  /** The groups whose satellites are ringed and named now (`labelSatellites`). */
  get labelledSatellites(): string[] {
    return [...this.#model.satellites.marked];
  }

  /**
   * The names written beside the ringed satellites, by NORAD number, for a page in another language or with names of its own (`{ 25544: "Space Station" }`). One left out keeps its short name (the ISS, Tiangong and Hubble) or the name in its elements.
   */
  get satelliteNames(): Record<number, string> {
    return { ...this.#satNames };
  }
  set satelliteNames(value: Record<number, string>) {
    this.#satNames = { ...value };
    this.#satLabelCache.clear();
    this.#gate?.request();
  }

  /**
   * Where a satellite is on the screen as of the last draw: `{ x, y, visible, heightKm, edge, behind, occluded }` in CSS pixels from the view's top left. `visible` means it is inside the box, in front of the camera and not behind the Earth. `edge` is `top`, `right`, `bottom` or `left` when the place lies beyond that edge, and `null` when it is inside the box. `behind` is true when it is behind the camera (the picture would mirror it, so `edge` is read from the camera's own axes). `occluded` is true when the Earth hides the satellite and false at the limb, in front, and when it is only behind the camera. `x` and `y` may lie outside the box. `null` when its group is not set or not shown, or it cannot be placed (its elements are too old). It is the picture's own camera maths and its own test for the Earth in the way, so a page that draws its own rings, or a mark on the edge, need not repeat either.
   */
  placeSatellite(ref: SatelliteRef): SatelliteScreen | null {
    return this.#model.placeSatellite?.(ref) ?? null;
  }

  /** The page's language for a satellite name: Japanese when the nearest `lang` starts with `ja`, otherwise English. Read once per pass, not once per satellite. */
  #readSatLabelLang(): "en" | "ja" {
    return (this.closest("[lang]")?.getAttribute("lang") ?? "").toLowerCase().startsWith("ja") ? "ja" : "en";
  }

  /** Remember the page's language and drop cached names when it changes. One `closest("[lang]")` for the pass. */
  #prepareSatLabelLang(): void {
    const lang = this.#readSatLabelLang();
    if (lang !== this.#satLabelLang) {
      this.#satLabelCache.clear();
      this.#satLabelLang = lang;
    }
  }

  /** The name beside a ringed satellite: the page's own (`satelliteNames`), else the short one in the page's language, else the name in its elements. Cached per ref and language: the name is constant, and reading it does not propagate the orbit again. */
  #satelliteName(ref: SatelliteRef): string {
    const key = `${ref.group}:${ref.index}`;
    const cached = this.#satLabelCache.get(key);
    if (cached !== undefined) return cached;
    const info = this.satelliteInfo(ref);
    if (!info) return "";
    const lang = this.#satLabelLang === "ja" ? "ja" : "en";
    const name = this.#satNames[info.noradId] ?? SHORT_NAMES[info.noradId]?.[lang] ?? info.name;
    this.#satLabelCache.set(key, name);
    return name;
  }

  #markSeen = new Map<string, boolean>();

  /** Hands the places layer the ringed satellites of this draw, and tells the page when one comes into view or goes out of it. */
  #showMarks(marks: readonly { ref: SatelliteRef; x: number; y: number; visible: boolean; occluded?: boolean }[]): void {
    if (marks.length > 0) this.#prepareSatLabelLang();
    // a satellite whose model is drawn (a ride from outside, while the model is big enough to read) has no ring and name on it: they would cover the model; they come back when it hands over to the mark (MODULES-1303, 1306)
    const ridden = this.#model.satellites.modelOver;
    if (ridden) marks = marks.filter((m) => !(m.ref.group === ridden.group && m.ref.index === ridden.index));
    this.#marks = marks.map((m) => ({ id: `${m.ref.group}:${m.ref.index}`, label: this.#satelliteName(m.ref), x: m.x, y: m.y, visible: m.visible, occluded: m.occluded === true }));
    const now = new Map<string, boolean>();
    for (const m of marks) {
      const key = `${m.ref.group}:${m.ref.index}`;
      now.set(key, m.visible);
      if (this.#markSeen.get(key) !== m.visible && (this.#markSeen.has(key) || m.visible)) this.dispatchEvent(new CustomEvent("chikyu-satellite-visibility", { detail: { ref: m.ref, visible: m.visible, ...this.#estimateOf(m.ref) }, bubbles: true, composed: true }));
    }
    for (const [key, was] of this.#markSeen) {
      if (!now.has(key) && was) {
        const at = key.lastIndexOf(":");
        const [group, index] = [key.slice(0, at), key.slice(at + 1)];
        this.dispatchEvent(new CustomEvent("chikyu-satellite-visibility", { detail: { ref: { group: group!, index: Number(index) }, visible: false, ...this.#estimateOf({ group: group!, index: Number(index) }) }, bubbles: true, composed: true }));
      }
    }
    this.#markSeen = now;
  }

  /** Facts about one satellite at the moment shown (name, number, element age, height, speed, period, and `ownerCountry` when the owner is one country); undefined if it cannot be placed then. */
  satelliteInfo(ref: SatelliteRef): SatelliteInfo | undefined {
    return this.#model.satellites.groups.get(ref.group)?.satellites.info(ref.index, this.#model.time);
  }

  /** The words shown beside each body, for a page in another language (`{ Mars: "火星" }`). A body left out keeps its English name. */
  get bodyNames(): Partial<Record<BodyName, string>> {
    return { ...this.#names };
  }
  set bodyNames(value: Partial<Record<BodyName, string>>) {
    this.#names = { ...value };
    for (const [name, button] of this.#pool) this.#nameLabel(button, name);
  }

  /** What a screen reader hears after a body's name: "choose to look at it" by default, or the page's own words. */
  get bodyHint(): string {
    return this.#hint;
  }
  set bodyHint(value: string) {
    this.#hint = value;
    for (const [name, button] of this.#pool) this.#nameLabel(button, name);
  }

  /** The radius and the distance from the Earth of a body now, for a page's own caption. */
  bodyInfo(name: BodyName): BodyInfo {
    const frame = this.#model.drawn?.frame ?? frameAt(this.#model.time);
    const geo = name === "Earth" ? ([0, 0, 0] as const) : name === "Sun" ? frame.sun : name === "Moon" ? frame.moon : frame.planets[name];
    return { name, radiusKm: RADIUS_KM[name], distanceKm: Math.hypot(geo[0], geo[1], geo[2]) * (AU_IN_EARTH_RADII * EARTH_RADIUS_KM) };
  }

  /** The zoom that shows a part of the sky: the Earth alone, the Moon's orbit, the Sun, the planets out to Mars, or all of them, at this scale and moment. */
  zoomFor(preset: SpacePreset): number {
    if (preset.endsWith("-moons")) {
      const name = preset.slice(0, -6) as PlanetName;
      const sites = painter?.moons?.(name, this.#model.time) ?? [];
      const reach = Math.max(1, ...sites.map((site) => Math.hypot(...site.offset)).filter((r) => r <= 22));
      const radius = RADIUS[name]![this.#model.mode];
      return Math.min(1, (this.#model.fit * radius) / ((reach * radius * 1.15) / Math.tan(17.5 * RAD)));
    }
    const frame = this.#model.drawn?.frame ?? frameAt(this.#model.time);
    const mode = this.#model.mode;
    const sun = placeSun(mode, frame.sun);
    const around = (name: keyof typeof frame.planets): number => Math.hypot(...placeAround(mode, sun, [frame.planets[name][0] - frame.sun[0], frame.planets[name][1] - frame.sun[1], frame.planets[name][2] - frame.sun[2]]));
    const reach = {
      earth: 0,
      moon: Math.hypot(...placeMoon(mode, frame.moon)),
      sun: Math.hypot(...sun),
      inner: Math.max(around("Mercury"), around("Venus"), around("Mars"), Math.hypot(...sun)),
      "solar-system": Math.max(...(Object.keys(frame.planets) as (keyof typeof frame.planets)[]).map(around), Math.hypot(...sun)),
    }[preset as Exclude<SpacePreset, `${string}-moons`>];
    return preset === "earth" ? 1 : this.#model.fit / Math.max(this.#model.fit, reach * 3.4);
  }

  /** What the element is doing, for a page or a test. */
  get stats(): {
    state: SpaceState;
    draws: number;
    contexts: number;
    canvas: { width: number; height: number; pixels: number };
    tiers: Record<string, number>;
    distance: number;
    assets: { entries: number; refs: number };
    time: number;
    lookups: number;
    satellites: SatelliteStats;
    /** How often the running clock draws, as last calculated: the fastest thing's speed on the screen (CSS pixels a second of real time), the frames a second that asks for, the most allowed (`smooth-fps`, halved on a small device or a low battery) and the wait before the next step in milliseconds. */
    pace: { pixelsPerSecond: number; perSecond: number; cap: number; waitMs: number };
    /** The cross-fade when `light` changes to or from `lit` (300 ms, a cut under reduced motion): `mix` is 0 for the true light and 1 for `lit`, and `fading` is true while it moves and another frame is wanted. */
    lightFade: { mix: number; fading: boolean };
    /** The share of the clouds shown at the last draw, 1 to 0: they give way to the ground as the cloud picture's texels grow past a few device pixels (`cloud-fade`). In the space view it is the share at the nearest ground (the point the map tiles' level is chosen for); the far ground and the horizon keep more, as each fragment is faded by its own distance. */
    cloudFade: number;
    /** The page's paths: asked for, drawn (with the chosen satellite's own), left out over the cap of 16, unmatched, whether the chosen satellite's own orbit is drawn, draw calls they took at the last draw (0 or 1), the path under the mouse and the `chikyu-path-click` events sent. */
    paths: PathStats;
    ride: { track: RideTrack | null; compass: { northDeg: number; travelDeg: number | null; text: string } | null; riding: boolean; lost: boolean; gliding: boolean; facing: RideFace | null; groundKm: { across: number; tall: number } | null };
    /** The camera as the last draw left it: its place in Earth radii from the Earth's centre, the way it is turned (a unit quaternion, x y z w) and its field of view in degrees. */
    camera: { position: [number, number, number]; quaternion: [number, number, number, number]; fov: number };
    /** What the body painter has made at the last draw: the Sun and planets with a drawing, the moons shown round a planet that is near and the moons held (shown, or gone from the view for less than four seconds), whether the Moon is the painter's (`moon`), and the bodies with finer map tiles on them (`tiles`). `mapped` is how many drawings are the painter's, with its pictures: a body out of the view, or too small to show its map, is a plain sphere and the painter is not asked for it. `pending` is how many pictures asked of the painter have not yet arrived, and one more while a gathered draw (reduced motion) waits for its second: while it is above 0 a draw is still to come that nothing but the view itself asked for. */
    bodies: { look: string; painted: number; moons: number; held: number; moon: boolean; tiles: number; mapped: number; pending: number };
    /** State and UTC data of the NOAA aurora forecast. */
    aurora: AuroraStatus;
    /** The meteors: whether they are on, the streaks alive now and started so far, the streaks a second being drawn, and the strongest active shower's code and rate. */
    meteors: { on: boolean; strength: number; alive: number; spawned: number; perSecond: number; shower: string | null; zhr: number };
    /** The name written on the Earth: whether `body-label` is set, its text, the label is made, and it is showing (it is hidden while the Earth is small). */
    bodyLabel: { on: boolean; text: string; made: boolean; showing: boolean };
    /** The names of the stars and the constellation lines: whether one is asked for, whether hoshi-stars is loaded, the names and figures laid out at the last draw, the figure picked, how many times the layer was drawn, the language its names were last laid out in, and the named stars' own points on the screen (`stars`). */
    sky: { on: boolean; loaded: boolean; names: number; figures: number; picked: string | null; pick: string | null; hover: string | null; constellations: number; culture: string; renders: number; lang: string; stars: { text: string; x: number; y: number }[] };
    /** The followed satellite's model (`setSatellitePainter`), when one is drawn: where its middle is on the screen, in CSS pixels, as of the last draw; `null` otherwise. */
    followModel: { x: number; y: number; shown: boolean; parts: number; share: number; seat: number; weight: number; radiusPx: number; box: { left: number; top: number; right: number; bottom: number }; axes: { x: readonly number[]; y: readonly number[]; z: readonly number[] } } | null;
    /** The finer map tiles (`tiles`): the level wanted now (`null` while the package's own pictures are sharp enough), the tiles held and shown, and the fetches made. */
    tiles: TileStats;
    /**
     * The places: how many were passed in, how many are in view at the last draw (`shown`, those gathered into groups included), how many stand up as markers of their own (`marks`) and are named (`labels`),
     * how many rings the one draw call draws (`sprites`; 0 when the picture cannot draw them), how many circles the page draws instead (`dots`) and how many of the rings are groups (`groups`), the satellites ringed and named, and how many times they were laid out.
     */
    places: { places: number; hidden: number; shown: number; labels: number; renders: number; rings: number; satelliteNames: number; marks: number; groups: number; sprites: number; dots: number; omitted: number };
    /** The nearest city on a `here` marker (`here-city`): whether it is on, the kilometre limit (0 when off), whether kuni's cities have arrived, and whether that load is still going. */
    hereCity: { on: boolean; maxKm: number; loaded: boolean; pending: boolean };
    /** The names of cities: whether `city-names` is set and the most it asks for, the Earth's radius on the screen, the tiers of kuni's cities that have arrived and how many cities, the names shown at the last draw and how many times the layer was drawn. */
    cityNames: { on: boolean; max: number; radius: number; tiers: string[]; cities: number; names: number; renders: number };
    /** The borders: the segments of each set, whether each was drawn at the last draw, the countries whose regions have arrived, how many times a set's lines were made, and whether a set could not be loaded. */
    borders: BorderStats;
    /** The grid: whether it was drawn at the last draw, whether every 15 degrees (else 30), its segments then, how many times its lines were made, and whether it could not be made. */
    grid: GridStats;
    /** The beam: whether it was drawn at the last draw, the chosen satellite's height, the footprint's radius in kilometres and its angle at the Earth's centre, the elevation, the cells drawn and a cell's radius, and how many times its geometry was made. */
    beam: BeamStats;
    /** The route between two places: whether one is set, and its geodesic distance, great-circle distance and flight time at 900 km/h. */
    route: { on: boolean; kilometres: number; greatCircleKm: number; flightHours: number };
    /** The names of countries: whether `country-names` is set and the most it asks for, the countries loaded, the names shown at the last draw, how many times they were laid out, and whether the outlines could not be loaded. */
    countryNames: CountryNamesStats;
    /** The names of regions: whether `region-names` is set and the most it asks for, the regions passed in, the names shown at the last draw, and how many times they were laid out. Nothing is shown while the regions are not. */
    regionNames: CountryNamesStats;
    /** The names of oceans, seas and continents: whether `sea-names` is on, the Earth's radius on the screen, the names shown at the last draw, and how many times the layer was laid out. */
    seaNames: SeaNamesStats;
    /**
     * The fly-to (`flyTo`, and `goToPlace`'s turn): whether one is moving and in which part, the camera's height above the ground in kilometres while it looks at the Earth (`null` otherwise), what held
     * the last descent up (`held`, as in `FlyEnd`), and how many moves have started and how many were taken over by a new one.
     */
    fly: { flying: boolean; phase: "across" | "down" | null; heightKm: number | null; held: FlyHeld; moves: number; redirects: number };
  } {
    const stats = this.#taken?.renderer.stats;
    return {
      state: this.#state,
      draws: stats?.draws ?? 0,
      contexts: stats?.contexts ?? 0,
      canvas: stats?.canvas ?? { width: 0, height: 0, pixels: 0 },
      tiers: { ...this.#tiers },
      distance: this.#model.drawn?.distance ?? 0,
      assets: { entries: stats?.assets.entries ?? 0, refs: stats?.assets.refs ?? 0 },
      time: this.#model.time,
      lookups: this.#model.lookups,
      satellites: this.#satelliteStats(),
      pace: { ...this.#pace },
      lightFade: { mix: this.#model.lightFade.mix, fading: this.#model.lightFade.fading },
      cloudFade: this.#model.cloudShown,
      paths: this.#pathControls?.stats() ?? emptyPathStats(),
      ride: { track: this.#model.rideTrack ? { ...this.#model.rideTrack } : null, compass: this.#compass?.shown ? { ...this.#compass.shown } : null, riding: this.#model.ride !== null, lost: this.#model.rideLost, gliding: this.#model.transition !== null || this.#model.rideFrame.moving, facing: this.facing, groundKm: this.#model.rideFrame.groundKm },
      camera: { position: [this.#model.pose.p[0], this.#model.pose.p[1], this.#model.pose.p[2]], quaternion: [this.#model.pose.q[0], this.#model.pose.q[1], this.#model.pose.q[2], this.#model.pose.q[3]], fov: this.#model.pose.fov },
      bodies: { look: this.#model.bodies || painter?.looks?.[0] || "plain", painted: this.#model.painted.bodies, moons: this.#model.painted.moons, held: this.#model.painted.held, moon: this.#model.painted.moon, tiles: this.#model.painted.tiles, mapped: this.#model.painted.mapped, pending: this.#model.painted.pending },
      aurora: this.#auroraHost.status,
      meteors: { on: this.#model.meteors.on, strength: this.#model.meteors.strength, ...this.#model.meteors.drawn },
      bodyLabel: { on: this.#model.bodyLabel.settings !== null, text: this.#model.bodyLabel.text, ...this.#model.bodyLabel.drawn },
      sky: this.#sky?.stats ?? { on: false, loaded: false, names: 0, figures: 0, picked: null, pick: null, hover: null, constellations: 0, culture: "iau", renders: 0, lang: "", stars: [] },
      followModel: this.#model.followModel,
      tiles: this.#model.tiles?.stats ?? { ready: false, level: null, held: 0, shown: 0, loading: 0, failed: 0, requested: 0, heldBytes: 0, refused: 0, used: {}, finer: null, fading: false, ahead: { requested: 0, ready: 0 } },
      places: { ...(this.#placeLayer?.stats ?? { places: 0, hidden: 0, shown: 0, labels: 0, renders: 0, rings: 0, satelliteNames: 0, marks: 0, groups: 0, sprites: 0, dots: 0, omitted: 0 }) },
      hereCity: this.#here?.stats ?? { on: false, maxKm: 0, loaded: false, pending: false },
      cityNames: this.#cities?.stats ?? { on: false, max: 0, radius: 0, tiers: [], cities: 0, names: 0, renders: 0 },
      borders: { ...this.#model.borders.stats, shown: { ...this.#model.borders.stats.shown }, loaded: [...this.#model.borders.stats.loaded] },
      grid: { ...this.#model.grid.stats },
      beam: { ...this.#model.beam.stats },
      route: { ...this.#model.route.stats },
      countryNames: this.#countries?.stats ?? { on: false, max: 0, countries: 0, names: 0, renders: 0, failed: false },
      regionNames: this.#regions?.stats ?? { on: false, max: 0, countries: 0, names: 0, renders: 0, failed: false },
      seaNames: this.#seas?.stats ?? { on: false, radius: 0, names: 0, renders: 0 },
      fly: {
        flying: this.#flight !== null,
        phase: this.#flight ? (this.#flight.phase === "across" || performance.now() < this.#flight.plan.across ? "across" : "down") : null,
        heightKm: this.#model.lookBase ? this.#heightKm() : null,
        ...this.#flyStats,
      },
    };
  }

  #satelliteStats(): SatelliteStats {
    const drawn = this.#model.satellites.drawn;
    let propagations = 0;
    let lastBatchMs = 0;
    let maxBatchMs = 0;
    for (const group of this.#model.satellites.groups.values()) {
      propagations += group.satellites.propagations;
      lastBatchMs = Math.max(lastBatchMs, group.satellites.timing.lastBatchMs);
      maxBatchMs = Math.max(maxBatchMs, group.satellites.timing.maxBatchMs);
    }
    let epochMs = 0;
    for (const group of this.#model.satellites.groups.values()) epochMs = Math.max(epochMs, group.satellites.newestEpochMs);
    return { groups: this.#model.satellites.groups.size, placed: drawn.placed, segments: drawn.segments, tooFast: drawn.tooFast, dotScale: drawn.dotScale, longestStreakPx: drawn.longestStreakPx, streakCapPx: drawn.streakCapPx, weight: drawn.weight, fade: drawn.fade, earthPx: drawn.earthPx, epochMs, propagations, lastBatchMs, maxBatchMs, updateMs: drawn.updateMs, maxUpdateMs: drawn.maxUpdateMs, averageUpdateMs: drawn.updates ? drawn.totalMs / drawn.updates : 0, updates: drawn.updates, selectedRing: drawn.selectedRing, hoverPath: drawn.hoverPath, hoverOpacity: drawn.hoverOpacity, selectedOpacity: drawn.selectedOpacity, orbitLines: drawn.orbitLines, estimated: drawn.estimated, trailPoints: drawn.trailPoints, trailBuilds: drawn.trailBuilds };
  }

  // --- the game clock ----------------------------------------------------------------------------------------------------------------------------
  #readSpeed(): number {
    const raw = this.getAttribute("speed");
    const value = raw === null || raw === "" ? 1 : Number(raw);
    return Number.isFinite(value) ? value : 1;
  }

  /** Is anything shown that moves faster than the Earth turns: a group of satellites, including above the interpolation limit where they are drawn as streaks? */
  #satellitesMoving(): boolean {
    for (const [name, group] of this.#model.satellites.groups) if (satelliteEmphasis(name, group.visible, this.#model.satellites.focus).drawn && group.satellites.count > 0) return true;
    return false;
  }

  /** The fastest a satellite shown moves, in Earth radii for each second of game time: the fastest the groups report between their two SGP4 moments, or, before they have any (and above the interpolation limit, where they do not), a low orbit's. */
  #satelliteRate(): number {
    let most = 0;
    for (const [name, group] of this.#model.satellites.groups) if (satelliteEmphasis(name, group.visible, this.#model.satellites.focus).drawn) most = Math.max(most, group.satellites.fastest);
    return most > 0 && Math.abs(this.#speed) <= SMOOTH_UP_TO ? most : SATELLITE_RATE * RAD;
  }

  /**
   * While time runs, draw each time the fastest thing in the picture has moved half a pixel: the Earth's turn at this zoom, a satellite dot (the fastest of the groups shown, from the places they hold for the interpolation), the ridden craft and the camera in a ride.
   * At most `smooth-fps` a second (15), half as many on a small device or a low battery, and at least once a second while a satellite or a ride moves; real time with only the Earth turning waits up to a minute. A reader who prefers reduced motion gets one a second at most.
   * Faster than 60 times real time it is a frame for each pixel, up to 30 a second.
   */
  #schedule(): void {
    clearTimeout(this.#timer);
    this.#timer = undefined;
    if (!this.isConnected || this.#speed === 0) return;
    const satellites = this.#satellitesMoving();
    const riding = this.#model.ride !== null;
    const speed = Math.abs(this.#speed);
    const radius = this.#model.drawn?.radiusPx ?? 200;
    const pixelsPerSecond = Math.max(EARTH_RATE * RAD * speed * radius, satellites ? this.#satelliteRate() * speed * radius : 0, this.#model.rideMotion * speed);
    const nav = navigator as Navigator & { deviceMemory?: number };
    const cap = smoothCap(this.smoothFps, this.#lowBattery || smallDevice({ deviceMemory: nav.deviceMemory, hardwareConcurrency: nav.hardwareConcurrency }));
    // a reader who prefers reduced motion gets one a second while satellites or a ride move or the clock is at real time; a clock the reader set running faster over a bare Earth is theirs to ask for (as before)
    const perSecond = framesPerSecond({ pixelsPerSecond, speed: this.#speed, cap, reduced: prefersLessMotion() && (satellites || riding || speed <= 1), always: satellites || riding });
    // a hidden tab is not drawn: it is looked at once a second, as the browser would have it anyway
    const wait = Math.max(waitFor(perSecond, REAL_TIME_TICK_MS), document.visibilityState === "hidden" ? 1000 : 0);
    this.#pace = { pixelsPerSecond, perSecond, cap, waitMs: wait };
    this.#timer = setTimeout(this.#tick, wait);
  }

  /** Bring the moment shown up to `now` (the page's own clock, in milliseconds) at the speed it has run at. */
  #advance(now: number): void {
    if (this.#speed === 1 && this.#mode === "now") this.#model.time = Date.now();
    else this.#model.time += (now - this.#last) * this.#speed;
    this.#last = now;
  }

  /** Tell the page the moment shown: at most four times a second while time runs (`running`, and not from a hidden tab), and once, at once, when it holds. */
  #announce(running: boolean): void {
    const now = performance.now();
    if (running && (now - this.#announced < TIME_EVENT_MS || document.visibilityState === "hidden")) return;
    this.#announced = running ? now : -Infinity;
    this.dispatchEvent(new CustomEvent("chikyu-timechange", { detail: { time: this.#model.time, running } }));
  }

  #tick = (): void => {
    this.#advance(performance.now());
    this.#gate?.request();
    this.#schedule();
    this.dispatchEvent(new CustomEvent("chikyu-time", { detail: { time: this.#model.time } }));
    this.#announce(this.#speed !== 0);
  };

  // --- labels --------------------------------------------------------------------------------------------------------------------------------------
  #placeLabels(places: Record<BodyName, BodyPlace | null>): void {
    this.#places = places;
    const box = this.#labelBox;
    if (!box) return;
    for (const name of BODY_NAMES) {
      let label = this.#pool.get(name);
      const at = places[name];
      if (!label) {
        if (!at) continue;
        const button = box.ownerDocument.createElement("button");
        button.type = "button";
        button.className = "sp-label";
        button.dataset["body"] = name;
        this.#nameLabel(button, name);
        box.append(button);
        this.#pool.set(name, button);
        label = button;
      }
      if (!at) {
        if (!label.hidden) label.hidden = true;
        continue;
      }
      if (label.hidden) label.hidden = false;
      label.style.transform = `translate(${Math.round(at.x + Math.max(4, Math.min(at.r, 40)))}px,${Math.round(at.y - 8)}px)`;
    }
  }

  #placeChosen(place: { x: number; y: number } | null): void {
    const box = this.#labelBox;
    if (!box) return;
    if (!place) {
      if (this.#chosenLabel) this.#chosenLabel.hidden = true;
      return;
    }
    const chosen = this.#model.satellites.selected;
    const name = chosen ? this.satelliteInfo(chosen)?.name : undefined;
    if (!this.#chosenLabel) {
      this.#chosenLabel = box.ownerDocument.createElement("div");
      this.#chosenLabel.className = "sp-sat";
      box.append(this.#chosenLabel);
    }
    if (this.#chosenLabel.textContent !== (name ?? "")) this.#chosenLabel.textContent = name ?? "";
    this.#chosenLabel.hidden = !name;
    this.#chosenLabel.style.transform = `translate(${Math.round(place.x + 10)}px,${Math.round(place.y - 8)}px)`;
  }

  #nameLabel(button: HTMLElement, name: BodyName): void {
    const text = this.#names[name] ?? name;
    button.textContent = text;
    button.setAttribute("aria-label", `${text}: ${this.#hint}`);
  }

  // A body is chosen by pressing on it or on its name (and by Tab and Enter on the name); a drag that turns the view is not a choice.
  #downX = 0;
  #downY = 0;
  #down = (event: PointerEvent): void => {
    if (event.button !== 0) return;
    this.#downX = event.clientX;
    this.#downY = event.clientY;
    window.addEventListener("pointerup", this.#up, { capture: true, once: true });
  };
  #up = (event: PointerEvent): void => {
    if (Math.hypot(event.clientX - this.#downX, event.clientY - this.#downY) > 6) return;
    const rect = this.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    // one press, one meaning: the paths decide first, since which of a dot and a path wins depends on `path-priority` (a dot wins in the default, and the paths say so by answering no)
    if (this.#pathControls?.press(x, y, pointerOf(event))) {
      claimPress(event);
      return;
    }
    const satellite = this.#model.pick?.(x, y, 12);
    if (satellite) {
      claimPress(event);
      this.dispatchEvent(new CustomEvent("chikyu-satellite-click", { detail: { ...satellite, info: this.satelliteInfo(satellite), ...this.#estimateOf(satellite) }, bubbles: true, composed: true }));
      return;
    }
    const place = this.#placeLayer?.pick(x, y);
    if (place) {
      claimPress(event);
      this.dispatchEvent(new CustomEvent("chikyu-place-click", { detail: placeClick(place, x, y), bubbles: true, composed: true }));
    }
    if (!this.#places) return;
    let best: BodyName | undefined;
    let bestD = Infinity;
    for (const name of BODY_NAMES) {
      const at = this.#places[name];
      if (!at) continue;
      const d = Math.hypot(x - at.x, y - at.y);
      if (d <= Math.max(at.r, 14) && d < bestD) {
        best = name;
        bestD = d;
      }
    }
    if (best) this.dispatchEvent(new CustomEvent("chikyu-body-click", { detail: this.bodyInfo(best), bubbles: true, composed: true }));
  };
  #labelClick = (event: Event): void => {
    const name = (event.target as HTMLElement | null)?.dataset?.["body"] as BodyName | undefined;
    if (name) this.dispatchEvent(new CustomEvent("chikyu-body-click", { detail: this.bodyInfo(name), bubbles: true, composed: true }));
  };
  #labelFocus = (event: Event): void => {
    const name = (event.target as HTMLElement | null)?.dataset?.["body"] as BodyName | undefined;
    if (name) this.dispatchEvent(new CustomEvent("chikyu-body-focus", { detail: this.bodyInfo(name), bubbles: true, composed: true }));
  };

  // --- the rest --------------------------------------------------------------------------------------------------------------------------------------
  #textureBase(): string {
    const given = this.getAttribute("texture-base");
    const base = given ?? new URL("../textures/", String(import.meta.url)).href;
    return base.endsWith("/") ? base : `${base}/`;
  }

  #textureCap(): number {
    const given = Number(this.getAttribute("max-texture"));
    const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
    const cap = Number.isFinite(given) && given > 0 ? Math.min(given, MAX_TEXTURE) : MAX_TEXTURE;
    return memory !== undefined && memory <= 2 ? Math.min(cap, 2048) : cap;
  }

  #lost = (): void => this.#set("lost");
  #restored = (): void => this.#set("live");

  #set(state: SpaceState): void {
    if (this.#state === state) return;
    this.#state = state;
    this.dataset["state"] = state;
  }

  #fail(reason: string): void {
    this.#set("unavailable");
    this.dispatchEvent(new CustomEvent("chikyu-unavailable", { detail: { reason } }));
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "chikyu-space": ChikyuSpace;
  }
}

if (typeof customElements !== "undefined" && !customElements.get("chikyu-space")) {
  customElements.define("chikyu-space", ChikyuSpace);
}
