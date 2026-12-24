---
title: Aurora forecast
section: how-to
order: 31
description: Show the NOAA SWPC short-term aurora forecast on the night side of the 3D Earth.
---

Choose **Aurora** in the demo’s Realistic or Space view. Green bands show the forecast probability of aurora in both hemispheres. They appear only where it is night both at the forecast time and at the time you are viewing. A stronger green means a higher probability. Whether you can see it from the ground also depends on local conditions such as clouds and light pollution.

The line below the Earth gives the observation and forecast times in UTC, the latest reported planetary Kp value and its time, and a link to the NOAA Space Weather Prediction Center forecast. Kp summarizes geomagnetic activity for the entire planet on a scale from 0 to 9.

## Add it to your page

Set `aurora` on either 3D element, or set its `aurora` property to `true`.

```html
<chikyu-earth-realistic aurora></chikyu-earth-realistic>
<chikyu-space aurora></chikyu-space>
```

Read `stats.aurora.state` for `off`, `loading`, `ready` or `unavailable`. When ready, `observedAt`, `forecastAt` and `kpAt` are UTC instants in milliseconds since the Unix epoch, and `kp` is the planetary index.

The layer is off by default. When it is enabled in a visible tab, the browser requests the OVATION forecast and the planetary Kp directly from NOAA SWPC. When you return to the tab, it requests an update if more than 30 minutes have passed since the last attempt. There is no background polling. If either request fails, or the two take more than two seconds, the line says the forecast is unavailable and the bands disappear.

Sources and timescales are described on the NOAA SWPC [aurora forecast](https://www.swpc.noaa.gov/products/aurora-30-minute-forecast) and [planetary K-index](https://www.swpc.noaa.gov/products/planetary-k-index) pages.
