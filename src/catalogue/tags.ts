/**
 * A kind of satellite, orbit or place, with English and Japanese words a reader can search for.
 *
 * @example
 * ```ts
 * import { TAGS, type CatalogueTag } from "@johnmorrisdotca/chikyu-earth/catalogue";
 *
 * const tag: CatalogueTag | undefined = TAGS.find((one) => one.id === "telescope");
 * console.log(tag?.ja, tag?.reading);
 * ```
 */
export interface CatalogueTag {
  readonly id: string;
  readonly en: string;
  readonly ja: string;
  readonly reading: string;
  readonly parent?: string;
  readonly search: { readonly en: readonly string[]; readonly ja: readonly string[] };
}

/**
 * The tags used by the satellite catalogues and the country's outline data.
 *
 * @example
 * ```ts
 * import { TAGS } from "@johnmorrisdotca/chikyu-earth/catalogue";
 *
 * console.log(TAGS.find((tag) => tag.id === "geostationary-orbit")?.ja);
 * ```
 */
export const TAGS: readonly CatalogueTag[] = [
  { id: "payload", en: "Payload", ja: "人工衛星", reading: "じんこうえいせい",
    search: { en: ["payloads", "satellite", "satellites"], ja: ["衛星", "えいせい"] } },
  { id: "crewed-station", en: "Crewed station", ja: "宇宙ステーション", reading: "うちゅうすてーしょん", parent: "payload",
    search: { en: ["space station", "space stations", "crewed stations"], ja: ["有人宇宙ステーション", "ゆうじんうちゅうすてーしょん"] } },
  { id: "science", en: "Science", ja: "科学衛星", reading: "かがくえいせい", parent: "payload",
    search: { en: ["research satellite", "science satellites"], ja: ["研究用の衛星", "けんきゅうようのえいせい"] } },
  { id: "telescope", en: "Telescope", ja: "宇宙望遠鏡", reading: "うちゅうぼうえんきょう", parent: "science",
    search: { en: ["telescopes", "space telescope", "space telescopes", "robotic space telescope", "robotic space telescopes"], ja: ["望遠鏡", "ぼうえんきょう"] } },
  { id: "navigation", en: "Navigation", ja: "測位衛星", reading: "そくいえいせい", parent: "payload",
    search: { en: ["navigation satellite", "navigation satellites", "satellite navigation", "GNSS"], ja: ["位置を測る衛星", "いちをはかるえいせい"] } },
  { id: "communications", en: "Communications", ja: "通信衛星", reading: "つうしんえいせい", parent: "payload",
    search: { en: ["communication satellite", "communications satellite", "communications satellites", "radio satellite"], ja: ["通信", "つうしん"] } },
  { id: "weather", en: "Weather", ja: "気象衛星", reading: "きしょうえいせい", parent: "payload",
    search: { en: ["weather satellite", "weather satellites", "meteorological satellite"], ja: ["天気の衛星", "てんきのえいせい"] } },
  { id: "earth-observation", en: "Earth observation", ja: "地球観測", reading: "ちきゅうかんそく", parent: "payload",
    search: { en: ["Earth observation satellite", "Earth observation satellites", "remote sensing"], ja: ["地球観測衛星", "ちきゅうかんそくえいせい"] } },
  { id: "low-earth-orbit", en: "Low Earth orbit", ja: "地球低軌道", reading: "ちきゅうていきどう",
    search: { en: ["low Earth orbits", "low orbit", "LEO"], ja: ["低軌道", "ていきどう"] } },
  { id: "medium-earth-orbit", en: "Medium Earth orbit", ja: "地球中軌道", reading: "ちきゅうちゅうきどう",
    search: { en: ["medium Earth orbits", "medium orbit", "MEO"], ja: ["中軌道", "ちゅうきどう"] } },
  { id: "geosynchronous-orbit", en: "Geosynchronous orbit", ja: "地球同期軌道", reading: "ちきゅうどうききどう",
    search: { en: ["geosynchronous orbits", "synchronous Earth orbit"], ja: ["同期軌道", "どうききどう"] } },
  { id: "geostationary-orbit", en: "Geostationary orbit", ja: "静止軌道", reading: "せいしきどう", parent: "geosynchronous-orbit",
    search: { en: ["geostationary orbits", "geostationary", "GEO"], ja: ["静止衛星", "せいしえいせい"] } },
  { id: "highly-elliptical-orbit", en: "Highly elliptical orbit", ja: "細長いだ円軌道", reading: "ほそながいだえんきどう",
    search: { en: ["high elliptical orbit", "highly elliptical orbits", "HEO"], ja: ["細長い楕円軌道", "長いだ円軌道"] } },
  { id: "outer-low-orbit", en: "Outer edge of low orbit", ja: "低軌道の外縁", reading: "ていきどうのがいえん",
    search: { en: ["outer low orbit"], ja: ["低軌道の外側", "ていきどうのそとがわ"] } },
  { id: "far-orbit", en: "Far orbit", ja: "遠方の軌道", reading: "えんぽうのきどう",
    search: { en: ["far orbits", "distant orbit"], ja: ["遠い軌道", "とおいきどう"] } },
  { id: "rocket-body", en: "Rocket body", ja: "ロケット本体", reading: "ろけっとほんたい",
    search: { en: ["rocket bodies", "rocket stage", "R/B"], ja: ["ロケットの段", "ろけっとのだん"] } },
  { id: "debris", en: "Debris", ja: "宇宙ごみ", reading: "うちゅうごみ",
    search: { en: ["space debris", "space junk", "orbital debris"], ja: ["デブリ", "でぶり"] } },
  { id: "unknown-object", en: "Unknown object", ja: "種類不明", reading: "しゅるいふめい",
    search: { en: ["unknown kind", "unidentified object"], ja: ["種類がわからない", "しゅるいがわからない"] } },
  { id: "country-outline", en: "Country outline", ja: "国や地域の輪郭", reading: "くにやちいきのりんかく",
    search: { en: ["country outlines", "country map"], ja: ["国の形", "くにのかたち"] } },
  { id: "africa", en: "Africa", ja: "アフリカ", reading: "あふりか", parent: "country-outline",
    search: { en: ["African countries"], ja: ["アフリカの国", "あふりかのくに"] } },
  { id: "antarctica", en: "Antarctica", ja: "南極", reading: "なんきょく", parent: "country-outline",
    search: { en: ["Antarctic"], ja: ["南極大陸", "なんきょくたいりく"] } },
  { id: "asia", en: "Asia", ja: "アジア", reading: "あじあ", parent: "country-outline",
    search: { en: ["Asian countries"], ja: ["アジアの国", "あじあのくに"] } },
  { id: "europe", en: "Europe", ja: "ヨーロッパ", reading: "よーろっぱ", parent: "country-outline",
    search: { en: ["European countries"], ja: ["ヨーロッパの国", "よーろっぱのくに"] } },
  { id: "north-america", en: "North America", ja: "北アメリカ", reading: "きたあめりか", parent: "country-outline",
    search: { en: ["North American countries"], ja: ["北米", "ほくべい"] } },
  { id: "oceania", en: "Oceania", ja: "オセアニア", reading: "おせあにあ", parent: "country-outline",
    search: { en: ["Oceanian countries"], ja: ["オセアニアの国", "おせあにあのくに"] } },
  { id: "south-america", en: "South America", ja: "南アメリカ", reading: "みなみあめりか", parent: "country-outline",
    search: { en: ["South American countries"], ja: ["南米", "なんべい"] } },
];

const TAGS_BY_ID = new Map(TAGS.map((tag) => [tag.id, tag]));

export function expandTags(ids: readonly string[]): readonly string[] {
  const expanded = new Set<string>();
  for (const id of ids) {
    let next: string | undefined = id;
    while (next !== undefined && !expanded.has(next)) {
      expanded.add(next);
      next = TAGS_BY_ID.get(next)?.parent;
    }
  }
  return [...expanded].sort();
}
