---
title: 衛星、通過予報、乗って見る表示、印刷用シート
section: how-to
order: 35
description: 人工衛星、ISS の通過予報、乗って見る表示、印刷用のシートを説明します。
---

## 人工衛星

`<chikyu-space>` は、ISS や宇宙ステーション、数千機の Starlink 衛星を、表示された日時について SGP4 で求めた位置に描きます。1グループに何機いても描画は1回で、衛星を押すと名前、高度、速さと軌道が表示されます。Chikyu 自体はデータを取得しません。ページ側が軌道要素（CelesTrak の利用規約の範囲内で取得した JSON）を渡すと、satellite.js（MIT、オプションのピア依存関係）が約1秒ごとに計算し、その間のフレームを補間します。`fetchElements(url)` は、指定したアドレスから OMM JSON、CSV、TLE を読み込みます。HTTPS を使い、2時間以内は同じ取得を繰り返さず、応答が200以外なら取得を止めます。表示日時と要素の時刻が14日より離れた衛星は暗く描き、30日より離れた衛星は表示しません。時計が実時間の60倍より速く進む間は、各衛星を軌道に沿った短い線として描きます。`nearest` と `within` では、場所、空の方角、またはほかの衛星に近い衛星を調べられ、`closeApproach` では2機が次に接近する時刻を調べられます。呼び出しごとに各衛星の位置を1回計算し、自動で再計算はしません。`ringSatellites` は指定した衛星をリングで囲みます。`createSatelliteHistory(sets, { launch, decay })` は1機の履歴を作ります。指定した時刻にいちばん近い軌道要素で衛星を配置しますが、打ち上げ前と落下後は配置しません（`describe(ms)` で時期が分かります）。最新の要素より先では、推定を淡く表示し、時間とともに大きくなる不確かさを示します（`uncertaintyKm`、NASA/JPL Horizons と照合済み）。`altitudeSeries(sets)` は、グラフ用に各要素の元期での平均高度を返します。`<chikyu-space>` では `setSatelliteHistory(id, history)` で履歴を描き、`observe(id, { orbits })` で衛星の外から回る地球と最近の軌道に沿う航跡を見る Observe ビューを開けます（[ガイド](satellite-history.md)）。小さなカタログ（`SATELLITE_GROUPS`、`CATALOGUE`、`findInCatalogue`）は、宇宙ステーション、気象衛星、GPS、Galileo、OneWeb など14グループと、観察したい約40機を紹介します。軌道要素は含みません。要素を取得する際の決まり、処理の上限、テスト済みの各コード例については[人工衛星のガイド](satellites.md)と [docs/satellites.md](../../satellites.md) をご覧ください。

<p align="center"><img alt="The ISS, ringed, over South Africa on 3 November 2026, with its orbit and the stations' orbits" src="../../images/space-sat-iss.png" width="420"></p>

```ts no-run
import "@johnmorrisdotca/chikyu-earth/space/element";
import { createSatellites, type ElementSet } from "@johnmorrisdotca/chikyu-earth/satellites";

const elements: ElementSet[] = await (await fetch("/my-celestrak-copy.json")).json();
document.querySelector("chikyu-space")!.setSatellites("stations", createSatellites(elements), { orbits: true });
```

### 種類で衛星を探す

`.../satellites` の `findInCatalogue("low Earth orbit")`、`findInCatalogue("robotic space telescope")`、`findInCatalogue("静止軌道")` を試せます。名前付きの衛星、グループ、`catalogueRows()` には、より大きなくくりの種類も含めて、並べ替え済みのタグ ID が付きます。`TAGS` では英語と日本語の表示名、読み方、検索語が分かります。自分の一覧に使う種類を調べるには `findCatalogueTags` を、当てはまる名前付きの衛星を数えるには `catalogueFacets` を使います。[人工衛星のガイド](satellites.md)もご覧ください。

`readCatalogueRecords` とパック形式のカタログを読む機能は、各物体の種類と軌道の区分からタグを付けます。`findCountries("South American countries")` は、地球儀の輪郭データを国名や国コードだけでなく、Chizu の地理区分でも探せます。[カタログのガイド](catalogue.md)もご覧ください。

## 通過予報：ISS はいつ見える？

<p align="center"><img alt="The passes page on a desk: a place, the satellite, the days and the sky to choose; the list of passes; the sky dome with the pressed pass drawn across it; and the same path on a small globe" src="../../images/passes-desk.webp" width="760"></p>

`findPasses(elements, place, { from, to })` は、指定した場所の上空を衛星が次に通過する時刻を調べます。現れる時刻、いちばん高くなる時刻、沈む時刻（UTC、それぞれの方角名と角度、地平線からの高さ）や、見かけの明るさ、見えるかどうかが分かります。衛星が太陽に照らされ、見る人の空が市民薄明かそれより暗ければ見えます。通過ごとに空の暗さも分かります。ほかと同じ SGP4 を使う純粋な関数で、DOM や時計に依存しません。`skySvg` は空を横切る通過を SVG 文字列で描き、`groundTrack` は地球儀に描くための衛星の地上軌跡を返します。`<chikyu-passes>` は、通過の一覧と空の図を英語と日本語で表示します。ISS、天和、ハッブル宇宙望遠鏡の標準等級には、大きさと仮定した反射率から見積もった値を使います。より正確な値があれば `magnitudes` で指定できます。

```ts
import { findPasses } from "@johnmorrisdotca/chikyu-earth/passes";

const iss = {
  OBJECT_NAME: "ISS (ZARYA)",
  EPOCH: "2026-11-09T04:58:46.240896",
  MEAN_MOTION: 15.49270212,
  ECCENTRICITY: 0.00072974,
  INCLINATION: 51.6321,
  RA_OF_ASC_NODE: 302.4538,
  ARG_OF_PERICENTER: 5.2479,
  MEAN_ANOMALY: 354.8585,
  NORAD_CAT_ID: 25544,
  BSTAR: 0.0001553356,
  MEAN_MOTION_DOT: 8.201e-5,
  MEAN_MOTION_DDOT: 0,
};
const from = Date.UTC(2026, 10, 10);
const tokyo = { latitude: 35.69, longitude: 139.69 };
const [next] = findPasses(iss, tokyo, { from, to: from + 5 * 86_400_000 });
console.log(next ? `${new Date(next.highest.ms).toISOString()}: ${next.highest.compass}, ${Math.round(next.highest.altitude)} degrees, ${next.sky}` : "none");
```

通過予報の精度は、軌道データの新しさに左右されます。予報には各通過の軌道要素がどれだけ古いかが表示されます。ISS の軌道要素は軌道を上げるたびに変わります。Skyfield と照合した249回の通過では、すべての時刻が1秒以内、方角は0.06度以内で一致しました。観測情報サイトが公開した予報とも手作業で照合し、すべての通過が見つかり、時刻は2秒以内で一致しました。明るさは衛星の大きさからモデルで求めた値で、1〜2等級程度の精度です。数値と計算の決まりは[通過のガイド](passes.md)をご覧ください。デモの[わたしの空を通る衛星](https://johnmorrisdotca.github.io/chikyu-earth/passes.html)には、地図、検索、押したときにだけ位置を尋ねる「現在地」ボタン、ページの作り方ごとのコードがあります。

## 乗って見る

<p align="center"><img alt="Riding along with the ISS, tipped towards the horizon: the Earth's curve and atmosphere, and the orbits of the other stations in the sky" src="../../images/space-ride-horizon.png" width="420"></p>

`space.ride({ group: "stations", index: 0 }, { look: "horizon" })` は、表示時刻に ISS（または Starlink 衛星、月、惑星）が実際にいる位置にカメラを置き、地球を見ます。天体や衛星が軌道を進むと、下に地球が流れていきます。別の天体や衛星に切り替えると、カメラはなめらかに移動します。衛星から衛星へは、視点の向きを水平に保ち、地中を通らず地表から100 km 以上の高さで、地球を回り込む大圏の経路を進みます。裏側の衛星にもひと続きの飛行で着き、戻るときは同じ経路を逆に進みます。真下や地平線の方を向いたり、衛星から見たり離れて追ったり、時間を速めたり遅くしたりできます。既定では、乗っている衛星が画面に入ります。カメラは少し後ろの上方にあり、ページにモデルがなければ、実際の縮尺ではない小さな絵を表示します。`ride-viewpoint="inside"`（プロパティは `rideViewpoint`、オプションは `viewpoint`）では衛星の位置にカメラを置きます。ドラッグすると、首を回すようにカメラの位置で向きが変わります。別の方向を向くと、衛星は画面から外れます。`ride-drag="orbit"`（プロパティは `rideDrag`、オプションは `drag`）では従来どおりカメラが衛星のまわりを回ります。上から見下ろす場合は、高度が上がるにつれてモデルが小さくなり、2,000 km までには通常の印に切り替わります。`ride-model-size="fixed"`（プロパティは `rideModelSize`、オプションは `modelSize`）ならどの高度でも同じ大きさです。`ride-up="north"`（プロパティは `rideUp`、オプションは `up`）では、上から見るときに北を上にするので、衛星が実際に進む向きが分かります。小さな方位磁針が北と進行方向を示します。`compass="off"` で隠せ、`compass-place` で表示する隅を変更でき（既定は `top-left`）、`compass-offset="x,y"` で隅からの距離をピクセルで指定できます（既定は8,8。プロパティは `compassPlace` と `compassOffset`）。`rideTrack` と `chikyu-ride-track` は進行方向、地表の真下の地点、太陽光が当たっているかを返します。選んだ軌道は日なたで琥珀色、地球の影では青です（`path-light="off"` で1色）。`ride-model-share`、`ride-model-seat`、`ride-zoom` で乗っている衛星の画面での収まりとズームを調整します（プロパティは `rideModelShare`、`rideModelSeat`、`rideZoom`）。`face("ahead")` などで、衛星から見るときも後ろから追うときも、前、後ろ、左、右、下、上を向けます（キーは W、S、A、D、F、R）。上から見下ろす表示では向きを切り替えないため、`face()` は `false` を返し、カメラはそのままです。どのビューでもカメラを地中に入れず、地表から1 km 以上に保ちます。連続で動く表示でも、描画は同じ上限の毎秒30フレームまでです（動きを減らす設定では毎秒1フレームまで）。一時停止中、画面の外にあるとき、非表示のときは描画しません。[「乗って見る」のガイド](ride-along.md)と [docs/ride-along.md](../../ride-along.md) もご覧ください。

## 印刷用のシート

`@johnmorrisdotca/chikyu-earth/sheets` は、子どもから大人まで使える5種類の印刷用シートを、ミリメートル単位の SVG 文字列で描きます。ブラウザーも依存パッケージも不要です。ぬり絵の地球儀（大陸は太い輪郭で、大陸名と海洋名付き、3方向から表示）、世界地図、「わたしの国」（国の輪郭、首都の星印、国旗を描く枠）、指定した日時の昼と夜（パッケージ内で求めた太陽の位置から境目の線を引き、白黒印刷で見やすいように夜側に斜線を入れます）、季節（3月と9月の春分と秋分、6月と12月の夏至と冬至の地球を23.4度傾け、北緯45度での昼の長さを表示します）があります。用紙は A4、US Letter、A3、Tabloid、言語は英語または日本語を選べます。太い線と大きい文字（`kid`）、または細い線と小さい文字（`normal`）を選べます。デモの[シートのページ](https://johnmorrisdotca.github.io/chikyu-earth/kids.html)には kazoku-ui のヘッダー（ブランド、題名、名前欄）とフッター（出典、バージョン、QR コード）、印刷・PDF 保存の機能があります。GitHub Pages のビルドで作った、すぐに使える [PDF](https://johnmorrisdotca.github.io/chikyu-earth/pdf/) もあります。[ガイド](printable-sheets.md)もご覧ください。

```ts
import { dayNightSvg, globeSheetSvg, terminator } from "@johnmorrisdotca/chikyu-earth/sheets";

const room = { widthMm: 184.6, heightMm: 180 };
console.log(globeSheetSvg("americas", { ...room, lang: "en" }).includes("North"));
console.log(dayNightSvg(Date.UTC(2026, 5, 21, 12), room).includes('data-sun="0.'), terminator(Date.UTC(2026, 5, 21, 12), 12).length);
```
