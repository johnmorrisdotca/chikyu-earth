---
title: 宇宙から見た地球、惑星、流星
section: how-to
order: 32
description: リアルな地球、太陽と月と惑星、流星を説明します。
---

## 宇宙から見た地球

本物のような地球を大きく見せられるページには、もう1つの見た目を使えます。実際の太陽の位置に合わせた昼と夜、街の明かり、海に映る太陽光、雲の層、地球の縁の大気を、kazoku-ui の共有レンダラーを通じて three.js で描きます。別のエントリーポイントなので、線画の地球儀だけを使うページには、追加の負担はありません。

<p align="center"><img alt="The Earth from space: Asia and the Pacific by day, with clouds and the sun glint" src="../../images/realistic-desk.png" width="560"></p>

```html
<script type="module">
  import "@johnmorrisdotca/chikyu-earth/realistic/element";
</script>
<chikyu-earth-realistic center="139.7,35.7" time="2026-06-21T03:00Z" texture-base="/textures/"></chikyu-earth-realistic>
```

オプションのピア依存関係 `three` と、`dist/textures/` にある NASA の画像が必要です。パッケージは共有レンダラーと操作のために `@johnmorrisdotca/kazoku-ui` をインストールします。変化がなければ描画せず、変化があるときも1つの WebGL コンテキストで毎秒30回まで描きます。ズームに合わせて大きなテクスチャを使い、あとで解放します。`tiles="/tiles/"`（NASA の地図タイルのフォルダー。[設定方法](earth-tiles.md)）を指定すると、表示範囲内の細かいタイルだけを読み込むので、40倍まで拡大してもくっきり見えます。`tiles-finer="gibs"`（既定では無効）を指定すると、そのタイルより拡大した場合にだけ NASA の画像サービスから日ごとの画像を取得し、表示中は出典を記載します。`speed="86400"`（1秒で1日。`<chikyu-space>` と同じ属性名）を設定すると、表示された日時から時計が進み、太陽、夜側、雲がそれに合わせて動きます（[ガイド](time-and-play.md)）。`immersive` はウィンドウ全体に表示し、`camera="space"` は星空にカメラを固定して、その下で地球が回るようにします。この地球では、すべての衛星グループを一度に描くこともできます（[ガイド](full-screen-and-camera.md)）。機能全体、処理の上限、テストは [docs/realistic.md](../../realistic.md) にあります。どちらの3D地球でも、[オーロラ](aurora.md)を有効にすると、NOAA SWPC の最新予報を表示できます。

## 太陽、月、惑星

`<chikyu-space>`（`@johnmorrisdotca/chikyu-earth/space/element`）は、指定した日時の位置に地球、月、太陽、惑星、冥王星を置きます。[wakusei-planets](https://github.com/johnmorrisdotca/wakusei-planets) が入っていれば、実際の天体をその衛星と一緒に描きます（[ガイド](the-real-planets.md)）。光に合わせて月の満ち欠けと地球の昼側を描き、距離を縮めた見やすい縮尺と、天体間の空間の広さが分かる実際の縮尺を選べます。時間は前にも後ろにも進められます。デモには「再生」「一時停止」「もとの日付へ」のボタンがあり、`chikyu-timechange` イベントを使うと日付欄も連動できます（[ガイド](time-and-play.md)）。地球から太陽系全体までズームできます。位置は astronomy-engine（MIT）がブラウザー内で計算します。[docs/space.md](../../space.md) もご覧ください。太陽系は wakusei-planets が担当するため、このビューはそちらへ移行中です。このパッケージには地球とその衛星が残ります（[2つのパッケージに分ける理由](two-packages.md)）。

<p align="center"><img alt="The solar system on 2 November 2026 in the compressed scale: orbits round the Sun, the planets named" src="../../images/space-solar.png" width="420"></p>

## 流星

`<chikyu-earth-realistic meteors>` と `<chikyu-space meteors>` は、宇宙から見た流星を描きます。高度80〜120 km の短い光の筋で、夜側と薄明の場所に限り、活動中の流星群の放射点の下では数が増えます。時計が進んでいる間だけ表示します。1本ずつの場所と時刻はランダムに決まり、そのことを絵の下に表示します。数、落ちる場所、高度、流星群の日付は実際の値です。`meteors-strength`（0〜1、プロパティは `meteorsStrength`、既定値は1）を下げると、筋が少なく淡くなり、0では表示されません。実際の数値は変わりません。流星群は国際流星機構の2026年の作業用リストに載っている37件です。それぞれ IAU コードで母天体に結び付け、IAU 流星データセンターのリストと照合しています。流星群と出現頻度を計算する関数には、ブラウザーの要らない専用のエントリーポイントがあります（[ガイド](meteors.md)）。

```js
import { activeShowers } from "@johnmorrisdotca/chikyu-earth/meteors";

// The showers active on the night of the Geminids' maximum, strongest first.
for (const { shower, zhr } of activeShowers(Date.UTC(2026, 11, 14, 8))) console.log(`${shower.name}: ${zhr.toFixed(1)} an hour`);
```
