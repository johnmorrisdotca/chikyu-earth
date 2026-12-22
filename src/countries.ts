// The country outlines: chizu's world-geo (Natural Earth 1:110m, WGS84 longitude and latitude) shaped for the globe.
// Names are chizu's own English and Japanese; the alpha-2 code is its two-letter code, null for the three places with none.
import WORLD_GEO from "@johnmorrisdotca/chizu/world-geo";
import type { FeatureCollection, Geometry } from "geojson";
import { findCatalogueTags } from "./catalogue/tag-search.ts";
import { expandTags } from "./catalogue/tags.ts";
import { foldKana } from "./satellites/kana.ts";
import type { CountryProps } from "./types.ts";

// Use the grouping supplied by Chizu's outline data, including its Antarctica record.
const REGION_TAGS = new Map([
  ["Africa", "africa"],
  ["Antarctica", "antarctica"],
  ["Asia", "asia"],
  ["Europe", "europe"],
  ["North America", "north-america"],
  ["Oceania", "oceania"],
  ["South America", "south-america"],
]);

/**
 * Every country the globe draws, as GeoJSON in longitude and latitude (177 features, Antarctica included), each with its English name, its Japanese name and its two-letter code.
 *
 * @example
 * ```ts
 * import { COUNTRIES } from "@johnmorrisdotca/chikyu-earth";
 *
 * const japan = COUNTRIES.features.find((feature) => feature.properties.alpha2 === "JP");
 * console.log(japan?.properties.name, japan?.properties.ja, COUNTRIES.features.length);
 * ```
 */
export const COUNTRIES: FeatureCollection<Geometry, CountryProps> = {
  type: "FeatureCollection",
  features: WORLD_GEO.features.map((feature) => ({
    type: "Feature",
    geometry: feature.geometry as Geometry,
    properties: {
      name: feature.properties.name,
      ja: feature.properties.nameJa || null,
      alpha2: feature.properties.code.length === 2 ? feature.properties.code : null,
      tags: expandTags([REGION_TAGS.get(feature.properties.group) ?? "country-outline"]),
    },
  })),
};

/**
 * Find outlines by a name in either language, a two-letter code or a geographic tag.
 *
 * @param text - The name, code or tag term.
 * @returns Matching outlines' properties, exact names and codes first.
 * @example
 * ```ts
 * import { findCountries } from "@johnmorrisdotca/chikyu-earth";
 *
 * console.log(findCountries("South American countries").map((country) => country.name));
 * ```
 */
export function findCountries(text: string): CountryProps[] {
  const wanted = foldKana(text).toLowerCase().trim();
  if (wanted === "") return [];
  const ids = new Set(findCatalogueTags(text).map((tag) => tag.id));
  const exact: CountryProps[] = [];
  const matches: CountryProps[] = [];
  const tagged: CountryProps[] = [];
  for (const { properties } of COUNTRIES.features) {
    const en = properties.name.toLowerCase();
    const ja = foldKana(properties.ja ?? "").toLowerCase();
    if (wanted === en || wanted === ja || wanted === properties.alpha2?.toLowerCase()) exact.push(properties);
    else if (en.includes(wanted) || ja.includes(wanted)) matches.push(properties);
    else if (properties.tags.some((id) => ids.has(id))) tagged.push(properties);
  }
  return [...exact, ...matches, ...tagged];
}
