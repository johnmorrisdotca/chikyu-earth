// The places of a 3D Earth: the list the page gave (`places`), the layer that draws them while the element is in the page, the keys that walk
// them and the city names of the `here` markers.
import { languageOf, tellError } from "../element-context.ts";
import { createHereCity, type HereCityHost } from "../markers/here-city-host.ts";
import { readHereCity } from "../markers/here-city.ts";
import { bindPlaceKeys, type PlaceKeys } from "../markers/place-keys.ts";
import { createPlaceLayer, placesLostNotice, readPlaceLook, type PlaceLayer } from "../markers/place-layer.ts";
import { readPlaceGroups, readPlaceLayers, readPlaces, type Place } from "../markers/places.ts";

/** `redraw` asks the element for another draw. */
export function createPlaceHost(element: HTMLElement, redraw: () => void) {
  let list: Place[] = [];
  let layer: PlaceLayer | undefined;
  let keys: PlaceKeys | undefined;
  let here: HereCityHost | undefined;
  /** Whether the page has been told that places in view were left undrawn. */
  const lost = { told: false };

  /** Hand the places to the layer, with a here marker's city name when one is known, and draw once. */
  const apply = (): void => {
    if (!layer) return;
    layer.set(here?.named(list) ?? list);
    keys?.sync(list.length);
    redraw();
  };

  return {
    /** `ownRole`: the element gave itself its role, so the keys may change it. */
    connect(root: ShadowRoot, ownRole: boolean): void {
      layer = createPlaceLayer(root.getElementById("places")!);
      here = createHereCity({
        language: () => languageOf(element),
        onChange: () => {
          if (element.isConnected) apply();
        },
        onError: tellError(element, "chikyu-here-city-unavailable"),
      });
      here.setLimit(readHereCity(element.getAttribute("here-city")));
      list = readPlaces(element.getAttribute("places"));
      layer.set(here.named(list));
      layer.look = readPlaceLook(element.getAttribute("places-look"));
      layer.grouping = readPlaceGroups(element.getAttribute("place-groups"));
      layer.layers = readPlaceLayers(element.getAttribute("place-layers"));
      keys = bindPlaceKeys(element, () => layer, () => root.getElementById("place-live"), () => languageOf(element), ownRole);
      keys.sync(list.length);
    },
    disconnect(): void {
      here?.dispose();
      here = undefined;
      keys?.stop();
      keys = undefined;
      layer?.dispose();
      layer = undefined;
    },
    attributeChanged(name: string, value: string | null): void {
      if (name === "places") {
        list = readPlaces(value);
        apply();
      } else if (name === "here-city") {
        here?.setLimit(readHereCity(value));
        apply();
      } else if (name === "places-look" && layer) {
        layer.look = readPlaceLook(value);
        redraw();
      } else if (name === "place-groups" && layer) {
        layer.grouping = readPlaceGroups(value);
        redraw();
      } else if (name === "place-layers" && layer) {
        layer.layers = readPlaceLayers(value);
        redraw();
      }
    },
    /** The language changed. */
    refresh(): void {
      here?.refresh();
    },
    /** The picture said whether it can draw the rings of the places that are not markers of their own. Without `Points` the places' layer draws them itself. */
    ringsDrawn(drawn: boolean): void {
      if (!layer || layer.ringsInPicture === drawn) return;
      layer.ringsInPicture = drawn;
      redraw();
    },
    /** Tell the page once when places in view had no room among the fallback circles. Missing `Points` alone leaves them drawn, so it says nothing. */
    noteLost(): void {
      const notice = placesLostNotice(lost, layer?.stats.omitted ?? 0);
      if (notice) element.dispatchEvent(new CustomEvent("chikyu-places-unavailable", { detail: notice }));
    },
    get list(): readonly Place[] {
      return list;
    },
    get layer(): PlaceLayer | undefined {
      return layer;
    },
    get hereStats(): HereCityHost["stats"] {
      return here?.stats ?? { on: false, maxKm: 0, loaded: false, pending: false };
    },
  };
}
