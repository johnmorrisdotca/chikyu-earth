---
title: Aurora forecast
section: how-to
order: 31
description: Show the NOAA SWPC short-term aurora forecast on the night side of the 3D Earth.
---

Choose **Aurora** in the demo’s Realistic or Space view. The green bands show the forecast probability of aurora in both hemispheres. The picture uses the night side at the forecast time and the night side of the time you are viewing. A stronger green means a higher probability. Visibility from the ground also depends on local conditions such as clouds and light pollution.

The line below the Earth gives the observation and forecast times in UTC, the latest reported planetary Kp value and its time, and a link to the NOAA Space Weather Prediction Center forecast. Kp summarizes geomagnetic activity for the entire planet on a scale from 0 to 9.

## Add it to your page

Set `aurora` on either 3D element, or set its `aurora` property to `true`.

```html
<chikyu-earth-realistic aurora></chikyu-earth-realistic>
<chikyu-space aurora></chikyu-space>
```

Read `stats.aurora.state` for `off`, `loading`, `ready` or `unavailable`. When ready, `observedAt`, `forecastAt` and `kpAt` are UTC instants in milliseconds since the Unix epoch, and `kp` is the planetary index.

The layer starts off. When enabled in a visible tab, the browser requests the OVATION forecast and the planetary Kp directly from NOAA SWPC. On return to the tab, the browser requests an update when more than 30 minutes have passed since the last attempt. There is no background polling. If either request fails or the pair takes more than two seconds, the line says the forecast is unavailable and the bands disappear.

Sources and timescales are described on the NOAA SWPC [aurora forecast](https://www.swpc.noaa.gov/products/aurora-30-minute-forecast) and [planetary K-index](https://www.swpc.noaa.gov/products/planetary-k-index) pages.
