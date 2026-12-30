// The landmarks of Tatemono Towers on the realistic Earth, much larger than life. Loaded only when a reader asks for them.
import { boundsOf, LANDMARKS, meshOf } from "@johnmorrisdotca/tatemono-towers";
import { objectOf, surroundings } from "@johnmorrisdotca/tatemono-towers/three";
import { attachStanding, type Standing, type StandingElement } from "../src/standing/index.ts";

export interface LandmarkPlace {
  id: string;
  name: { en: string; ja: string };
  lon: number;
  lat: number;
}

/** Those that are one real place, tallest first: where two stand in one city, the taller is drawn from afar. */
const REAL = LANDMARKS.flatMap((one) => (one.at ? [{ ...one, at: one.at }] : [])).reverse();
export const LANDMARK_PLACES: LandmarkPlace[] = REAL.map(({ id, name, at }) => ({ id, name, ...at }));

/** The tallest is drawn this tall, and none wider than this, or than the last if it is long, such as a bridge: in Earth radii. */
const TALLEST = 0.3;
const WIDEST = 0.13;
const LONGEST = 0.32;

/** Stands them on the Earth one after another, so that the page answers while they are built. `signal` stops it and takes them away. */
export async function standLandmarks(earth: StandingElement, signal: AbortSignal): Promise<Standing> {
  const environment = surroundings();
  const standing = attachStanding(earth, { apartPixels: 15, environment });
  signal.addEventListener("abort", () => {
    standing.detach();
    environment.dispose();
  });
  const most = REAL[0]!.height;
  for (const { id, height, at } of REAL) {
    await new Promise((next) => setTimeout(next, 0));
    if (signal.aborted) break;
    const { min, max } = boundsOf(meshOf(id, "light"));
    const wide = Math.max(max[0] - min[0], max[2] - min[2]);
    // the differences are drawn smaller than they are, or the Leaning Tower of Pisa would be a speck beside the Burj Khalifa
    const drawn = Math.min(TALLEST * (height / most) ** 0.4, ((wide > 3 * height ? LONGEST : WIDEST) * height) / wide);
    standing.add({ id, ...at, height: drawn, tall: height, wide, object: () => objectOf(id, "light") });
  }
  return standing;
}
