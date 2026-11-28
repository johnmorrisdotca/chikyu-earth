export const AURORA_URL = "https://services.swpc.noaa.gov/json/ovation_aurora_latest.json";
export const KP_URL = "https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json";
export const FORECAST_PAGE = "https://www.swpc.noaa.gov/products/aurora-30-minute-forecast";
export const AURORA_WIDTH = 360;
export const AURORA_HEIGHT = 181;

export interface AuroraInfo {
  observedAt: number;
  forecastAt: number;
  kp: number;
  kpAt: number;
}

export interface AuroraForecast extends AuroraInfo {
  /** Equirectangular RGBA pixels, with north in the first row and 180° west in the first column. */
  pixels: Uint8Array;
}

export type AuroraStatus = { state: "off" | "loading" | "unavailable" } | ({ state: "ready" } & AuroraInfo);

function timestamp(value: unknown): number {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z?$/.test(value)) throw new Error("Invalid NOAA timestamp");
  const result = Date.parse(value.endsWith("Z") ? value : `${value}Z`);
  if (!Number.isFinite(result)) throw new Error("Invalid NOAA timestamp");
  return result;
}

export function parseAuroraForecast(oval: unknown, index: unknown): AuroraForecast {
  if (typeof oval !== "object" || oval === null) throw new Error("Invalid NOAA aurora forecast");
  const forecast = oval as Record<string, unknown>;
  const observedAt = timestamp(forecast["Observation Time"]);
  const forecastAt = timestamp(forecast["Forecast Time"]);
  const cells = forecast["coordinates"];
  if (forecastAt < observedAt || !Array.isArray(cells) || cells.length === 0 || cells.length > AURORA_WIDTH * AURORA_HEIGHT) {
    throw new Error("Invalid NOAA aurora grid");
  }
  const pixels = new Uint8Array(AURORA_WIDTH * AURORA_HEIGHT * 4);
  for (const cell of cells) {
    if (!Array.isArray(cell) || cell.length !== 3) throw new Error("Invalid NOAA aurora cell");
    const [lon, lat, probability] = cell as [number, number, number];
    if (!Number.isInteger(lon) || lon < -180 || lon >= 360 || !Number.isInteger(lat) || lat < -90 || lat > 90 ||
        !Number.isFinite(probability) || probability < 0 || probability > 100) {
      throw new Error("Invalid NOAA aurora cell");
    }
    const column = (lon + 180) % AURORA_WIDTH;
    const offset = ((90 - lat) * AURORA_WIDTH + column) * 4;
    if (pixels[offset + 3]) throw new Error("Duplicate NOAA aurora cell");
    pixels[offset] = Math.round((255 * probability) / 100);
    pixels[offset + 3] = 255;
  }

  if (!Array.isArray(index) || index.length === 0) throw new Error("Invalid NOAA planetary Kp");
  let kp = 0;
  let kpAt = -Infinity;
  for (const sample of index) {
    const row = sample as { time_tag?: unknown; Kp?: unknown } | null;
    const time = timestamp(row?.time_tag);
    const value = row?.Kp;
    if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 9) throw new Error("Invalid NOAA planetary Kp");
    if (time >= kpAt) {
      kp = value;
      kpAt = time;
    }
  }
  return { observedAt, forecastAt, kp, kpAt, pixels };
}

export async function fetchAuroraForecast(signal: AbortSignal): Promise<AuroraForecast> {
  const json = async (url: string): Promise<unknown> => {
    const response = await fetch(url, { signal, credentials: "omit", referrerPolicy: "no-referrer" });
    if (!response.ok) throw new Error("NOAA forecast request failed");
    return response.json() as Promise<unknown>;
  };
  const [oval, kp] = await Promise.all([json(AURORA_URL), json(KP_URL)]);
  return parseAuroraForecast(oval, kp);
}
