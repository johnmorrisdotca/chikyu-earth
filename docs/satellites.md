# Satellites

`createSatellites(sets)` (`@johnmorrisdotca/chikyu-earth/satellites`) turns orbital elements into positions with SGP4, and `<chikyu-space>` draws them: `setSatellites("stations", group)`. The package fetches nothing and includes no orbital data, so your page passes in the elements. The guide ([guides/satellites.md](guides/satellites.md), Japanese: [guides/ja/satellites.md](guides/ja/satellites.md)) has the example and the rules, and this page covers the design and the performance budget.

![The ISS over South Africa on 3 November 2026, ringed, with its orbit and the stations' orbits](images/space-sat-iss.png)

## Where the calculations run, and how often

SGP4 (satellite.js 6, MIT, 10 KB gzipped, an optional peer) is run for a whole group for two moments one step apart, and every position in between is interpolated, so a steady clock costs **one batch per step** and every frame in between is just arithmetic. The step is one second of wall-clock time at the clock's speed: 1 second at real time, and up to 60 seconds at 60 times real time (the interpolation error is then at most a few kilometres, a pixel or less on the Earth's disc). Above 60 times real time (`MAX_SATELLITE_SPEED`) each satellite is a short streak along its orbit, from one SGP4 sample about once a second, turned by its mean motion, not a sample every frame. The exception is an orbit with an eccentricity of 0.02 or more: SGP4 places it and its streak on every frame (two calls), because turning at the mean motion would keep it at one height and one rate (a Molniya's dot was up to 25,000 km off). A selected satellite is still placed exactly, with one SGP4 call a frame.
Elements more than 14 days from the time shown (`dimAfterDays`) are still placed but drawn dimmer, because SGP4's error grows by a few kilometres a day, and past 30 days (`maxAgeDays`) they are left out. `Satellites.dimmed` holds one number per satellite (1 means dimmer) that `at` keeps up to date, and `dimVersion` increases only when one changes, so a drawing copies the numbers to the graphics card only then. The demo shows each satellite's age, explains why a dimmer one is dimmer and says how long ago the files were downloaded.

Positions use the space view's axes (TEME's x, z, -y: x towards the vernal equinox, y north) in Earth radii (6371 km), which is the Earth's own frame there. A unit test checks that a satellite's longitude from these axes and the scene's sidereal time agrees with satellite.js's own geodetic longitude within 0.02 degree, and an end-to-end test centres the view under the ISS and finds it in the middle.

## Streak length

Above 60 times real time, the distance covered in one frame grows with the clock: a low satellite covers about 150 km per frame at 10 minutes a second, 900 km at an hour a second and 21,000 km at a day a second, which would be a long chord across the globe. `satellite-streak-max` (in CSS pixels, default 8, `off` or `0` for none) limits the streak, together with a share of the Earth's drawn radius, 0.025 (about 160 km of orbit, the distance at 10 minutes a second). The limit on screen is the smaller of the two, so it is a few millimetres when the Earth fills the view, shrinks in proportion as the Earth is drawn smaller and ends as a dot, whereas a fixed length would look long on a small Earth.

The limit is a length on screen, not a time of travel. Speeds differ with height (about 7.7 km/s at 420 km and 3 km/s at 36,000 km), so a limit in seconds would draw a high satellite less than half as long as a low one, while a length on screen draws both alike. In Earth radii, the limit is the smaller of 0.025 and the pixel limit divided by the Earth's radius in pixels, and for each satellite it becomes an angle of turn: the limit divided by its height (an orbit that SGP4 places directly uses SGP4's speed, as a shorter stretch of time). The streak covers one frame at 30 a second whatever the actual frame times, so its length does not depend on the frame rate.

The opacity follows the Earth's size too, so that a small Earth is not darkened. `markWeight` runs from 0 at a drawn radius of 40 pixels to 1 at 150: streaks are drawn at 40% to 100% of their opacity, and the dark rim round a dot at that share of its strength. A crowd is drawn fainter in proportion when its marks would cover more of the near side than a limit (6% for dots, 35% for streaks, `crowdFade`), so that 16,000 satellites do not wash out a small Earth. The limit for dots applies only while the opacity is reduced (a radius under 150 pixels), so a large Earth is drawn as before. The limit for streaks applies at every size, because a streak is as wide as it is long, and the same satellites cover a half-size Earth twice over.

`Satellites.arc` takes the limit as its last argument, in Earth radii. It is tested in `test/satellites.test.ts` (10 minutes, an hour and a day a second, and shorter than the limit at 2 minutes), `test/satellite-layer.test.ts` (33 ms and 200 ms frames give one length, the limit at four Earth sizes, and the opacity) and `e2e/satellites.gl.ts` (the longest streak on screen at an hour a second at three Earth sizes, and the lit side of the Earth with 16,000 satellites on compared with off).

## What is drawn

A group is one `THREE.Points` (one draw call), with a shader that draws a soft round dot of a fixed size in CSS pixels. A selected satellite gets a ring and its orbit (one revolution, 120 points, in order along the path), and a group of 40 or fewer (the stations) can draw every orbit (`orbits: true`). A press finds the dot nearest the point (all dots are projected once, only on a press) and ignores any behind the Earth.

## Performance budget and tests (`e2e/satellites.gl.ts`, `e2e/space.soak.ts`, `e2e/freeze.demo.ts`)

| | How | The test |
|---|---|---|
| Nothing at rest | paused: no timer, no frame | 0 GL draws, 0 frame requests, 0 SGP4 calls in 3.5 s with 8,252 satellites on |
| SGP4 about once a second | two batches for the first step, then one per step | at 60x, 8,252 satellites: 8,242 SGP4 calls a second (one each); at real time 2,252 satellites: 2,249 a second |
| One draw call for a group | `THREE.Points` | 34.2 GL draw calls a frame with 6,000 more satellites, 33.4 without |
| Frame rate capped | the clock draws 1 to 30 times a second as the picture moves | 29.0 frames a second at 60x; at real time 1 to 15 (next row) |
| Real time is smooth, within a cap | a frame each time the quickest dot has moved half a pixel (`Satellites.fastest` times the Earth's radius on the screen), 1 to `smooth-fps` (15) a second | a whole Earth at real time: 1 to 2 frames a second; zoomed in or riding, more; reduced motion 1 (`e2e/freeze.demo.ts`) |
| What real time costs on a phone | 16,000 satellites besides the 2,252 of the stations and Starlink, a 390 by 844 screen, the CPU slowed to a quarter, SGP4 still once a second | whole Earth: 1.00 frames a second, 28 ms of JavaScript a frame (each frame is the one with the once-a-second SGP4 batch, 25 to 29 ms); zoomed in 1.4 frames a second; riding the ISS 11.2 frames a second at 4.2 ms a frame on average (`e2e/satellites.gl.ts`) |
| Reduced motion steps | one update a second | `prefers-reduced-motion: reduce` at 60x: 1.00 frames a second |
| Light on the main thread | interpolation is a loop over 6,000 x 3 numbers | 0.09 ms of JavaScript a frame on average at 60x with 8,252 satellites, the longest SGP4 batch 2.6 ms |
| Out of sight draws nothing | the renderer pauses | 0 GL draws scrolled away or in a hidden tab, with 6,000 satellites at 60x |
| Fast time is drawn as streaks | above 60x, one SGP4 sample about once a second and a short streak for each satellite | `test/satellite-layer.test.ts`: a streak for every satellite above 60 times real time |
| Dispose, recover | a group taken away frees its buffer; a lost context comes back with the satellites | buffers back to the start; recovered with 2,252 placed, no error |
| Soak | `pnpm test:soak`: groups added, taken away, chosen and run past their limit | heap 13.2 to 13.4 MB, GPU objects 123 to 123 over a minute (numbers for ten minutes in the changelog) |

The figures are from the software rendering the tests use on a laptop. On a graphics card drawing is cheaper, and the JavaScript cost is the same.

## The demo's data

`demo/elements/` (demo site only, never in the npm package) has one file for each of the fourteen groups of the catalogue (`SATELLITE_GROUPS`), made from one download of each CelesTrak list on 2026-11-03, with every fifth Starlink satellite (2,231 of 11,155), as rows of numbers. `manifest.json` says what exists and when it was retrieved, and `index.json` holds every name for the demo's Find box. `scripts/elements.ts from-dir` makes the files from downloaded lists and fetches nothing. For the credit and the usage policy, see [NOTICE.md](../NOTICE.md). A page that wants live elements fetches them itself, at most once every two hours per list, and stops on any answer that is not 200 ([satellite-sources.md](satellite-sources.md) has every source's terms and where each may be used). The stations and Starlink recorded on 2026-11-02 are in `test/recorded/` and are what the browser tests are served (`e2e/recorded.ts`), so their positions do not change when the demo's files are refreshed.

## Your own source (`src/satellites/source.ts`)

`parseElements(text)` reads OMM JSON (an array or one object), OMM CSV (with a header row) and TLE (two or three lines, checking checksums and converting the epoch, the implied-decimal fields and the designator into OMM's fields), and lists what it left out with the reason. `fetchElements(url, options)` requests one address from the visitor's browser:

- https only (http on localhost), with no cookies or referrer and no redirects
- not again within two hours (the answer is kept in the page and in `localStorage`, up to 2 MB)
- on anything but a 200, or no answer, it leaves the address alone for an hour and throws an `ElementSourceError` with the status and `retryAt` (the kept answer is used meanwhile)
- at most 20 million bytes and 50,000 sets

It has no default address, includes no source and sends no custom header. The tests (`test/source.test.ts`) use a fake `fetch` that counts what it was asked for, and a fake TLE writer with real checksums. `e2e/groups.gl.ts` tests the demo's box against a made-up address that the test serves, and fails if the page requests anything else.

## The refresh

`.github/workflows/pages.yml` runs every six hours (`17 */6 * * *`) as well as on each push. A push carries over the files already on the live site (`scripts/elements.ts previous`) and asks CelesTrak for nothing. The scheduled run (and a manual run with "refresh" ticked) runs `scripts/elements.ts fetch`: one download of each list (13 lists and 5 single satellites, 18 requests), with a six-second pause between requests and a user agent that names the repository and a contact. A list is not requested again within 110 minutes, and the first answer that is not 200 stops the run, keeping every other group's last file. `scripts/elements.ts check` then refuses to publish a set with an empty or missing group, different fields, or a group retrieved more than 30 days ago. Nothing runs per page view: the visitor's browser reads files on Pages. GitHub Actions costs nothing on a public repository, and four runs a day is well within CelesTrak's rules (a list changes every two hours). `test/elements.test.ts` tests all of this with a fake CelesTrak: no test makes a request to any other site.

The same step then asks Space-Track for any group CelesTrak left more than 12 hours old, once a day for each group, when the secrets `SPACETRACK_USER` and `SPACETRACK_PASSWORD` are set (`scripts/spacetrack.ts`, `test/spacetrack.test.ts` on a recorded answer and a made-up Space-Track); without them it says "CelesTrak only". The terms, the exact sentence and the citation are in [satellite-sources.md](satellite-sources.md) and [NOTICE.md](../NOTICE.md).

## The catalogue

`SATELLITE_GROUPS` (fourteen groups, each with its CelesTrak list or catalogue numbers, an orbit kind, whether it is stationary, and a line in English and Japanese) and `CATALOGUE` (about forty satellites by NORAD number, each with a line) contain no elements. `catalogueRows` returns one plain row for every group and satellite, in English and Japanese, for a page to index. `findInCatalogue` finds by name, number or what a satellite does, and also by a Japanese name or a group's Japanese label. JWST is left out on purpose, because it is not in Earth orbit.
