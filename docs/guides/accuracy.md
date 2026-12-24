---
title: How accurate it is
section: explanation
order: 13
description: The measured error of the Sun's overhead point, the day and night line and SGP4 satellite positions, each against a published reference, with the source, the date it was read and the limit that a test enforces.
---

Three things on the globe come from calculations rather than pictures: the point where the Sun is directly overhead, the line between day and night and the positions of satellites. This page says how far each is from a published reference, measured on 2026-11-17, and the limit that the test suite enforces (`test/accuracy.test.ts`; the reference values, with sources in comments, are in `test/accuracy/references.ts`).

## The Sun's overhead point, and the line between day and night

`subsolarPoint(ms)` returns the longitude and latitude where the Sun is at the zenith. The line between day and night (`terminator(ms)`, which the day and night sheet draws) is the circle of points 90 degrees from it, so its error can be no larger than that of the point.

**Reference.** NASA/JPL Horizons, <https://ssd.jpl.nasa.gov/api/horizons.api>, read on 2026-11-17. There were two requests, with times in UT: the Sun's airless apparent right ascension and declination of date as seen from the Earth's centre (quantity 2), and the Greenwich apparent sidereal time (quantity 7, at longitude 0). The overhead latitude is the declination, and the overhead longitude (east) is the right ascension minus the sidereal time. The exact requests are in the comments of `test/accuracy/references.ts`.

| Moment (UTC) | Latitude error | Longitude error | Angle from Horizons | On the ground | Day and night line, worst point |
|---|---|---|---|---|---|
| 1950-05-05 03:00 | +0.0003° | -0.0004° | 0.0005° | 0.05 km | 0.0005° |
| 1980-02-29 06:00 | +0.0005° | +0.0011° | 0.0012° | 0.13 km | 0.0012° |
| 2000-01-01 12:00 | -0.0001° | +0.0019° | 0.0018° | 0.20 km | 0.0018° |
| 2026-03-20 14:46 | +0.0022° | +0.0070° | 0.0074° | 0.82 km | 0.0074° |
| 2026-06-21 08:24 | +0.0002° | +0.0048° | 0.0044° | 0.49 km | 0.0044° |
| 2026-09-23 00:05 | +0.0012° | -0.0006° | 0.0014° | 0.15 km | 0.0013° |
| 2026-12-21 20:50 | -0.0004° | +0.0028° | 0.0026° | 0.29 km | 0.0026° |
| 2075-01-15 21:30 | -0.0000° | -0.0035° | 0.0033° | 0.37 km | 0.0033° |

Errors are the package's value minus Horizons'. **The largest is 0.0074 degrees, 0.8 km on the ground (at the equinox of 2026-03-20).**

**Limits that the test enforces:** the angle at most 0.010° (about a third above the worst measured), the latitude at most 0.003°, the longitude at most 0.010°, and every point of the day and night line within 0.010° of the circle 90 degrees from the Horizons Sun.

What this does not show:

- The day and night line is measured against the Horizons Sun, not against an independent observation of where night begins. It is the geometric line (the centre of the Sun on the horizon). Real sunrise and sunset are about 0.8 degrees further out, because of the Sun's size and refraction in the atmosphere, and twilight extends beyond that. The package does not draw these.
- The code follows NOAA's solar calculator model, but the calculator is a page you operate rather than a file of values, so the table has no NOAA figures.
- The dates run from 1950 to 2075. The formulas are stated to be valid from 1900 to 2100, and the ends of that range were not measured.

## Satellites: SGP4

`createSatellites` runs SGP4 (from `satellite.js`) and places each satellite where its element set says. This test checks that the package feeds SGP4 its elements correctly and reads the output in the right axes, against the verification set published with Vallado and others, "Revisiting Spacetrack Report #3" (AIAA 2006-6753, 2006).

**Reference.** The element sets are lines from CelesTrak's copy of Vallado's `SGP4-VER.TLE` (<https://raw.githubusercontent.com/CelesTrak/fundamentals-of-astrodynamics/main/datalib/SGP4-VER.TLE>). The expected positions are the TEME positions in the STK ephemeris files from Vallado's own SGP4 program in CelesTrak's repository (`software/cpp/TestSGP4/TestSGP4/<number>.e` in <https://github.com/CelesTrak/fundamentals-of-astrodynamics>). Both were read on 2026-11-17. The test converts each element set to the JSON that CelesTrak serves, asks `createSatellites(...).exact` for the position at each published minute and compares them in kilometres.

| Element set | Orbit | Positions compared | Largest distance |
|---|---|---|---|
| 00005 | near Earth, eccentricity 0.19, 0 to 4,320 min | 13 | 0.000000007 km (7 micrometres) |
| 88888 | near Earth, the Spacetrack Report #3 test, 0 to 840 min | 8 | 0.000000006 km (6 micrometres) |
| 06251 | near Earth, strong drag, 0 to 840 min | 8 | 0.000000007 km (7 micrometres) |
| 11801 | deep space, eccentricity 0.73, 12 hour period, 0 to 1,440 min | 5 | 0.000000007 km (7 micrometres) |

The published positions have 8 decimal places of a kilometre, so the two agree to every published digit, apart from rounding in the last. **Limit that the test enforces:** 0.000001 km (1 millimetre) for every position.

What this does not show:

- It shows that the package and SGP4 agree, not that SGP4 matches where a satellite really is. An element set is accurate to about a kilometre at its epoch and degrades by a few kilometres a day ([satellites](satellites.md) lists the ages the package accepts).
- The paper's printed tables, and the file `tcppver.out` in its zip, were not read: CelesTrak's page for the paper offers only a zip of the source, which was not downloaded. The `.e` files are output from the same program for the same element sets.
- Only four element sets from the verification set are in the table: one each of near Earth, a low high-drag orbit, deep space and the Report #3 case. The error cases (decay, bad elements) were left out.
- The conversion from the inertial position to longitude and latitude on the ground (the Earth's rotation) is not tested here.

## Keeping the limits

`pnpm test` runs `test/accuracy.test.ts`. Each limit there records the worst error measured and the margin, and each was shown to fail when the code was broken (the Sun's longitude shifted by 0.02°, the satellite's axes swapped, an element changed in the seventh decimal place) and when the limit was set below the measured error. Never raise a limit to make the test pass. If a code change moves a figure past its limit, investigate that first.
