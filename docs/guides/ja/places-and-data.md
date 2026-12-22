---
title: 現在地と外部データ
section: how-to
order: 34
description: 現在地とお気に入りの場所、データの入口から渡す外部データを説明します。
---

## 現在地と地球上の場所

`<chikyu-earth>`、`<chikyu-earth-realistic>`、`<chikyu-space>` の `route` は2地点を結ぶ線（`lon,lat,lon,lat`）を描きます。`routeInfo` では、地球の実際の形に沿った正確な距離、大圏距離、方位、時速900 km での飛行時間が分かります。線は設定するまでは表示されず、静止中は描画しません（[ガイド](routes.md)）。

`<chikyu-space>` と `<chikyu-earth-realistic>` の `places` は、地表に立つ光の柱、ピン、リング（`places-look`）で地球上の場所を示します。目印は地球と一緒に回り、裏側では隠れ、夜側では暗くなります。`kind: "here"` は見る人の現在地を明るくゆっくり明滅させ、お気に入りは控えめに表示します。それぞれ `color` で色を指定できます。最大5,000件までで、表示範囲に入る最初の32件には名前を添え、残りはリングとして1回の描画で表示します。密集している場所は件数付きでまとめ、`goToPlace(id)` で1か所に向きを変えます。宇宙ビューの `flyTo(lat, lon, { height, phase })` は、カメラの現在の高度で移動してから、指定の場所の上空まで降ります。陸上で `tiles-finer` を使うと30 km、それ以外では400 km です。移動中に `flyTo` や `goToPlace` を呼ぶと止まらずに進路が変わり、見る人が操作するとその場で止まります。動きを減らす設定ではすぐに着きます。名前は重ならず、静止中は描画しません。場所ごとに `layer`（`place-layers` で切り替え）、`size`、`look`、`namePriority` を設定できます。たとえば港の目印を低くして、都市名を優先できます。場所を押すと `id` と `kind` を含む `chikyu-place-click` が送られます。`P` や `Shift`+`P` で場所を切り替えたあとに `Enter` を押しても同じです。選んだ場所はリングで示され、スクリーンリーダーが名前を読み上げます。`here-city`（既定では無効）は `here` の場所に100 km 以内で最も近い都市の名前をページの言語で表示します。そのときだけ kuni を読み込みます。パッケージは見る人の現在地を尋ねず、保存も送信もしません。位置が必要なときは、ページ側でボタンなどが押されたときに尋ね、まず `nearby` で位置を丸めます（[ガイド](places.md)）。

ページ独自の目印一覧（たとえば、そのサイトに載せる火球の一覧）も、同じプロパティ `places = [{ id, lat, lon, size, label, color }]` で渡せます。`size` は CSS ピクセルで表したリングの半径（1.5〜14）で、ページ側の数値に合わせて目印の大きさを決められます。ページが一覧を設定するまでは描画しません。見えている目印は `label` 付きのものから順に最初の32件を選び、それ以降をリングとして1回で描きます。地球の裏側にある目印は描画されず、押すこともできません。押すと `id` を含む `chikyu-place-click` が送られます。名前は都市名や `keepOut` に重ならないようにします（[ガイド](page-marks.md)）。`<chikyu-earth>` では代わりに `attachMarkers` を使います。

```html
<chikyu-space places='[{"id":"me","lon":-79.4,"lat":43.7,"label":"You are here","kind":"here"}]'></chikyu-space>
```

## 外部データ：データの入口

描画はパッケージが行い、データはページ側で用意します。`@johnmorrisdotca/chikyu-earth/door` は、より細かい地球の地図や衛星の軌道データ一覧を**ソース**として受け取ります。ソースは、誰のデータを表示しているかを画面でいつでも示せるように、ライセンスと出典を持つ小さなオブジェクトです。ソースを渡さなければ、従来どおりパッケージの画像とタイルで地球を描きます（`OWN_SOURCES` は `NOTICE.md` から作られ、非営利のみ、または同一条件での共有を求める素材は含みません）。自分で用意するソースには、どちらの条件が付いていてもかまいません。その条件は、出典表示でライセンスと並んで表示されます。

```js
import { createSourceBook, creditLine, mapKeys, mergeElementSets, ownCredit } from "@johnmorrisdotca/chikyu-earth/door";

// A map of your own: here a day picture with no pictures behind it, only the keys it would answer. A real one fetches tiles, and says whose they are and under what licence.
const info = (id, name) => ({
  id,
  name: { en: name, ja: "私のデータ" },
  credit: { en: `${name}, A. Person (2026)`, ja: `私のデータ（A. Person、2026年）` },
  licence: { name: "CC BY-NC 4.0", url: "https://creativecommons.org/licenses/by-nc/4.0/", nonCommercial: true },
  url: "https://example.org/mine",
  retrieved: "2026-11-11",
});
const myMap = {
  kind: "tiles",
  layer: "day",
  info: info("my-map", "My map"),
  need: (place, detail) => mapKeys(place, detail, undefined, "mine/"),
  load: async () => ({ width: 512, height: 512, image: { width: 512, height: 512 } }),
  bytes: (tile) => tile.width * tile.height * 4,
};

// An element keeps a book like this one: `earth.addSource(myMap)` is `book.addSource(myMap)`, and `passes.addSource(mine)` is the same for orbit data.
const book = createSourceBook();
book.addSource(myMap);
const mine = {
  kind: "records",
  info: info("my-orbits", "My orbits"),
  records: () => [
    { OBJECT_NAME: "ISS (ZARYA)", EPOCH: "2026-11-10T00:00:00", MEAN_MOTION: 15.49, ECCENTRICITY: 0.0007, INCLINATION: 51.6, RA_OF_ASC_NODE: 335.9, ARG_OF_PERICENTER: 339.3, MEAN_ANOMALY: 20.6, NORAD_CAT_ID: 25544, BSTAR: 0.0001, MEAN_MOTION_DOT: 0.0001, MEAN_MOTION_DDOT: 0 },
    { OBJECT_NAME: "Broken", EPOCH: "2026-11-10T00:00:00", MEAN_MOTION: Number.NaN, ECCENTRICITY: 0, INCLINATION: 0, RA_OF_ASC_NODE: 0, ARG_OF_PERICENTER: 0, MEAN_ANOMALY: 0, NORAD_CAT_ID: 1, BSTAR: 0, MEAN_MOTION_DOT: 0, MEAN_MOTION_DDOT: 0 },
  ],
};
book.addSource(mine);
await book.ready();
const sets = mergeElementSets(book.elementLists());
console.log(`${sets.length} element set kept, ${book.stats().records["my-orbits"].skipped} left out: ${sets[0].set.OBJECT_NAME}`);
console.log(`the day map answers ${book.mapSources("day")[0].need({ lonMin: -10, lonMax: 10, latMin: -5, latMax: 5 }, 8192).join(", ")}`);
const credits = [ownCredit("chikyu-pictures", 1), { source: myMap.info, own: false, used: 6 }];
console.log(creditLine(credits, "en"));
console.log(creditLine(credits, "ja"));

book.enableSource("my-map", false);
console.log(`${book.mapSources("day").length} day maps with the source off`);
```

`<chikyu-earth-realistic>` は地図のソースを、`<chikyu-passes>` は軌道データを受け取ります。`sources`、`addSource(source)`（その場で確認し、外すための関数を返します）、`removeSource(id)`、`enableSource(id, on)` を使えます。`data="own"` を指定すると外部のソースをすべて無視します。最後に描画したフレームに誰のデータが使われたかは、`credits()` と `chikyu-creditschange` で分かります。`earthTiles(base)` はパッケージのタイルフォルダーをソースにします（`tiles="..."` がこれにあたります）。`elementsFrom(url, info)` は指定したアドレスからソースを作り、接続先に負担をかけないように読み込みます。ビュー内のタイル全体の上限は72 MB で、同時に読み込むのは6つまでです。静止中はリクエストを送りません。従来の属性と関数はすべてそのまま使えます（[ガイド](data-door.md)）。
