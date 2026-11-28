---
title: オーロラ予報
section: how-to
order: 31
description: NOAA SWPCの短時間オーロラ予報を、3D地球儀の夜側に表示します。
---

デモの「リアル」または「宇宙」で「オーロラ」を選びます。緑の帯は、北半球と南半球でオーロラが発生する予報確率を示します。帯は、予報の時刻と地球儀に表示中の時刻のどちらでも夜になっている場所に表示されます。緑が明るいほど確率が高くなります。地上から見えるかどうかは、雲や光害など、その場所の条件にも左右されます。

地球儀の下には、観測時刻と予報時刻、最新の惑星Kp指数とその時刻、NOAA宇宙天気予報センターの予報へのリンクが表示されます。時刻はすべてUTCです。惑星Kp指数は、地球全体の地磁気活動を0から9で表します。

## ページに追加する

どちらかの3D要素に `aurora` 属性を付けるか、`aurora` プロパティを `true` にします。

```html
<chikyu-earth-realistic aurora></chikyu-earth-realistic>
<chikyu-space aurora></chikyu-space>
```

`stats.aurora.state` は `off`、`loading`、`ready`、`unavailable` のいずれかです。`ready` のとき、`observedAt`、`forecastAt`、`kpAt` は1970年1月1日午前0時（UTC）からのミリ秒で、`kp` は惑星Kp指数です。

初期状態ではオフです。表示中のタブで有効にすると、ブラウザーがNOAA SWPCからOVATION予報と惑星Kp指数を直接取得します。タブに戻ったとき、前回の取得の試みから30分を超えていれば更新します。バックグラウンドでは取得しません。どちらかの取得に失敗するか、両方の取得に2秒を超えてかかると、予報を利用できないことを表示し、緑の帯を消します。

データの出典と時間間隔については、NOAA SWPCの[オーロラ予報](https://www.swpc.noaa.gov/products/aurora-30-minute-forecast)と[惑星K指数](https://www.swpc.noaa.gov/products/planetary-k-index)を参照してください。
