import type { Mission } from "../src/satellites/index.ts";

export type MissionWords = (key: string, values?: Record<string, string | number>) => string;

/** The flight's facts and one description in the page's language. The facts template supplies the final stop. */
export function missionFacts(flight: Mission, say: MissionWords, day: (ms: number) => string): string {
  const ja = say("locale").startsWith("ja");
  let payload = ja ? flight.payloadJa : flight.payload;
  if (flight.hubble) payload = say(`hubble_${flight.hubble}`);
  if (flight.landing === null) payload = say("missionLost");
  return say("missionFact", {
    name: flight.name,
    orbiter: say(`orbiter_${flight.orbiter}`),
    launch: day(Date.parse(flight.launch)),
    landing: flight.landing ? day(Date.parse(flight.landing)) : "-",
    crew: flight.crew,
    payload: payload.trim().replace(/[.。]+$/, ""),
  });
}
