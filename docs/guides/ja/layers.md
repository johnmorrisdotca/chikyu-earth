---
title: 名前、国境、経線と緯線
section: how-to
order: 33
description: 地球に書く名前、星と都市の名前、国境、経線と緯線と国名を説明します。
---

## 地球に名前を描く

`<chikyu-earth-realistic>` と `<chikyu-space>` の `body-label` は、地球の名前（`EARTH`、日本語ページでは `地球`）を地球儀に描きます。文字は地球と一緒に回り、文字越しに表面が見えます。シリーズ共通のラベル（kazoku-ui の `body-label`）で、共通の属性（`body-label` は `painted`、`etched`、`outline`、`burned` のいずれか。ほかに `body-label-strength`、`-repeat`、`-latitude`、`-facing`、`-font`、`-fallback-font`）と `bodyLabel` プロパティで設定します。既定では Microma JP を使い、塗装の見た目で強さは半分、表示は1か所で、地球と一緒に回ります。設定するまでは無効で読み込みも行わず、静止中は描画しません（[ガイド](body-label.md)）。

```js
import { BODY_LABEL_ATTRIBUTES, bodyLabelText, readBodyLabel } from "@johnmorrisdotca/chikyu-earth/realistic";

// The family's plain attributes: absent, no name; present, the family's own default (painted, half strength, once, on the equator).
const none = readBodyLabel(() => null);
const plain = readBodyLabel((name) => (name === "body-label" ? "" : null));
console.log(none, JSON.stringify(plain));

// A page's own choices, and the name in its language.
const mine = { "body-label": "etched", "body-label-strength": "0.8", "body-label-repeat": "both", "body-label-latitude": "55" };
console.log(JSON.stringify(readBodyLabel((name) => mine[name] ?? null)));
console.log(bodyLabelText("en"), bodyLabelText("ja"), BODY_LABEL_ATTRIBUTES.length);
```

天体と空のラベルには `MicromaJP-Regular.woff2` を使います。ひらがなとカタカナが入っており、漢字には代替フォントを使います。SIL Open Font License 1.1 の2件のライセンス表記は [NOTICE.md](../../../NOTICE.md#body-and-sky-labels) にあります。

## 星の名前と淡い星座線

`<chikyu-space>` と `<chikyu-earth-realistic>` の `star-names`、`star-names-magnitude`、`constellation-lines` は、ページが描く空に明るい星の名前と88星座のごく淡い線を重ねます。ポインターを重ねた星座は線を最大の濃さにし、名前も表示します。hoshi-stars の空のラベルと同じ属性名を使います。このオプションのピア依存関係は、いずれかの属性が設定されたときだけ読み込みます。名前には Microma JP を使い、ページの言語で表示します。他の名前と重ならず、地球、月、太陽の裏に隠れる名前は表示しません。静止中は描画しません（[ガイド](sky-names.md)）。

```html
<chikyu-space star-names="12" constellation-lines="0.16"></chikyu-space>
```

## 都市名

`<chikyu-earth-realistic>` と `<chikyu-space>` の `city-names` は、kuni の一覧から地球上の都市名を表示します。最初は首都を、画面で地球が大きくなると人口100万人以上の都市や大都市を、人口の多い順に表示します。名前はページの言語で表示し、日本語名が kuni にあれば日本語を使います。名前は重ならず、地球の裏側には表示しません。kuni はオプションのピア依存関係で、属性を設定したときだけ段階ごとに読み込みます。見た目は `cityNamesStyle` プロパティで設定できます。静止中は描画しません（[ガイド](city-names.md)）。

```html
<chikyu-earth-realistic city-names="24"></chikyu-earth-realistic>
```

地球に重ねるページ側のボックス（操作バー、カード、お知らせなど）に名前がかからないようにできます。`keepOut` プロパティには、要素の左上からの CSS ピクセルで表した長方形 `{ x, y, w, h }` のリストを渡します。名前も形式も `<wakusei-space>` と同じです。都市、国、海や大洋の名前がボックスに重なりそうなときは、空きがあれば位置をずらし、なければ表示を省きます。都市を示す点がボックスの下にある場合も、その名前は表示しません。プロパティでのみ設定でき、既定の空リストでは何も変わりません（[ガイド](city-names.md#ページのボックスを避ける名前)）。

```ts
import { keepOutBoxes, readKeepOut } from "@johnmorrisdotca/chikyu-earth/realistic";

const bar = readKeepOut([{ x: 0, y: 270, w: 400, h: 30 }]);
console.log(keepOutBoxes(bar)[0]!.top);
```

## 国境

`<chikyu-earth-realistic>` と `<chikyu-space>` の `borders` は、陸上の国境を、昼も夜も地球と一緒に回る細い線で描きます。指定したときだけ chizu の `world-geo`（Natural Earth 1:110m、パブリックドメイン、gzip 圧縮で44 kB）を読み込み、地球が大きくなるとより細かい `world-geo-detail`（1:50m）を使います。`borders="regions"` は、地球が見分けられる大きさになると、chizu の州や省などの境界（またはページが `borderData.regions` で渡す境界）を加え、`region-names` はその名前を表示します。線は種類ごとにまとめて1回で描き、静止中は描画しません（[ガイド](borders.md)）。

```html
<chikyu-earth-realistic borders="countries"></chikyu-earth-realistic>
```

## 経線・緯線と国名

`<chikyu-earth-realistic>` と `<chikyu-space>` の `grid` は地球に経線と緯線を描きます。画面で地球が小さいときは30度間隔、大きくなると15度間隔です。赤道、回帰線、極圏、本初子午線を目立たせ、昼側では明るく、夜側では暗く描きます。`country-names` は、見えている各国の部分の中央に、ページの言語で国名を表示します（chizu の英語名と日本語名）。ほかの名前と重ならず、地球の裏側には表示しません。どちらも設定するまでは無効です。経線・緯線はまとめて1回で描き、静止中は描画しません（[ガイド](grid-and-country-names.md)）。

```html
<chikyu-earth-realistic grid country-names></chikyu-earth-realistic>
```
