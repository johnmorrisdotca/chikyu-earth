---
title: アーキテクチャ
section: explanation
order: 11
description: 平面の地球儀、宇宙から見た地球、目印、宇宙の表示がどう組み合わさっているか、どこが純粋でどこが任意かを説明します。
---

Chikyu Earth の中核は線画の地球儀です。ほかの表示や計算には別々のエントリーポイントがあり、ページで使うものだけを読み込めます。

## 中核：純粋な関数と小さな要素

`globe(options)` は SVG の文字列をひとつ返します。正射図法の円盤、その上の国の輪郭、縁取りです。この関数は純粋で、時計も DOM も使わず、同じオプションなら同じマークアップを返します。そのため、サーバーでも、テストでも、要素の中でも動きます。

```ts
import { COUNTRIES, globe } from "@johnmorrisdotca/chikyu-earth";

const svg = globe({ size: 240, style: "thick", centre: { lon: 139.7, lat: 35.7 }, graticule: true });
console.log(svg.startsWith("<svg"), COUNTRIES.features.length, "countries");
```

計算用のエントリーは、chizu に含まれる `world-geo` の輪郭（Natural Earth、1億1千万分の1、パブリックドメイン）を読み込み時に一度だけ整形します。投影には d3-geo を使います。ブラウザー用の要素は、操作に kazoku-ui も使います。

## 見た目は表の1項目

見た目で変わるのは線と塗りだけで、形は変わりません。`STYLES` には `line` と `thick` の項目がひとつずつあり、色は同じファミリーのほかの図と同じです。それ以外の値は初期値に戻されます（`cleanStyle`）。

```ts
import { cleanStyle, DEFAULT_STYLE, STYLE_NAMES } from "@johnmorrisdotca/chikyu-earth";

console.log(STYLE_NAMES, cleanStyle("neon"), DEFAULT_STYLE);
```

## ビューはカメラで、投影に対応づけられる

共有のビューコントロール（kazoku-ui）は、カメラ `{ yaw, tilt, zoom, panX, panY }` を伝えてきます。`projectionView` はそれを d3-geo の正射投影に対応づけます。yaw は基準の経度から地球を軸まわりに回し、tilt は基準の緯度から極の方へ傾け、zoom は拡大率を掛け、pan は平行移動を足します。yaw、tilt、pan がなければ、ビューは基準の中心になり、Fit は zoom が1の状態です。この対応づけは純粋で、単独でテストされています。

```ts
import { HOME_VIEW, projectionView } from "@johnmorrisdotca/chikyu-earth";

const view = projectionView({ lon: 139.7, lat: 35.7 }, 420, { ...HOME_VIEW, yaw: 30, zoom: 2 });
console.log(view.rotation, view.scale, view.translate);
```

## 地球自身の速さ

自動で回すときの速さは選べません。地球自身の速さを使います。恒星日は23時間56分4.0905秒なので、地球儀は毎秒0.004178度で回り、実際の時間と合います。表示の操作の速さのボタン（0.5×、1×、2×）は、この速さの倍率で、1×が地球自身の速さです。宇宙の見た目の時間の速さも同じボタンで、実際の時間の何倍かを選びます。

```ts
import { DEGREES_PER_MS, SIDEREAL_DAY_MS, spinAt } from "@johnmorrisdotca/chikyu-earth";

console.log((SIDEREAL_DAY_MS / 3_600_000).toFixed(4), "hours;", (DEGREES_PER_MS * 1000).toFixed(6), "degrees a second;", spinAt(SIDEREAL_DAY_MS / 4), "degrees in a quarter day");
```

## 要素は必要なときだけ描く

`<chikyu-earth>` は状態を持ち、何かが変わったときだけ再描画を求めます。読者が地球儀を回している間は、変形をかけながら、1 秒に最大 30 回まで描き直します。操作が終わると、SVG 全体を描き直します。スタイルは constructable stylesheet としてシャドウルートに書き込まれるので、厳格なコンテンツセキュリティポリシー（`style-src 'self'`）でも許可されます。

## 地球儀、目印、宇宙ビュー

| エントリーポイント | 加わるもの | 必要なもの |
| --- | --- | --- |
| `/realistic` と `/realistic/element` | 宇宙から見た地球：本物の太陽による昼と夜、街の明かり、海の太陽の反射、雲、大気。 | `three` |
| `/markers` | `attachMarkers`：どちらの地球儀にも目印、まとめ表示、ラベルを付けます。投影、まとめ、ラベルの配置は純粋です。 | 追加なし |
| `/space` と `/space/element` | `<chikyu-space>`：ある日時の地球、月、太陽、惑星の位置。 | `three`、`astronomy-engine` |
| `/satellites` | 軌道要素（SGP4）から求める人工衛星の位置と、動く天体にカメラを載せる機能。 | `satellite.js` |

純粋な部分はどれもサーバーで読み込めます。three.js を使う部分は、kazoku-ui の**共有レンダラー**を通ります。WebGL コンテキストはページにひとつで、どの要素が描いても同じものを使い、最後の要素がページから外れて1秒後に解放されます。宇宙の表示と人工衛星は、毎フレーム計算し直す代わりに、1秒離れた2つの計算結果のあいだを補間します。

## データと描画

- モジュールの読み込み後、線画の地球儀は同梱の国の輪郭と名前を使い、通信せずに描画します。[外部データ](data-door.md)、[地球画像のタイル](earth-tiles.md)、[オーロラ予報](aurora.md)には、それぞれ読み込みの条件があります。
- 静止中、画面外、非表示のタブでは描画を止めます。キャンバスは1辺4096ピクセル、合計600万ピクセルまでです。[軽さを保つしくみ](how-it-works.md)を参照してください。
- 見た目は `look` 属性で指定します。`style` 属性は CSS 用です。

制限の全体は[軽さを保つしくみ](how-it-works.md)に、各層は[リアルな地球と目印](realistic-and-markers.md)にあります。

## 開発時のチェック

`pnpm check` は Biome、TypeScript の厳密な型チェック、Vitest の V8 カバレッジ付きテスト、ビルド、パッケージのチェックを実行します。カバレッジを確認するには `pnpm test:coverage` を実行します。カバレッジの下限は引き上げることだけができます。`pnpm test:demo` は Playwright でブラウザーを使い、スクリーンショットの比較や axe によるアクセシビリティ検査を行います。
