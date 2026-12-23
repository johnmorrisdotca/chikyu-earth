---
title: 目印、操作、要素、データ
section: how-to
order: 36
description: 目印、ビューの操作、文字列としての描画、要素の属性、データを説明します。
---

## 目印

どちらの見た目でも、`[lon, lat]` で指定した場所にラベル、色、アイコンを付けて目印を置けます。グループごとに表示・非表示を切り替えられます。Chikyu に場所のデータは同梱されていません。自分で置いた目印は地球儀と一緒に動き、裏側では薄くなります。ラベルを置く場所を調整し、目印が密集したらクラスタにまとめます。ホバー、クリック、キー操作では、渡したデータを含むイベントが発生します。何千件でも canvas での描画は1回で、ラベルには24個のボタンを使い回します。[docs/markers.md](../../markers.md) もご覧ください。

```ts no-run
import "@johnmorrisdotca/chikyu-earth/element";
import { attachMarkers } from "@johnmorrisdotca/chikyu-earth/markers";

const markers = attachMarkers(document.querySelector("chikyu-earth")!);
markers.add({ id: "tokyo", lon: 139.69, lat: 35.69, label: "Tokyo", group: "Cities" });
```

## 操作

各要素には共通の [kazoku-ui の操作機能](https://github.com/johnmorrisdotca/kazoku-ui)が組み込まれているので、操作バーがなくても、どのビューでもズーム、移動、回転ができます。ドラッグで回し、ズーム後は移動できます。タッチでのピンチ、Ctrl を押しながらのホイール操作でズームできます。全体表示でホイールだけを回すとページがスクロールします。要素にフォーカスがあるときは、矢印キーと `+`、`-`、`0` が使えます。`controls="none"` で操作を無効にし、`zoom-min` と `zoom-max` でズームの範囲を変えられます。Chikyu はズームや回転、ドラッグのための独自の操作部品を描きません。

| 要素 | ズームの範囲 | 上限・下限の理由 |
| --- | --- | --- |
| `<chikyu-earth>` | 0.1〜20倍 | Natural Earth 1:110m の輪郭をズームするたびに描き直します。20倍では画面の横幅が約640 km に相当し、海岸線は数本の直線になります。 |
| `<chikyu-earth-realistic>` | 0.1〜5倍、`tiles` が見つかれば40倍（レベル4までのタイルなら20倍） | パッケージの画像は幅4096ピクセルまでで、いちばん細かいタイルはその最大8倍です。 |
| `<chikyu-space>` | 100万分の1〜2.5倍、天体に乗ると0.5〜40倍 | ズームはカメラの距離で決まります。太陽系全体には100万分の1が必要です。近づいたとき、地球の画像とテクスチャがくっきり見えるのは2.5倍までです。 |

詳しくは[ズーム、移動、回転](zoom-and-pan.md)をご覧ください。ボタン、スライダー、自動回転、アドレスへの反映を使うには、要素に `id` と `tabindex` を付け、操作バーを追加します。操作はバーが引き受け、ページがバーのイベントを反映します。

```html
<chikyu-earth id="earth" size="420" tabindex="0"></chikyu-earth>
<kazoku-view-controls id="controls" for="earth" address grab-radius="fit" controls="advanced" tilt-max="90" speed="0.004178" autoplay></kazoku-view-controls>
```

```ts no-run
import "@johnmorrisdotca/chikyu-earth/element";
import "@johnmorrisdotca/kazoku-ui/view-controls/define";
import type { ViewChangeDetail } from "@johnmorrisdotca/kazoku-ui/view-controls/element";

const earth = document.querySelector("chikyu-earth")!;
document.getElementById("controls")!.addEventListener("kazoku-viewchange", (event) => {
  const { yaw, tilt, zoom, panX, panY, final } = (event as CustomEvent<ViewChangeDetail>).detail;
  earth.setView({ yaw, tilt, zoom, panX, panY }, final);
});
```

値は次のように対応します。`rotate([lambda0 + yaw, phi0 + tilt])`、`scale(baseScale * zoom)`、`translate([cx + panX, cy + panY])`。`lambda0` と `phi0` は最初の中心点です。正面表示にすると最初の向きに戻ります。自動回転は毎秒 `0.004178` 度で、1恒星日で360°回ります。動きを減らす設定をしている人には kazoku-ui が自動回転を止め、ドラッグやズームで自動回転が止まったり初期化されたりすることはありません。

## 文字列として描く

`globe()` は SVG のマークアップを返します。サーバー、ビルド処理、テストでも、DOM なしで同じ地球儀を描けます。

```ts
import { globe } from "@johnmorrisdotca/chikyu-earth";

const svg = globe({ size: 320, rotation: [-139.7, -35.7], style: "line" });
```

回転には d3-geo の `rotate` に渡す2つの値を使います。`[-longitude, -latitude]` でその場所が中心になります。`rotate.ts` の `SIDEREAL_DAY_MS`、`spinAt(ms)`、`centreRotation(point)`、`rotationAt(centre, now, start)` が時刻に関わる計算を担います。

## 要素

| 属性 | 役割 | 既定値 |
| --- | --- | --- |
| `size` | 正方形の SVG の幅と高さをピクセルで指定します。 | `320` |
| `center` | 中心を `"longitude,latitude"` で指定します。この要素はブラウザーに見る人の現在地を尋ねません。必要なら、ページ側でボタンなどが押されたときに尋ねて `center` を設定します。 | `0,0` |
| `look` | `line` または `thick` です。`style` は以前の属性名です。フレームワークが `style` を CSS として扱うため、フレームワークでは `look` を使ってください。 | `line` |
| `graticule` | 国の下に薄い経線・緯線を描きます。 | オフ |
| `controls` | `none` を指定すると、要素のドラッグ、ピンチ、ホイール、キー操作を無効にします。 | オン |
| `zoom-min`, `zoom-max` | 要素本来のズーム範囲（0.1〜20）を上書きします。 | 0.1, 20 |

`setView(view, final = true)` は共通コントローラーの `{ yaw, tilt, zoom, panX, panY }` を反映します。呼び出すたびに状態を更新します。操作中に負荷の小さい相対変換を行うには `final: false`、投影を計算し直して描画するには `final: true` を渡します。`projectionView(centre, size, view)` は同じ対応付けを行う純粋な関数です。基準の経度に `yaw` を足し、基準の緯度から `tilt` を引きます。`zoom` は縮尺に掛け、移動量は平行移動の値に加えます。そのため、正面表示は基準の中心点を向き、全体表示は平行移動なしの1倍になります。

## データ

地球儀が描く国はすべて [chizu](https://github.com/johnmorrisdotca/chizu) の `world-geo` エントリーポイント（`@johnmorrisdotca/chizu/world-geo`）から来ています。**Natural Earth** 1:110m（パブリックドメイン）の経度・緯度データに、chizu の英語名と日本語名が付いています。実行時の取得はありません。`COUNTRIES` はその GeoJSON（南極を含む177件の地物）で、`countryList()` は名前とコードだけを返します。`alpha2` は2文字コードで、コソボは `XK`、コードのない北キプロスとソマリランドは `null` です。

```ts
import { countryList } from "@johnmorrisdotca/chikyu-earth";

countryList().find((c) => c.alpha2 === "JP"); // { name: "Japan", ja: "日本", alpha2: "JP" }
```

より新しい輪郭を取り込むには `@johnmorrisdotca/chizu` を更新します。このリポジトリにデータファイルはありません。
