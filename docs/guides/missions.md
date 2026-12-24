---
title: Space Shuttle flights and the Hubble visits
section: how-to
order: 9
description: Every Space Shuttle flight from STS-1 to STS-135 with NASA's facts, and where the orbiter (and the Hubble Space Telescope) was at any moment of a flight, calculated from the element sets Space-Track recorded at the time.
---

The `satellites` entry has all 135 Space Shuttle flights, from STS-1 (12 April 1981) to STS-135 (8 July 2011), with the orbiter, liftoff and landing times in UTC, the crew NASA's page lists and a short description of the main payload (English and Japanese). The facts come from NASA's mission pages (public domain, read on 2026-11-08). The flights that deployed or serviced the Hubble Space Telescope (STS-31, STS-61, STS-82, STS-103, STS-109 and STS-125) are marked with `hubble`. The orbiter's position during a flight is calculated with the same SGP4 as for other satellites, from the element sets Space-Track recorded while the orbiter was in orbit.

In the demo's Space view, choose a flight and move through it with the time slider. Use Hour or Minute for finer steps, the arrow keys to step, or Home and End to jump to liftoff and the end of the replay. Seeking pauses playback and saves the selected UTC time in the address. Press Play to continue. The slider is available for flights that have an orbiter catalogue number and a recorded end.

## Flight data and positions

`missions()` lists the flights in launch order, `missionOf` finds one by `"STS-31"`, `"31"` or `31`, and `missionPosition(sets, ms, flight)` returns the latitude, longitude, height and speed from the element set nearest in time. It needs satellite.js, like the rest of the entry, and runs in a browser or on a server:

```js
import { missionOf, missionPosition, missions } from "@johnmorrisdotca/chikyu-earth/satellites";

// The Space Shuttle flights, and where the craft was at a moment of one, from the element sets Space-Track kept at the time (two of STS-1's, here).
const sets = [
  { OBJECT_NAME: "STS 1 (OFT-1)", EPOCH: "1981-04-12T20:49:32.182176", MEAN_MOTION: 16.01389059, ECCENTRICITY: 0.0004879, INCLINATION: 40.3433, RA_OF_ASC_NODE: 259.625, ARG_OF_PERICENTER: 296.3562, MEAN_ANOMALY: 63.4235, NORAD_CAT_ID: 12399, BSTAR: 0.002351, MEAN_MOTION_DOT: 0.01317629, MEAN_MOTION_DDOT: 0.0011342 },
  { OBJECT_NAME: "STS 1 (OFT-1)", EPOCH: "1981-04-13T08:47:54.639168", MEAN_MOTION: 16.01452947, ECCENTRICITY: 0.0006363, INCLINATION: 40.3379, RA_OF_ASC_NODE: 256.3348, ARG_OF_PERICENTER: 298.5494, MEAN_ANOMALY: 61.4705, NORAD_CAT_ID: 12399, BSTAR: 0.002351, MEAN_MOTION_DOT: 0.01372851, MEAN_MOTION_DDOT: 0.0000027732 },
];
const flight = missionOf("STS-1");
const place = missionPosition(sets, Date.UTC(1981, 3, 13, 6), flight);
console.log(`${missions().length} flights; ${flight.name} ${flight.orbiter}, ${flight.crew} crew: ${place.altitudeKm.toFixed(0)} km up over ${place.latitude.toFixed(0)} degrees`);
```

Pass the flight to `missionPosition` to limit results to the time from liftoff to landing or last contact. The element set must be within two days of the requested time. STS-51L and STS-107 have `landing: null` and a recorded `lastContact`. The Columbia replay ends at last contact and shows the orbit calculated from the recorded elements. STS-51L has no orbital elements.

## Element data

The package ships no elements. The demo site has one small file for each flight (`missions/sts-31.json` and so on), generated once from Space-Track's SATCAT and `gp_history` classes: 134 files, about 3,100 element sets and 410 kB (180 kB compressed). The telescope's sets are in the files of its six flights. `missionElements(file)` turns a file into element sets keyed by NORAD catalogue number, which `missionPosition` accepts. The data is what Space-Track recorded at the time, thinned to at most one set every three hours, with the few mistyped ones removed (`scripts/missions.ts`). Data from Space-Track.org (USSPACECOM). The [Satellites on the globe](satellites.md) page explains the terms for each source.

## Accuracy

An old set is only accurate for a few hours of orbit. The ground track agrees with a second, independent propagator (two-body motion with J2 drift) to within 60 km for the 90 minutes either side of a set, and the height to within 25 km. Between two sets the position comes from the nearer one, so after an orbit change (a burn or rendezvous) it can jump by some hundreds of kilometres where the sets change. A flight with few sets (STS-27 has one) has positions only for two days around them.

## In the demo

In the space look, the Space Shuttle flights row has buttons for the Hubble visits and each orbiter's flights. Pressing one puts the orbiter (and the telescope) on the globe at liftoff, and Play runs the flight at 600, 3600 or 21600 times real speed. The address keeps the flight and the moment (`?look=space&mission=sts-31&time=1990-04-25T00:00Z`).
