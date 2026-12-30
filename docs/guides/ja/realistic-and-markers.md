---
title: リアルな地球と目印
section: how-to
order: 7
description: 宇宙から見た地球を表示し、どちらの地球儀にも好きな場所の目印を付けます。軽さを保つ制限も説明します。
---

どちらも任意で、import しなければ何も負担になりません。別のエントリーポイントになっています。

## 宇宙から見た地球

`<chikyu-earth-realistic>` は、選んだ日時の本物の太陽で、昼と夜の面を描きます。街の明かり、海の太陽の反射、雲、縁の大気も入ります。[three.js](https://threejs.org) を、kazoku-ui の共有レンダラー経由で使います。このレンダラーはページ全体で WebGL のコンテキストを1つだけ持つので、任意の依存パッケージ `three` を入れてください (kazoku-ui は chikyu-earth と一緒にインストールされます)。

```sh
npm install three @johnmorrisdotca/kazoku-ui
```

```ts no-run
import type { ChikyuEarthRealistic } from "@johnmorrisdotca/chikyu-earth/realistic/element";

const earth = document.createElement("chikyu-earth-realistic") as ChikyuEarthRealistic;
earth.setAttribute("center", "139.7,35.7");
earth.setAttribute("time", "2026-06-21T03:00Z");
earth.setAttribute("texture-base", "/textures/");
document.body.append(earth);
```

`texture-base` は、パッケージの画像があるフォルダーです。`node_modules/@johnmorrisdotca/chikyu-earth/dist/textures/` を自分のサイトにコピーしてください (合計 1.6 MB。拡大の程度に合った大きさの画像だけを読み込み、要らなくなると解放します)。CDN から使うときは [CDN のガイド](html-and-cdn.md#リアルな地球) を見てください。

約 5 倍より近づいてもぼやけないようにするには、`tiles` (地図タイルのフォルダー。[近づいてもくっきり見える地球のタイル](earth-tiles.md)を見てください) を足します。要素は見える範囲のタイルだけを読み込み、ページは 40 倍までの拡大を許せます。

送る JavaScript を減らすには、three.js のうち要素が使う部分だけを渡します。

```ts no-check
import { setThreeLoader } from "@johnmorrisdotca/chikyu-earth/realistic/element";

setThreeLoader(() => import("./three-subset"));
```

`three-subset.ts` は、`"three"` から `BackSide`、`BufferAttribute`、`BufferGeometry`、`ClampToEdgeWrapping`、`Group`、`LinearFilter`、`LinearMipmapLinearFilter`、`Mesh`、`OrthographicCamera`、`RepeatWrapping`、`Scene`、`ShaderMaterial`、`Texture`、`Vector3`、`WebGLRenderer` を再エクスポートするファイルです。くわしい説明と制限は [docs/realistic.md](../../realistic.md) にあります (英語)。

背景に使うときは、画面に必要な細かさまでにします。`max-ratio="1"` (または `0.5`。半分の大きさで描いて、拡大して表示します) を付けると、ページ全体のキャンバスの細かさに上限がかかります。この値は、要素がページに入るときに読み込まれます。

要素は、スタイルを constructable stylesheet として書き込みます。そのため、`style-src 'self'` のページでも、ハッシュを足す必要はありません。ページがすでに kazoku-ui の共有レンダラーで別のものを描いているときは、最初の要素がページに入る前にそのレンダラーを渡してください。ページの WebGL コンテキストは 1 つのままです。

```ts no-run
import { createSharedRenderer } from "@johnmorrisdotca/kazoku-ui/renderer";
import { setSharedRenderer } from "@johnmorrisdotca/chikyu-earth/realistic/element";

setSharedRenderer(createSharedRenderer({ load: () => import("three") }));
```

## 目印

どちらの見た目にも、`[lon, lat]` の位置に、ラベル、色、アイコン付きの目印を付けられます。グループごとに表示と非表示を切り替えられます。Chikyu は場所のデータを持っていません。場所は自分で用意します。目印は地球儀と一緒に動き、裏側では薄くなり、ラベルの場所を空け、混み合うとまとまり、ホバー、クリック、キーボードのイベントで、自分のデータを渡します。

```ts no-run
import "@johnmorrisdotca/chikyu-earth/element";
import { attachMarkers, type MarkerEventDetail } from "@johnmorrisdotca/chikyu-earth/markers";

const earth = document.querySelector("chikyu-earth")!;
const markers = attachMarkers(earth);
markers.add({ id: "tokyo", lon: 139.69, lat: 35.69, label: "Tokyo", group: "Cities" });
earth.addEventListener("chikyu-marker-click", (event) => {
  const { marker } = (event as CustomEvent<MarkerEventDetail>).detail;
  console.log("chose", marker?.label);
});
```

目印は、何千か所でも描画1回で済み、ラベルは最大 24 個のボタンを使い回します。リアルな地球では、目印のラベルは要素自身の場所の名前と目印を避け、都市、星、星座の名前は目印のラベルを避けます。リファレンスの [attachMarkers](api:attachMarkers) と、[docs/markers.md](../../markers.md) (英語) を見てください。

## 領域、線、タイムゾーン

地球の一部に色を付けたり、線を引いたりできます。どちらの地球儀でも使えます。色や線は目印の下に表示され、地球儀と一緒に回ります。

```ts no-run
import { attachAreas, type AreaClickDetail } from "@johnmorrisdotca/chikyu-earth/areas";
import { loadZoneAreas, offsetColor, utcOffset } from "@johnmorrisdotca/chikyu-earth/time-zones";

const earth = document.querySelector("chikyu-earth")!;
const areas = attachAreas(earth);
const zones = await loadZoneAreas();
areas.set(zones.map((zone) => ({ id: zone.id, shape: zone.shape, fill: offsetColor(utcOffset(zone.zone, new Date())), data: zone })));
earth.addEventListener("chikyu-area-click", (event) => {
  const { lon, lat, area } = (event as CustomEvent<AreaClickDetail>).detail;
  console.log(area?.id ?? "海", lon, lat);
});
```

- **GeoJSON の図形なら何でも使えます。** 面は `fill` で塗りの色を、線は `line` で色を、`width` で太さを指定します。デモのプレートの境界は、`@johnmorrisdotca/chizu/plates` の `PLATE_EDGES` をこの方法で描いています。
- **1 つの地球儀に層を 2 つ重ねられます。** 新しい層が上になります。押すと層ごとにイベントが起こり、`detail.areas` でどの層かがわかります。
- **タイムゾーンには `@johnmorrisdotca/kuni` が必要です。** 国や州などがどのタイムゾーンを使うかは、Kuni のデータでわかります。時刻はブラウザが計算し、夏時間も反映します。
- **境界線は簡略化しています。** 境界の近くの町は、隣のタイムゾーンの色になることがあります。インドネシア、コンゴ民主共和国、モンゴルは、実際の境界に近い直線で分けています。
- **中国は、法律で定められた 1 つのタイムゾーンです。** 海の上で船が使うタイムゾーンは、`seaZone(lon)` で調べられます。

## 地球の上に立つ 3D モデル

three.js で作ったものを、リアルな地球の地面に、実物よりずっと大きく立てられます。塔、家、旗など、何でもかまいません。立てたものは地球儀と一緒に回り、裏側では地球に隠れます。

```ts no-run
import { BoxGeometry, Mesh, MeshStandardMaterial } from "three";
import { attachStanding, type StandingClickDetail, type StandingElement } from "@johnmorrisdotca/chikyu-earth/standing";

const earth = document.querySelector("chikyu-earth-realistic") as StandingElement;
const standing = attachStanding(earth, { apartPixels: 15 });
standing.add({
  id: "tower",
  lon: 2.2945,
  lat: 48.8583,
  height: 0.15, // 地球の半径を 1 とした高さ。約 950 km
  tall: 4, // 3D モデル自体の高さ (モデル内の単位)
  object: () => new Mesh(new BoxGeometry(1, 4, 1).translate(0, 2, 0), new MeshStandardMaterial({ color: "#c96" })),
});
earth.addEventListener("chikyu-standing-click", (event) => {
  const { id } = (event as CustomEvent<StandingClickDetail>).detail;
  standing.set({ first: id }); // 選んだものは、混み合う場所でも表示します
});
```

- **傾けて表示します。** 地球儀の真ん中では、まっすぐ立てると屋根しか見えません。そのため、真ん中に近いものは画面の上のほうへ傾けます。`lean: 0` にすると傾きません。
- **重ならないようにします。** 2 つのモデルが近すぎるときは、先に追加したほうだけを表示します。ある程度まで拡大すると、それ以上は大きくならず、間隔だけが広がります。
- **見る人の側から、いつも光が当たります。** 夜の面にあっても見えます。
- **three.js の一部だけを渡すときは、ライトも入れてください。** `setThreeLoader` で渡す部分に、`AmbientLight` と `DirectionalLight` を足します。
- **キーボードでは選べません。** 同じ場所に[目印](#目印)を付けるか、その場所の一覧を用意してください。
