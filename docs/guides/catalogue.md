---
title: The catalogue of objects in Earth orbit
section: how-to
order: 16
description: The orbit class of any object from its elements, what kind of object it is, a colour and legend for each, the fleets, and the packed file that your site hosts so that a page can read up to 200,000 objects at once. The package includes no data.
---

About 32,000 catalogued objects with public elements orbit the Earth, and fewer than half of them are working satellites. The rest are dead satellites, spent rocket stages and debris. `@johnmorrisdotca/chikyu-earth/catalogue` is the part that needs no data: the class of an orbit, the kind of an object, the colours and legend, the fleets and a compact file format that holds the whole catalogue. The elements come from a source you choose, through the data door. The package includes none, because they are out of date within days.

## The entry point

```js
import { classOfElements, gzipBytes, legend, packCatalogue, readCatalogueRecords, unpackAny } from "@johnmorrisdotca/chikyu-earth/catalogue";

// Two made-up rows in the shape Space-Track's GP class answers (OMM as CSV), the second with a six-digit catalogue number.
const csv = [
  "OBJECT_NAME,OBJECT_ID,EPOCH,MEAN_MOTION,ECCENTRICITY,INCLINATION,RA_OF_ASC_NODE,ARG_OF_PERICENTER,MEAN_ANOMALY,NORAD_CAT_ID,BSTAR,MEAN_MOTION_DOT,MEAN_MOTION_DDOT,OBJECT_TYPE,COUNTRY_CODE,LAUNCH_DATE,RCS_SIZE",
  "MADE-UP COMSAT,2020-010A,2026-11-08T04:12:35,1.0027,0.0002,0.05,120.5,80.25,10.75,45678,0.0001,0.000001,0,PAYLOAD,FR,2020-02-02,LARGE",
  "MADE-UP DEB,2026-060C,2026-11-08T04:12:35,14.9,0.01,82,120.5,80.25,10.75,100123,0.0001,0.000001,0,DEBRIS,PRC,2026-07-09,SMALL",
].join("\n");
const { records } = readCatalogueRecords(csv);

// The class of each orbit, from its elements alone.
for (const { set, kind } of records) console.log(set.OBJECT_NAME, kind, classOfElements(set.MEAN_MOTION, set.ECCENTRICITY));

// Packed, gzipped and read back: the file a site hosts, and the legend a page shows beside it.
const file = await unpackAny(await gzipBytes(packCatalogue(records, { group: "example" })));
console.log(file.count, file.norad[1], file.recordAt(1).owner, legend("kind", "en").map((line) => line.label).join(", "));
```

- **Orbit class** comes from two numbers that every element set has, mean motion and eccentricity: `classOfElements(meanMotion, eccentricity)`, or `orbitShape` then `orbitClass` if you also want the heights. The thresholds are those of the orbit levels on the Space Program X site, and `CLASS_LIMITS` and `CLASS_LABELS` list them. Eccentricity alone decides nothing: a low orbit is low however elliptical it is. Heights are above the mean Earth radius of 6,371 km.
  - **Low** (`leo`): the apogee is under 2,000 km.
  - **Low orbit, outer edge** (`outer`): the perigee is 2,000 km or more and the apogee under 8,000 km.
  - **Medium** (`meo`): the perigee is 2,000 km or more and the apogee from 8,000 km to under 32,000 km. This includes the navigation satellites.
  - **Geostationary** (`geo`): perigee and apogee are both within 2,500 km of 35,786 km.
  - **Far orbits** (`far`): everything else, such as very elongated orbits that swing far out, and orbits beyond the geostationary belt (more than 2,500 km above its 35,786 km altitude).
- **Object kind** comes from the catalogue's object type. `readKind` accepts Space-Track's `PAYLOAD`, `ROCKET BODY`, `DEBRIS` and `TBA`, or the short codes `PAY`, `R/B`, `DEB` and `UNK`. Anything else is unknown.
- **Colours and legend** for each class and kind, in English or Japanese: `legend("class", lang)` and `legend("kind", lang)` return the labels and colours in legend order, and `CLASS_COLOURS` and `KIND_COLOURS` are the colours themselves, chosen for a dark background.
- **Fleets.** `FLEETS` lists Starlink, OneWeb, GPS, Galileo, GLONASS, BeiDou, Iridium and the space stations by their naming patterns. `fleetOf(name, kind)` returns an object's fleet (only payloads belong to one), and `countFleets` counts them, for a filter that shows "N of M". A satellite whose name does not indicate its fleet is not matched.
- **Owner's country.** A record's `owner` is the catalogue's own code (`PRC`, `PAKI`, `ESA`, `CIS`). `ownerCountry(code)` returns the ISO 3166-1 alpha-2 country code (`CN`, `PK`) when the owner is one country, and `undefined` for an organisation, several countries, an unknown owner or `CIS` (the former Soviet registration). `OWNER_COUNTRIES` is the whole table, covering the 132 codes in the catalogue's owner list. Both are also in `/satellites`, where a satellite's `info.ownerCountry` gives the same result, including for satellites read from a packed file. The package draws no flags.

## The packed file

`readCatalogueRecords` and `file.recordAt(i)` give each record a sorted list of `tags` from its object type and orbit class. A page can look up those IDs with `TAGS` or `findCatalogueTags`. The packed file already has the fields needed to derive the tags on request.

`packCatalogue(records, meta)` writes the records as one column per number plus a table of names, about 95 bytes per object and about 37 gzipped, so 32,000 objects are 3 MB unpacked and about 1.2 MB to download. It keeps each element set's epoch to the microsecond, the mean motion in full and the angles as 32-bit floats (about 0.00003 degrees), well within the accuracy of the elements. A catalogue number can be up to 4,294,967,295, so the six-digit numbers that follow 99,999 are stored as they are. Only OMM can represent them, and `readCatalogueRecords` reads OMM as JSON or CSV with the fields of Space-Track's GP class (`OBJECT_TYPE`, `COUNTRY_CODE`, `LAUNCH_DATE`, `RCS_SIZE`) alongside the elements.

- A file holds at most 200,000 records, the data door's maximum. A header claiming more is rejected, as is a file that unpacks to more than 64 MB.
- `gzipBytes` and `unpackAny` use the standard `CompressionStream`, so the same code runs in a browser and in Node 24 or later. `unpackAny` detects gzip from the first two bytes.
- The data is read by column: `file.norad`, `file.meanMotion` and the rest are typed arrays, and `setAt(i)` or `recordAt(i)` creates an object only for the record you ask for.

## Reading a packed file through the data door

`packedElementsFrom(url, info)` in `@johnmorrisdotca/chikyu-earth/door` is a record source for a packed file at a URL you choose. It reads up to 200,000 element sets with a single request, with no cookies or referrer, over `https` only (or `http` on `localhost`). A response other than 200, or one that is too large, is a failed read and is not retried. `info` says whose data it is, so its credit appears on screen with the others.

```ts no-run
import { packedElementsFrom } from "@johnmorrisdotca/chikyu-earth/door";

const debris = packedElementsFrom("https://example.org/catalogue/debris.pack.gz", {
  id: "catalogue-debris",
  name: { en: "Debris in Earth orbit", ja: "地球周回軌道のデブリ" },
  credit: { en: "Data from Space-Track.org (USSPACECOM)", ja: "データ：Space-Track.org（USSPACECOM）" },
  licence: { name: "Space-Track basic SSA data, with citation", url: "https://www.space-track.org/documentation" },
  url: "https://www.space-track.org",
  retrieved: "2026-11-11",
});
console.log(debris.info.id);
```

`readPackedFrom(url)` makes the same request and returns the whole file, so a page can show an object's kind, owner and launch date as well as its position.

## Making the files

The repository's `scripts/catalogue.ts` makes three files for a site to host, `payloads`, `rocket-bodies` and `debris` (each `.pack.gz`; `debris` also has the unidentified objects), and a `manifest.json` with the source, the citation "Data from Space-Track.org (USSPACECOM)", the number of objects in each file and when the elements were retrieved. It is a script for the demo site, not part of the package. Its rules:

- **One login, two requests.** One for every object on orbit (with Space-Track's own filter for objects that can be propagated), a pause, then one for the SATCAT, only after 17:00 UTC. The first response other than 200 stops the requests.
- **Working and inactive payloads** can be separated only on request, because Space-Track has no field that says whether a payload still works. With `CATALOGUE_WORKING_LIST=celestrak` the script makes one request for CelesTrak's list of active satellites, takes only the catalogue numbers from it, and writes `working` and `inactive` instead of `payloads`. Without this, CelesTrak is never contacted.
- **If Space-Track fails**, the previous files are kept and the log says how old they are.
- **The total is described accurately** as catalogued objects with public elements, not everything in orbit, and every object has the age of its elements.

A scheduled workflow can run the script once a day and publish the files with the site. It is off until the repository variable `CATALOGUE_PUBLISH` is `yes`. A page reads them with `packedElementsFrom`, only for the groups that are switched on, so the first load stays small.
