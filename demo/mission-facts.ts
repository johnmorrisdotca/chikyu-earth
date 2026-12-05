import type { Mission } from "../src/satellites/index.ts";

export type MissionWords = (key: string, values?: Record<string, string | number>) => string;

/** The flight's facts and one description in the page's language. The facts template supplies the final stop. */
export function missionFacts(flight: Mission, say: MissionWords, day: (ms: number) => string): string {
  const ja = say("locale").startsWith("ja");
  let payload = ja ? flight.payloadJa : flight.payload;
  if (flight.hubble) payload = say(`hubble_${flight.hubble}`);
  if (flight.landing === null && flight.noradId === null) payload = say("missionLost");
  const end = flight.landing ?? flight.lastContact;
  return say(flight.landing === null ? "missionFactContact" : "missionFact", {
    name: flight.name,
    orbiter: say(`orbiter_${flight.orbiter}`),
    launch: day(Date.parse(flight.launch)),
    landing: end ? day(Date.parse(end)) : "-",
    crew: flight.crew,
    payload: payload.trim().replace(/[.。]+$/, ""),
  });
}
