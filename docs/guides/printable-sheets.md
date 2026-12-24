---
title: Printable sheets
section: how-to
order: 10
description: The globe and a world map to colour, a "my country" sheet, day and night for a date and time, and the seasons, on A4, US Letter, A3 or Tabloid, in English and Japanese, with thick lines and large type for children, and ready-made PDFs.
---

`/sheets` draws five printable sheets from the package's own outlines and Sun position. Each is one SVG string measured in millimetres (a millimetre in the drawing is a millimetre on paper), so it needs no browser and no dependencies:

- **The globe** (`globeSheetSvg`): one side of the Earth as a large disc, with the continents in thick outlines and the continents and oceans named where they are. There are three sides: `americas`, `europe-africa` and `asia-oceania`. Only the continents' coasts are drawn, with no borders between countries, so a child colours a whole continent at once. Russia is split at the Urals (the meridian 60 degrees east), so Siberia is in Asia.
- **A world map** (`worldMapSvg`): all the land on one flat map (Natural Earth projection), with the seven continents and five oceans named.
- **My country** (`countrySheetSvg`): the country's outline as large as will fit, its capital as a star with its name if you give one, a box to draw the flag in (the sheet includes no flag) and three facts: its continent, the countries it borders (counted on the land that is drawn, so French Guiana's neighbours do not count as France's) and the capital.
- **Day and night** (`dayNightSvg`): the Earth with sunlight coming from the right, the day side white and the night side hatched, for the date and time you give. The point where the Sun is directly overhead comes from the package's own `subsolarPoint`, the one that lights the realistic Earth, and the line between day and night is the great circle 90 degrees from it (`terminator`).
- **The seasons** (`seasonsSvg`): the Earth at four points in its orbit (the March and September equinoxes and the June and December solstices), with the axis tilted 23.4 degrees the same way at all four, so the north leans towards the Sun in June and away in December. The night half of each Earth is hatched. One fact gives the noon Sun's height and the length of the longest day at 45 degrees north. `dayLengthHours` and `noonAltitude` give the same for any latitude.

Choose a country in the [seasons demo](https://johnmorrisdotca.github.io/chikyu-earth/kids.html?kind=seasons) to compare the Sun at its capital. The curves show its height over a day at the June and December solstices and at the March and September equinoxes. Noon means local solar noon. The model treats the Sun as a point and ignores the atmosphere. The table gives the hours of daylight and the noon height. Compare a capital north of the equator with one south of it to see which solstice has the longer day.

```js
import { countrySheetSvg, dayNightSvg, globeSheetSvg, seasonsSvg, terminator, worldMapSvg } from "@johnmorrisdotca/chikyu-earth/sheets";

// Every sheet is a string of SVG measured in millimetres, drawn for the room it will print in (the body of an A4 page is about 184.6 by 180 mm).
const room = { widthMm: 184.6, heightMm: 180, lang: "en" };
const sheets = {
  globe: globeSheetSvg("europe-africa", room),
  map: worldMapSvg(room),
  japan: countrySheetSvg("JP", { ...room, capital: { name: "Tokyo", lon: 139.69, lat: 35.69 } }),
  night: dayNightSvg(Date.UTC(2026, 5, 21, 12), room),
  seasons: seasonsSvg(room),
};
console.log(Object.keys(sheets).join(" "), Object.values(sheets).every((svg) => svg.startsWith("<svg")));

// The line between day and night at that moment: points 90 degrees from the place where the Sun is straight overhead.
console.log(terminator(Date.UTC(2026, 5, 21, 12), 6).map(([lon, lat]) => `${lon.toFixed(0)},${lat.toFixed(0)}`).join(" "));
```

## The functions

| Function | Returns |
|---|---|
| `globeSheetSvg(view, options)`, `GLOBE_VIEWS` | the globe sheet, and the three sides it can show |
| `worldMapSvg(options)` | the world map |
| `countrySheetSvg(code, options)`, `countryShape(code)`, `countryCodes()` | the "my country" sheet (`undefined` for a code with no outline), the shape behind it (land, continent, neighbours) and the codes that have a shape |
| `dayNightSvg(ms, options)`, `terminator(ms)`, `dayNightView(ms)` | the day and night sheet, the day and night line as longitudes and latitudes, and the globe's rotation on the sheet |
| `seasonsSvg(options)`, `TILT_DEGREES` | the seasons sheet and the tilt it draws |
| `dayLengthHours(latitude, declination)`, `noonAltitude(latitude, declination)` | hours of daylight and the Sun's height at noon, for a latitude |
| `continentLines()`, `landShares()` | the continents' coasts as lines, and the share of the Earth that is land and of the land that each continent has (Asia 30%, Africa 20%, Europe 7%, from the outlines) |
| `earthFacts`, `dayNightFacts`, `seasonsFacts`, `countryFacts`, `TITLES`, `SAY`, `PLACES` | the text: each sheet's three facts and title, the brand and credits, and the continents and oceans with their Japanese names |
| `thickPath`, `hatchPath` | the two line helpers: a path simplified for a thick line, and hatching clipped to a shape |

`options` is `{ widthMm, heightMm, lang, type }`: the space available, `en` or `ja`, and `kid` (1.2 mm outline, 1 mm inner lines, 24 pt names, 18 pt facts) or `normal` (thin lines, small type). A name that would not fit is left out.

## The page around the picture

Each picture is the body of a sheet. The header (brand, package, title and a "Name:" box) and footer (credits, version, date and a QR code back to the demo) come from [kazoku-ui's print component](https://github.com/johnmorrisdotca/kazoku-ui/blob/main/docs/guides/print.md), which this package does not depend on: the demo builds them. Lay out the sheet once off screen to measure the space the page body really has, and pass it to the function:

```ts no-run
import { buildSheet, printCss, printSheet } from "@johnmorrisdotca/kazoku-ui/print";
import { SAY, TITLES, globeSheetSvg } from "@johnmorrisdotca/chikyu-earth/sheets";

const layout = { page: "a4", type: "kid", language: "en" } as const;
const holder = document.createElement("div");
holder.style.cssText = "position:absolute;inset:0";
const sheet = buildSheet({ ...layout, brand: "Space Program X", packageName: SAY.en.pack, title: TITLES.globe("americas", "en"), credits: SAY.en.credits, pages: [holder] });

// lay it out out of sight once, to read the body's size
const style = document.createElement("style");
style.textContent = printCss(layout);
document.head.append(style);
sheet.style.cssText = "position:fixed;left:-10000px;visibility:hidden";
document.body.append(sheet);
const body = sheet.querySelector(".kazoku-body")!.getBoundingClientRect();
sheet.style.cssText = "";
holder.innerHTML = globeSheetSvg("americas", { widthMm: (body.width * 25.4) / 96, heightMm: (body.height * 25.4) / 96, lang: "en" });
document.body.append(sheet);
printSheet(sheet);
```

## Black and white

Every line is black on white, and night is shown with hatching rather than grey, so a black and white home printer prints the sheets as they are. The hatching is plain geometry rather than a pattern fill, so it prints the same from every browser.

## The capital and flag

The demo's picker takes each country's capital from `kuni`, and a flag to check a drawing against from `hata`. Only the demo uses them; this package depends on neither. You pass the capital in (`capital: { name, ja, lon, lat }`). Without it, the sheet asks the child to find the capital and draw a star on it. The sheet never includes the flag.

## Ready-made PDFs

The Pages build prints PDFs from the demo: the three sides of the globe, the world map, the seasons, day and night for both equinoxes and both solstices, and the "my country" sheet for twelve countries, on A4 and US Letter in English and Japanese. See [the English list](https://johnmorrisdotca.github.io/chikyu-earth/pdf/) and [the Japanese list](https://johnmorrisdotca.github.io/chikyu-earth/pdf/ja.html).

## How it is checked

Without a browser, tests check:

- every sheet on all four paper sizes (A4, US Letter, A3, Tabloid), in both languages and both types, with no invalid numbers
- every line is at least 1 mm thick, and the outline 1.2 mm (kazoku-ui's line for children)
- the land shares against known values (29% land; Asia 30%, Europe 7%, Africa 20%)
- there is no line along a border between two countries of one continent
- every line of text is inside the space it is drawn for, and every country with an outline has a sheet that fits
- the day and night line against the package's own Sun position, and that position against astronomy-engine, for two dates (the hatching is read back from the sheet, and every end is on the night side)
- the seasons' axis against the Earth's tilt, leaning towards the Sun in June and away in December

In Chromium and WebKit the demo is exercised, and in Chromium each kind of sheet is printed to PDF on all four paper sizes and the PDF is checked for its paper size and page count (one page).
