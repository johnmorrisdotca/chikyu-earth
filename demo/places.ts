// The demo's own places, to show markers: city centres and stadiums, as longitude and latitude to two decimals. Coordinates are facts, taken from Wikidata (CC0);
// the package ships none of them.
import { type MarkerInput, spreadMarkers } from "../src/markers/index.ts";

const cities: [string, number, number][] = [
  ["Tokyo", 139.69, 35.69],
  ["Toronto", -79.38, 43.65],
  ["London", -0.13, 51.51],
  ["Paris", 2.35, 48.86],
  ["New York", -74.01, 40.71],
  ["Los Angeles", -118.24, 34.05],
  ["Mexico City", -99.13, 19.43],
  ["São Paulo", -46.63, -23.55],
  ["Buenos Aires", -58.38, -34.6],
  ["Cairo", 31.24, 30.04],
  ["Lagos", 3.38, 6.52],
  ["Nairobi", 36.82, -1.29],
  ["Cape Town", 18.42, -33.92],
  ["Moscow", 37.62, 55.76],
  ["Istanbul", 28.98, 41.01],
  ["Mumbai", 72.88, 19.08],
  ["Beijing", 116.41, 39.9],
  ["Seoul", 126.98, 37.57],
  ["Singapore", 103.82, 1.35],
  ["Sydney", 151.21, -33.87],
  ["Vancouver", -123.12, 49.28],
  ["Reykjavik", -21.94, 64.15],
];

const stadiums: [string, number, number][] = [
  ["Wembley Stadium", -0.28, 51.56],
  ["Camp Nou", 2.12, 41.38],
  ["Allianz Arena", 11.62, 48.22],
  ["Maracanã", -43.23, -22.91],
  ["Estadio Azteca", -99.15, 19.3],
  ["Yankee Stadium", -73.93, 40.83],
  ["Rogers Centre", -79.39, 43.64],
  ["Japan National Stadium", 139.71, 35.68],
  ["Melbourne Cricket Ground", 144.98, -37.82],
  ["Narendra Modi Stadium", 72.6, 23.09],
];

export const PLACES: MarkerInput[] = [
  ...cities.map(([name, lon, lat], i): MarkerInput => ({ id: `city:${name}`, lon, lat, label: name, group: "Cities", color: "#6cd0ff", priority: 30 - i, description: `${name}, a city` })),
  ...stadiums.map(([name, lon, lat], i): MarkerInput => ({ id: `stadium:${name}`, lon, lat, label: name, group: "Stadiums", color: "#ffb454", icon: "diamond", size: 9, priority: 10 - i, description: `${name}, a stadium` })),
];

/** The places of a group a reader asks for, the greatest first, in the page's language: chizu's airports, harbours, volcanoes or bridges, or uchusen-rockets' launch sites. Loaded only then. */
export async function portPlaces(group: string, ja: boolean): Promise<{ places: MarkerInput[]; credit: string }> {
  if (group === "Launches") return launchPlaces(ja);
  if (group === "Volcanoes" || group === "Bridges") return sights(group, ja);
  const airports = group === "Airports";
  const [ports, credit] = airports
    ? await import("@johnmorrisdotca/chizu/airports").then((m) => [m.AIRPORTS, m.AIRPORTS_CREDIT] as const)
    : await import("@johnmorrisdotca/chizu/harbours").then((m) => [m.HARBOURS, m.HARBOURS_CREDIT] as const);
  const places = ports.map((port, i): MarkerInput => {
    const name = (ja && port.name.ja) || port.name.en;
    return {
      id: `${port.kind}:${port.id}`, lon: port.lon, lat: port.lat, label: port.code ?? name, description: port.code ? `${name} (${port.code})` : name, group,
      color: airports ? "#d9b3ff" : "#5fe3b0", icon: airports ? "ring" : "square", size: port.tier === 1 ? 8 : 6, priority: -1 - i, data: "port",
    };
  });
  return { places: spreadMarkers(places), credit: ja ? credit.ja : credit.en };
}

/** The volcanoes with their height, or the bridges with their span and length, the best known first. */
async function sights(group: "Volcanoes" | "Bridges", ja: boolean): Promise<{ places: MarkerInput[]; credit: string }> {
  const volcanoes = group === "Volcanoes";
  const [list, credit] = volcanoes
    ? await import("@johnmorrisdotca/chizu/volcanoes").then((m) => [m.VOLCANOES, m.VOLCANOES_CREDIT] as const)
    : await import("@johnmorrisdotca/chizu/bridges").then((m) => [m.BRIDGES, m.BRIDGES_CREDIT] as const);
  const metres = (n: number): string => `${n.toLocaleString(ja ? "ja" : "en")} m`;
  const places = list.map((one, i): MarkerInput => {
    const name = (ja && one.name.ja) || one.name.en;
    const { elevation, span, length } = one;
    const said = [
      volcanoes && (ja ? "火山" : "volcano"),
      elevation !== undefined && (elevation < 0 ? (ja ? `山頂は海面下 ${metres(-elevation)}` : `its top ${metres(-elevation)} under the sea`) : ja ? `標高 ${metres(elevation)}` : metres(elevation)),
      span !== undefined && (ja ? `最大スパン ${metres(span)}` : `longest span ${metres(span)}`),
      length !== undefined && (ja ? `全長 ${metres(length)}` : `${metres(length)} long`),
    ].filter(Boolean).join(ja ? "、" : ", ");
    return {
      id: `${one.kind}:${one.id}`, lon: one.lon, lat: one.lat, label: name, description: said ? (ja ? `${name}（${said}）` : `${name} (${said})`) : name, group,
      color: volcanoes ? "#ff8f5a" : "#8fd3ff", icon: volcanoes ? "triangle" : "square", size: one.tier === 1 ? 9 : 7, priority: -1 - i, data: "port",
    };
  });
  return { places: spreadMarkers(places), credit: ja ? credit.ja : credit.en };
}

/** The launch sites, the busiest first, each with the launches made from it. */
async function launchPlaces(ja: boolean): Promise<{ places: MarkerInput[]; credit: string }> {
  const { sites, SITES_SOURCE } = await import("@johnmorrisdotca/uchusen-rockets/sites");
  const places = sites().map((site): MarkerInput => {
    const name = ja ? site.name.ja : site.name.en;
    const { launches } = site;
    const total = launches?.total ?? 0;
    const years = launches ? [launches.first, launches.last].map((day) => day.slice(0, 4)) : [];
    const span = years[0] === years[1] ? years[0] : ja ? `${years[0]}〜${years[1]}` : `${years[0]} to ${years[1]}`;
    const said = !launches ? (ja ? "軌道への打ち上げの記録なし" : "no orbital launches on record") : ja ? `軌道への打ち上げ ${total} 回、${span}年` : `${total} orbital ${total === 1 ? "launch" : "launches"}, ${span}`;
    return {
      id: `launch:${site.id}`, lon: site.lon, lat: site.lat, label: name, description: ja ? `${name}（${said}）` : `${name} (${said})`, group: "Launches",
      color: "#ff7b72", icon: "diamond", size: total >= 100 ? 9 : 7, priority: total / 1e4 - 1, data: "port",
    };
  });
  return { places: spreadMarkers(places), credit: `${ja ? "発射場" : "Launch sites"}: Wikidata (CC0). ${SITES_SOURCE.gcat.credit} (CC BY 4.0).` };
}

/** `n` made-up places spread over the Earth, for checking that thousands of markers stay cheap (`?places=5000`). */
export function crowd(n: number): MarkerInput[] {
  let seed = 12345;
  const random = (): number => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  return Array.from({ length: n }, (_, i) => ({
    id: `crowd:${i}`,
    lon: random() * 360 - 180,
    lat: (Math.asin(random() * 2 - 1) * 180) / Math.PI,
    label: `Place ${i}`,
    group: "Crowd",
    color: "#a5e075",
    size: 6,
  }));
}
