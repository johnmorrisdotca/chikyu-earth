---
title: 使用例、コード作成ツール、API
section: explanation
order: 37
description: 使用例、コード作成ツール、パッケージが公開するものをまとめています。
---

## 使用例

この README の `ts` ブロックのうち `no-run` が付いていないものはすべて、npm が梱包したパッケージで型チェックと実行を行います（`pnpm test:readme`）。

```ts
import { COUNTRIES, countryList } from "@johnmorrisdotca/chikyu-earth";

COUNTRIES.features.length; // 177
countryList().find((country) => country.alpha2 === "CA")?.ja; // "カナダ"
```

東京を中心とし、経線・緯線を付けた地球儀を文字列で描く例です。

```ts
import { globe } from "@johnmorrisdotca/chikyu-earth";

const svg = globe({ size: 240, style: "thick", centre: { lon: 139.7, lat: 35.7 }, graticule: true });
if (!svg.startsWith("<svg")) throw new Error("not an SVG");
```

時刻から地球の回転を求める例です。

```ts
import { centreRotation, rotationAt, SIDEREAL_DAY_MS, spinAt } from "@johnmorrisdotca/chikyu-earth";

const tokyo = { lon: 139.7, lat: 35.7 };
console.log(centreRotation(tokyo), rotationAt(tokyo, SIDEREAL_DAY_MS / 2, 0), spinAt(SIDEREAL_DAY_MS / 4));
```

共通コントローラーのカメラの設定が投影にどう反映されるかを示す例です。

```ts
import { HOME_VIEW, projectionView } from "@johnmorrisdotca/chikyu-earth";

const view = projectionView({ lon: 0, lat: 0 }, 400, { ...HOME_VIEW, zoom: 2 });
console.log(view.scale, view.translate);
```

存在しない見た目を指定すると、エラーにならず既定の見た目になります。

```ts
import { cleanStyle, STYLE_NAMES } from "@johnmorrisdotca/chikyu-earth";

console.log(STYLE_NAMES, cleanStyle("neon"));
```

HTML で、経線・緯線付きの地球儀とリアルな地球を並べる例です。

```html
<chikyu-earth center="-79.38,43.65" look="line" graticule size="240"></chikyu-earth>
<chikyu-earth-realistic center="-79.38,43.65" time="2026-06-21T12:00Z" style="display: block; width: 240px"></chikyu-earth-realistic>
```

スクリプトを実行できないページでは、埋め込みページを iframe で表示します。

```html
<iframe src="https://johnmorrisdotca.github.io/chikyu-earth/embed.html?look=thick&center=10,30&graticule=1" title="The Earth" width="320" height="320" style="border:0"></iframe>
```

## コード作成ツール

[コード作成ツール](https://johnmorrisdotca.github.io/chikyu-earth/builder.html)は1画面で使え、デモの「自分のページに入れる」と同じシリーズ共通の `<kazoku-embed-panel>` です。中心にする場所、見た目、経線・緯線、大きさを選び、ページの作り方（CDN から読み込む HTML、モジュール、React、Vue、Angular、Svelte、iframe）を選んでコードをコピーします。コードの横の絵は同じ設定から作られ、その下に「埋め込みページを開く」と「ドキュメントを読む」のリンク、出典が表示されます。ガイドと同じコードが出力されます。

<p align="center"><img alt="The code builder: the ten places, the three looks, the graticule, four sizes, seven tabs for each way a page is made, a picture of the globe and the code to copy" src="../../images/builder-desk.png" width="640"></p>

## API

リファレンスは、ソースのドキュメントコメントから作ったサイトです。どのエクスポートにも、概要、引数、戻り値、サイトのビルド時に実行される例があります。[リファレンスを開く](https://johnmorrisdotca.github.io/chikyu-earth/docs/)。

| エントリーポイント | 内容 |
| --- | --- |
| `@johnmorrisdotca/chikyu-earth` | `globe`、`COUNTRIES`、`countryList`、見た目の設定、回転と表示の計算を含む純粋な部分です。ブラウザーは不要です。 |
| `.../element` | `<chikyu-earth>`. |
| `.../realistic`, `.../realistic/element` | 宇宙から見た地球です。要素には `three` が必要です。 |
| `.../markers` | `attachMarkers` と、純粋な投影、クラスタ、ラベルの処理です。 |
| `.../space`, `.../space/element` | 太陽、月、惑星です。`astronomy-engine` と `three` を使います。 |
| `.../space/no-cultures`, `.../realistic/no-cultures` | 同じ2つの要素で、空の文化は IAU のものだけを使います。`hoshi-stars/cultures` 以下をビルドに含めません（[ガイド](sky-names.md)）。 |
| `.../satellites` | 衛星グループの SGP4 計算です。`satellite.js` を使います。 |
| `.../meteors` | その年の流星群と、流星がいつ、どこに落ちるかを扱います。DOM も依存パッケージも不要です。 |
| `.../door` | データの入口です。独自の地図と軌道データのソースをライセンスや出典とともに扱えます。`creditLine` とパッケージのソースも含みます。DOM も依存パッケージも不要です。 |
| `.../passes`, `.../passes/element` | ある場所を通る衛星の予報、空の図、`<chikyu-passes>` です。`satellite.js` を使います。 |
| `.../flat`, `.../flat/define` | 衛星グループの情報と軌道面（依存パッケージ不要）、および平面の世界地図に衛星を描く `<chikyu-flat>` です。要素には `satellite.js` が必要です。 |
| `.../track`, `.../track/define` | 1機の衛星の地上軌跡と夜側を表す数値、および chizu で小さな平面地図を描く `<chikyu-track>` です。要素には `satellite.js` が必要です。[ガイド](ground-track.md)もご覧ください。 |
| `.../catalogue` | 地球の軌道上にある物体のカタログの純粋な部分です。軌道要素から求める軌道の区分、物体の種類、色、凡例、衛星群、最大20万件を収録できるパック形式のファイルを扱います。データは含まず、DOM も依存パッケージも不要です。 |
| `.../sheets` | 地球儀、世界地図、国、昼と夜、季節を印刷できる SVG です。 |
| `.../place` | 指定した地点の国、大陸、海、または最寄りの都市を調べます。 |
| `.../photos` | NASA GIBS の画像のアドレス、試せる日付、出典です。 |
