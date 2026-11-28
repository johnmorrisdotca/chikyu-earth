import { altitudeAtSolarHour } from "../src/sheets/daylight.ts";
import { TILT_DEGREES } from "../src/sheets/index.ts";

export const SEASON_CURVES = [
  { id: "june", label: "kd_sunJune", declination: TILT_DEGREES },
  { id: "equinox", label: "kd_bothEquinoxes", declination: 0 },
  { id: "december", label: "kd_sunDecember", declination: -TILT_DEGREES },
] as const;

export function sunPathSvg(latitude: number, horizon: string): string {
  const left = 62;
  const right = 423;
  const top = 13;
  const bottom = 177;
  const x = (hour: number): number => left + ((right - left) * hour) / 24;
  const y = (altitude: number): number => top + ((bottom - top) * (90 - altitude)) / 180;
  const heightLines = [90, 45, 0, -45, -90].map((altitude) => {
    const gy = y(altitude);
    const label = altitude < 0 ? `−${-altitude}` : String(altitude);
    const axis = altitude === 0 ? ' class="sun-horizon"' : "";
    const caption = altitude === 0 ? `<text class="sun-horizon-label" x="${left - 6}" y="${gy - 10}" text-anchor="end">${horizon}</text>` : "";
    return `<path${axis} d="M${left} ${gy}H${right}" />${caption}<text x="${left - 6}" y="${gy + 4}" text-anchor="end">${label}°</text>`;
  }).join("");
  const timeLines = [0, 6, 12, 18, 24].map((hour) =>
    `<path d="M${x(hour)} ${top}V${bottom}" /><text x="${x(hour)}" y="${bottom + 22}" text-anchor="middle">${hour}:00</text>`,
  ).join("");
  const paths = SEASON_CURVES.map(({ id, declination }) => {
    const points = Array.from({ length: 97 }, (_, index) => {
      const hour = index / 4;
      return `${x(hour).toFixed(1)} ${y(altitudeAtSolarHour(latitude, declination, hour)).toFixed(1)}`;
    });
    return `<path class="sun-${id}" d="M${points.join("L")}" />`;
  }).join("");
  return `<svg viewBox="0 0 450 208" aria-hidden="true" focusable="false"><rect class="sun-night" x="${left}" y="${y(0)}" width="${right - left}" height="${bottom - y(0)}" />
    <g class="sun-grid">${heightLines}${timeLines}</g><g class="sun-curves">${paths}</g></svg>`;
}
