// The names written over a 3D Earth (cities, countries, regions, seas, stars and constellations): their layers while the element is in the
// page, the looks and picks the page set, which stay when it is not, and the order they are laid out in, each clear of the ones before.
import { BORDER_REGIONS_RADIUS } from "../borders/lines.ts";
import type { BorderState } from "../borders/layer.ts";
import { CITY_NAMES_ATTRIBUTES, createCityHost, type CityHost, type CityNamesStyle } from "../cities/host.ts";
import { keepOutBoxes, readKeepOut, type KeepOut, type NameBox } from "../cities/keep-out.ts";
import { COUNTRY_NAMES_ATTRIBUTES, type CountryFrame } from "../country-names/geometry.ts";
import { createCountryHost, type CountryHost, type CountryNamesStats, type CountryNamesStyle } from "../country-names/host.ts";
import { languageOf, tellError } from "../element-context.ts";
import type { PlaceLayer } from "../markers/place-layer.ts";
import { REGION_LAYER, REGION_NAMES_ATTRIBUTES, regionShapes } from "../region-names/host.ts";
import { SEA_NAMES_ATTRIBUTES } from "../sea-names/geometry.ts";
import { createSeaHost, type SeaHost, type SeaNamesStats } from "../sea-names/host.ts";
import { createSkyHost, SKY_ATTRIBUTES, type SkyHost } from "../sky/host.ts";
import type { SkyKeepClear } from "../sky/keep-clear.ts";
import type { SkyLabelStyle } from "../sky/style.ts";
import { loadMicromaJP } from "./body-label.ts";

export interface NameLayersOptions {
  /** The places' layer, while there is one. */
  places(): PlaceLayer | undefined;
  /** What every name keeps off besides the layers here: the bodies' names and the compass, or the markers over the Earth. */
  taken(): readonly NameBox[];
  /** The part of `taken` the cities' and the places' late names keep off (all of it when not given): they are written beside their own dots, which a marker may sit on. */
  takenNames?(): readonly NameBox[];
  /** The stars' names keep off nothing until the Earth's place in the picture is known. */
  skyWaitsForFrame?: boolean;
}

export function createNameLayers(element: HTMLElement, options: NameLayersOptions) {
  const attribute = (name: string): string | null => element.getAttribute(name);
  const language = (): "en" | "ja" => languageOf(element);
  let sky: SkyHost | undefined;
  let cities: CityHost | undefined;
  let countries: CountryHost | undefined;
  let regions: CountryHost | undefined;
  let seas: SeaHost | undefined;
  let regionsOn: () => boolean = () => false;
  let skyStyle: Partial<SkyLabelStyle> = {};
  let citiesStyle: CityNamesStyle = {};
  let countriesStyle: CountryNamesStyle = {};
  let pick: string | null = null;
  let keepClear: SkyKeepClear[] = [];
  let keepOut: KeepOut[] = [];
  let outBoxes: NameBox[] = [];
  /** The frame the names were last laid out on. */
  let frame: CountryFrame | null = null;
  // refilled at each layout, not made again
  const beforeCities: NameBox[] = [];
  const beforeSky: NameBox[] = [];

  const placeBoxes = (): readonly NameBox[] => options.places()?.boxes ?? [];
  const boxesBeforeCities = (): readonly NameBox[] => {
    beforeCities.length = 0;
    beforeCities.push(...(options.takenNames ?? options.taken)(), ...(options.places()?.earlyBoxes ?? []));
    return beforeCities;
  };
  const boxesBeforeSky = (): readonly NameBox[] => {
    beforeSky.length = 0;
    if (!frame && options.skyWaitsForFrame) return beforeSky;
    beforeSky.push(...options.taken(), ...placeBoxes(), ...(cities?.boxes ?? []), ...(seas?.boxes ?? []));
    return beforeSky;
  };

  // a city that was placed first keeps the space
  const seaFrame = (): void => {
    if (!seas) return;
    seas.frame(frame, seas.stats.on && frame ? [...options.taken(), ...placeBoxes(), ...(cities?.boxes ?? []), ...outBoxes] : []);
  };
  const countryFrame = (): void => {
    if (!countries) return;
    countries.frame(frame, countries.stats.on && frame ? [...options.taken(), ...placeBoxes(), ...(cities?.boxes ?? []), ...(seas?.boxes ?? []), ...outBoxes] : []);
  };
  const regionFrame = (): void => {
    if (!regions) return;
    // the regions are showing when they are switched on and the Earth is large enough: read here, not from what the last draw reported, which the layer sets after the names are laid out
    const shown = frame && regionsOn() && frame.radius >= BORDER_REGIONS_RADIUS ? frame : null;
    regions.frame(shown, regions.stats.on && shown ? [...options.taken(), ...placeBoxes(), ...(cities?.boxes ?? []), ...(seas?.boxes ?? []), ...(countries?.boxes ?? []), ...outBoxes] : []);
  };

  /**
   * Lays the names that come after the places and the markers out on the last frame, in the order of the layers. `withCities` says whether the
   * cities are laid out again (a new frame), or only what follows them (they told that they changed); `withSky` whether the stars' names are, which a draw does itself.
   */
  const relayout = (withCities: boolean, withSky: boolean): void => {
    if (withCities) cities?.frame(frame, boxesBeforeCities());
    options.places()?.late(() => [...(options.takenNames ?? options.taken)(), ...(cities?.boxes ?? [])]);
    seaFrame();
    countryFrame();
    regionFrame();
    if (withSky) sky?.relayout();
  };

  return {
    /** Before the places' own listeners are put on the element, so that the sky's are heard first. */
    connectSky(root: ShadowRoot): void {
      sky = createSkyHost({ root, attribute, language, onError: tellError(element, "chikyu-sky-unavailable"), loadFont: loadMicromaJP, taken: boxesBeforeSky });
      sky.setStyle(skyStyle);
      sky.setKeepClear(keepClear);
      if (pick !== null) sky.pick(pick);
    },
    connect(root: ShadowRoot, borders: BorderState): void {
      cities = createCityHost({ root, attribute, language, onError: tellError(element, "chikyu-city-names-unavailable"), onLayout: () => relayout(false, true) });
      cities.setStyle(citiesStyle);
      if (keepOut.length > 0) cities.setKeepOut(keepOut);
      countries = createCountryHost({ root, attribute, language, onError: tellError(element, "chikyu-country-names-unavailable") });
      countries.setStyle(countriesStyle);
      regions = createCountryHost({ root, attribute, language, onError: () => undefined, layer: REGION_LAYER });
      borders.onRegions = (_code, shapes) => regions?.add(regionShapes(shapes));
      regionsOn = () => borders.regions;
      seas = createSeaHost({ root, attribute, language });
    },
    disconnect(): void {
      if (sky?.stats.loaded) pick = sky.picked;
      sky?.dispose();
      sky = undefined;
      cities?.dispose();
      cities = undefined;
      countries?.dispose();
      countries = undefined;
      regions?.dispose();
      regions = undefined;
      seas?.dispose();
      seas = undefined;
    },
    /** The language changed. */
    refresh(): void {
      sky?.refresh();
      cities?.refresh();
      seas?.refresh();
      countries?.refresh();
      regions?.refresh();
    },
    attributeChanged(name: string): void {
      if ((SKY_ATTRIBUTES as readonly string[]).includes(name)) sky?.refresh();
      else if ((CITY_NAMES_ATTRIBUTES as readonly string[]).includes(name)) cities?.refresh();
      else if ((SEA_NAMES_ATTRIBUTES as readonly string[]).includes(name)) {
        seas?.refresh();
        seaFrame();
        countryFrame();
        regionFrame();
      } else if ((COUNTRY_NAMES_ATTRIBUTES as readonly string[]).includes(name)) countries?.refresh();
      else if ((REGION_NAMES_ATTRIBUTES as readonly string[]).includes(name)) {
        regions?.refresh();
        regionFrame();
      }
    },
    /** A draw: where the Earth is in the picture, or `null` while none is shown. */
    frame(next: CountryFrame | null): void {
      frame = next;
      relayout(true, false);
    },
    relayout,
    get sky(): SkyHost | undefined {
      return sky;
    },
    get skyStyle(): Partial<SkyLabelStyle> {
      return { ...skyStyle };
    },
    set skyStyle(value: Partial<SkyLabelStyle>) {
      skyStyle = { ...value };
      sky?.setStyle(skyStyle);
    },
    get pick(): string | null {
      return sky ? sky.picked : pick;
    },
    set pick(value: string | null) {
      pick = value;
      sky?.pick(value);
    },
    get keepClear(): SkyKeepClear[] {
      return [...keepClear];
    },
    set keepClear(value: readonly SkyKeepClear[] | null) {
      keepClear = value ? [...value] : [];
      sky?.setKeepClear(keepClear);
    },
    get keepOut(): KeepOut[] {
      return keepOut.map((one) => ({ ...one }));
    },
    set keepOut(value: readonly KeepOut[] | null) {
      keepOut = readKeepOut(value);
      outBoxes = keepOutBoxes(keepOut);
      cities?.setKeepOut(keepOut);
    },
    get keepOutBoxes(): readonly NameBox[] {
      return outBoxes;
    },
    get citiesStyle(): CityNamesStyle {
      return { ...citiesStyle };
    },
    set citiesStyle(value: CityNamesStyle) {
      citiesStyle = { ...value };
      cities?.setStyle(citiesStyle);
    },
    get countriesStyle(): CountryNamesStyle {
      return { ...countriesStyle };
    },
    set countriesStyle(value: CountryNamesStyle) {
      countriesStyle = { ...value };
      countries?.setStyle(countriesStyle);
    },
    get stats(): { sky: SkyHost["stats"]; cityNames: CityHost["stats"]; countryNames: CountryNamesStats; regionNames: CountryNamesStats; seaNames: SeaNamesStats } {
      return {
        sky: sky?.stats ?? { on: false, loaded: false, names: 0, figures: 0, picked: null, pick: null, hover: null, constellations: 0, culture: "iau", renders: 0, lang: "", stars: [] },
        cityNames: cities?.stats ?? { on: false, max: 0, radius: 0, tiers: [], cities: 0, names: 0, renders: 0 },
        countryNames: countries?.stats ?? { on: false, max: 0, countries: 0, names: 0, renders: 0, failed: false },
        regionNames: regions?.stats ?? { on: false, max: 0, countries: 0, names: 0, renders: 0, failed: false },
        seaNames: seas?.stats ?? { on: false, radius: 0, names: 0, renders: 0 },
      };
    },
  };
}
