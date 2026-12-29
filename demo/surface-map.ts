import { wrapLongitude } from "../src/flat/geometry.ts";

export function heightSample(lon: number, lat: number, level: number): { key: string; offset: number } {
  const width = 1024 * 2 ** level;
  const x = Math.min(width - 1, Math.floor(((wrapLongitude(lon) + 180) / 360) * width));
  const y = Math.min(width / 2 - 1, Math.floor(((90 - lat) / 180) * (width / 2)));
  const key = `${level}/${Math.floor(x / 512)}/${Math.floor(y / 512)}`;
  return { key, offset: 2 * ((y % 512) * 512 + (x % 512)) };
}

export function metres(bytes: ArrayBuffer, offset: number): number | null {
  if (bytes.byteLength !== 512 * 512 * 2) throw new RangeError("Incomplete elevation tile");
  const value = new DataView(bytes).getInt16(offset, true);
  return value === -32768 ? null : value;
}

export function recentDay(day: unknown, now: number): string | null {
  if (typeof day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  const date = Date.parse(day);
  if (!Number.isFinite(date) || new Date(date).toISOString().slice(0, 10) !== day) return null;
  return date <= now && now - date < 48 * 3600_000 ? day : null;
}
