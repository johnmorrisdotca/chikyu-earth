<p align="center"><a href="https://johnmorrisdotca.github.io/chikyu-earth/"><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/johnmorrisdotca/chikyu-earth/main/docs/images/thumbnail-dark.png"><img src="https://raw.githubusercontent.com/johnmorrisdotca/chikyu-earth/main/docs/images/thumbnail.png" alt="Chikyu Earth: the globe as a line drawing over Europe and Africa, and as the realistic Earth over Asia with evening in the east." width="1200"></picture></a></p>

<h1 align="center">Chikyu Earth <sub>地球</sub></h1>

<p align="center"><strong>A line-drawn globe that turns at the Earth's own rate, centred on the place you give it.</strong><br>
Country outlines in the same thin-line style as Hako Devices and Uchusen Rockets: an orthographic disc, the countries drawn on it, and the rim. One SVG, no canvas.</p>

<p align="center" lang="ja"><strong>指定した場所を中心に、地球と同じ速さで回る線画の地球儀です。</strong><br>Hako Devices や Uchusen Rockets と同じ細い線で、正射投影の円盤に国の輪郭と地球儀の縁を描きます。SVG は1つで、canvas は使いません。</p>

<p align="center">Part of <strong>Space Program X (SPX)</strong>, the space packages: <a href="https://github.com/johnmorrisdotca/wakusei-planets">Wakusei Planets</a> · <a href="https://github.com/johnmorrisdotca/hoshi-stars">Hoshi Stars</a> · <a href="https://github.com/johnmorrisdotca/chikyu-earth">Chikyu Earth</a> · <a href="https://github.com/johnmorrisdotca/uchusen-rockets">Uchusen Rockets</a></p>

<p align="center" lang="ja">宇宙をテーマにした <strong>Space Program X (SPX)</strong> のパッケージの1つです。<a href="https://github.com/johnmorrisdotca/wakusei-planets">Wakusei Planets</a> · <a href="https://github.com/johnmorrisdotca/hoshi-stars">Hoshi Stars</a> · <a href="https://github.com/johnmorrisdotca/chikyu-earth">Chikyu Earth</a> · <a href="https://github.com/johnmorrisdotca/uchusen-rockets">Uchusen Rockets</a></p>

<p align="center">
  <a href="https://github.com/johnmorrisdotca/chikyu-earth/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/johnmorrisdotca/chikyu-earth/actions/workflows/ci.yml/badge.svg"></a>
  <a href="./LICENSE"><img alt="MIT licence" src="https://img.shields.io/badge/licence-MIT-2f5d4a"></a>
  <img alt="TypeScript" src="https://img.shields.io/badge/types-TypeScript-3178c6">
</p>

<p align="center"><a href="https://johnmorrisdotca.github.io/chikyu-earth/"><strong>Open the demo →</strong></a> · <a href="https://johnmorrisdotca.github.io/chikyu-earth/embed.html">Embed page</a> · <a href="https://johnmorrisdotca.github.io/chikyu-earth/docs/">Docs</a></p>

<p align="center" lang="ja"><a href="https://johnmorrisdotca.github.io/chikyu-earth/"><strong>デモを開く →</strong></a> · <a href="https://johnmorrisdotca.github.io/chikyu-earth/embed.html">埋め込みページ</a> · <a href="https://johnmorrisdotca.github.io/chikyu-earth/docs/">ドキュメント</a></p>

It is free and runs in the browser on a phone, tablet or computer, with nothing to install and no account. Turn the Earth, see where the Sun is shining on it, and find out when the International Space Station (ISS) will pass over you.

スマートフォン、タブレット、パソコンのブラウザーで使えます。インストールもアカウントも不要で、無料です。地球を回して、太陽の光が当たる場所や、国際宇宙ステーション（ISS）が自分のいる場所の上空をいつ通るかを見られます。

<p align="center"><img alt="The demo on a desk: the realistic Earth centred on Asia with the dusk line down the middle, city lights on the night side, and the look, places and light buttons beside it" src="docs/images/day-night-desk.webp" width="620"> <img alt="The passes page on a phone: the next sightings of the ISS over Tokyo as a list, and the sky dome with the path of the first one, from the south-south-west past the south-east to the east-south-east" src="docs/images/passes-phone.webp" width="200"></p>

## Who it is for / こんな方に

- **Teachers and students:** see [day and night](https://johnmorrisdotca.github.io/chikyu-earth/?look=realistic) for any date and time on an Earth lit by the real Sun. Print [sheets](https://johnmorrisdotca.github.io/chikyu-earth/kids.html) in English and Japanese: a globe to colour, a world map, my country, [day and night](https://johnmorrisdotca.github.io/chikyu-earth/kids.html?kind=daynight) and the seasons.
  <br>**先生と生徒の方へ**。実際の太陽の光が当たる地球で、好きな日時の[昼と夜](https://johnmorrisdotca.github.io/chikyu-earth/?look=realistic)を見られます。英語と日本語の[印刷用シート](https://johnmorrisdotca.github.io/chikyu-earth/kids.html)には、ぬり絵の地球儀、世界地図、自分の国、[昼と夜](https://johnmorrisdotca.github.io/chikyu-earth/kids.html?kind=daynight)、季節があります。
- **Satellite spotters and space enthusiasts:** find out [when the ISS passes over you](https://johnmorrisdotca.github.io/chikyu-earth/passes.html), in which direction, how high and how bright. There are also facts about [all 135 Space Shuttle flights](https://johnmorrisdotca.github.io/chikyu-earth/?look=space&mission=sts-31&time=1990-04-25T00:00Z), with orbit replays where element sets are available.
  <br>**人工衛星を観察する方、宇宙が好きな方へ**。[自分のいる場所の上空を ISS が通る時刻](https://johnmorrisdotca.github.io/chikyu-earth/passes.html)と、その方角、地平線からの高さ、明るさが分かります。[スペースシャトルの全135回の飛行](https://johnmorrisdotca.github.io/chikyu-earth/?look=space&mission=sts-31&time=1990-04-25T00:00Z)についても調べられます。軌道要素がある飛行は、軌道を再現できます。
- **Researchers and outreach staff:** the [accuracy guide](docs/guides/accuracy.md) gives the measured errors in the Sun position and the SGP4 orbit model. See [NOTICE.md](NOTICE.md) for data terms, [Limits](docs/guides/limits-and-support.md#limits) for scope, and [How to cite](#how-to-cite--引用方法) for the citation.
  <br>**研究や普及活動に関わる方へ**。[精度のガイド](docs/guides/accuracy.md)には、太陽の位置と SGP4 軌道モデルの誤差を測った結果があります。データの利用条件は [NOTICE.md](NOTICE.md)、適用範囲は[制限](docs/guides/ja/limits-and-support.md#制限)、引用は[引用方法](#how-to-cite--引用方法)をご覧ください。
- **Developers, including anyone whose site is about a place:** one tag, no build step, no canvas, an SVG that prints sharply, markers that move with the globe, and country data that needs no network (outlines, English and Japanese names and two-letter codes). Installation is below, and the API is in the [reference guide](docs/guides/reference.md#api).
  <br>**開発者や、場所を紹介するサイトの運営者へ**。タグ1つで使え、ビルドも canvas も不要です。SVG は印刷してもくっきりし、目印は地球儀と一緒に動きます。国の輪郭、英語と日本語の国名、2文字コードをネット接続なしでデータとして使えます。インストール方法は下に、API は[リファレンスのガイド](docs/guides/ja/reference.md#api)にあります。

## Try it now, nothing to install / インストールせずに試す

**Learn:** **[Day and night now](https://johnmorrisdotca.github.io/chikyu-earth/?look=realistic)** · **[Sheets to print](https://johnmorrisdotca.github.io/chikyu-earth/kids.html)** · **[The day and night sheet](https://johnmorrisdotca.github.io/chikyu-earth/kids.html?kind=daynight)**

**学ぶ**　**[いまの昼と夜](https://johnmorrisdotca.github.io/chikyu-earth/?look=realistic)** · **[印刷用のシート](https://johnmorrisdotca.github.io/chikyu-earth/kids.html)** · **[昼と夜のシート](https://johnmorrisdotca.github.io/chikyu-earth/kids.html?kind=daynight)**

**Look up:** **[When can I see the ISS?](https://johnmorrisdotca.github.io/chikyu-earth/passes.html)** (pick a place, search for one, or press My location) · **[The Earth, the Moon and the planets](https://johnmorrisdotca.github.io/chikyu-earth/?look=space)** · **[Space Shuttle STS-31, which launched the Hubble telescope](https://johnmorrisdotca.github.io/chikyu-earth/?look=space&mission=sts-31&time=1990-04-25T00:00Z)**

**調べる**　**[ISS はいつ見える？](https://johnmorrisdotca.github.io/chikyu-earth/passes.html)**（場所を選ぶか、検索するか、「現在地」を押します） · **[地球、月、惑星](https://johnmorrisdotca.github.io/chikyu-earth/?look=space)** · **[ハッブル宇宙望遠鏡を軌道に乗せたスペースシャトル STS-31](https://johnmorrisdotca.github.io/chikyu-earth/?look=space&mission=sts-31&time=1990-04-25T00:00Z)**

**Check:** **[Accuracy and limits of the Sun and orbit models](https://johnmorrisdotca.github.io/chikyu-earth/docs/guides/accuracy.html)**

**確かめる**　**[太陽の位置と軌道のモデルの精度と制限](https://johnmorrisdotca.github.io/chikyu-earth/docs/guides/accuracy.html)**

**Make:** **[The code builder](https://johnmorrisdotca.github.io/chikyu-earth/builder.html)** · **[The embed page](https://johnmorrisdotca.github.io/chikyu-earth/embed.html)** · **[The demo in Japanese](https://johnmorrisdotca.github.io/chikyu-earth/?lang=ja)** · **[in English](https://johnmorrisdotca.github.io/chikyu-earth/?lang=en)**

**作る**　**[コード作成ツール](https://johnmorrisdotca.github.io/chikyu-earth/builder.html)** · **[埋め込みページ](https://johnmorrisdotca.github.io/chikyu-earth/embed.html)** · **[日本語のデモ](https://johnmorrisdotca.github.io/chikyu-earth/?lang=ja)** · **[英語のデモ](https://johnmorrisdotca.github.io/chikyu-earth/?lang=en)**

## For teachers and families / 先生とご家族へ

Chikyu Earth is free and MIT-licensed. It runs in the browser on a phone, tablet or computer, with nothing to install and no sign-up. [The sheets guide](https://johnmorrisdotca.github.io/chikyu-earth/docs/guides/printable-sheets.html) describes each printable sheet, and [the ISS guide](https://johnmorrisdotca.github.io/chikyu-earth/docs/guides/passes.html) explains how a pass is calculated and how to read one. Every source is credited in [NOTICE.md](NOTICE.md) and at the foot of each demo page.

Chikyu Earth はパソコンだけでなく、スマートフォンやタブレットのブラウザーでも無料で使えます。コードは MIT ライセンスで、インストールや登録は不要です。[印刷用シートのガイド](https://johnmorrisdotca.github.io/chikyu-earth/docs/guides/printable-sheets.html)では各シートを、[ISS のガイド](https://johnmorrisdotca.github.io/chikyu-earth/docs/guides/passes.html)では通過予報の計算方法と読み方を説明しています。すべての出典は [NOTICE.md](NOTICE.md) と各デモページの下部に記載しています。

## Features / 特長

- A line-drawn globe as one SVG: country outlines on an orthographic disc, in two looks (`line`, `thick`), with an optional graticule.
  <br>正射投影の円盤に国の輪郭を描いた、SVG 1つの線画の地球儀です。見た目は `line` と `thick` の2種類で、経線・緯線も表示できます。
- The globe opens at the centre you set, or at 0,0 by default. It never asks the browser for the reader's location. Auto-turn runs at the Earth's own rate, one turn per sidereal day, and the speed buttons shared across the family (0.5×, 1×, 2×) are multiples of that rate.
  <br>指定した場所を中心に開き、指定がなければ 0,0 を中心にします。ブラウザーに見る人の現在地を尋ねることはありません。自動回転では、地球と同じく1恒星日で1回転します。シリーズ共通の速度ボタンは、その速さの0.5倍、1倍、2倍です。
- The Earth from space (`/realistic`): day and night by the real Sun, city lights, sun glint, clouds and the atmosphere, drawn with three.js through one shared WebGL context.
  <br>宇宙から見た地球（`/realistic`）です。実際の太陽の位置に合わせた昼と夜、街の明かり、太陽光の反射、雲、大気を、共有する1つの WebGL コンテキストで three.js によって描きます。
- The Sun, Moon and planets at their positions for any date and time (`/space`), satellites positioned by SGP4 (`/satellites`), and a camera that rides along with them.
  <br>指定した日時の太陽、月、惑星（`/space`）と、SGP4 で位置を求めた人工衛星（`/satellites`）です。天体や衛星に乗って見るカメラもあります。
- ISS pass predictions (`/passes`): the next passes of the ISS, Tiangong and Hubble over any place, with direction, height, brightness and whether the satellite is sunlit while the sky is dark. It includes a sky dome that draws each pass, and the `<chikyu-passes>` element.
  <br>ISS をいつ見られるか（`/passes`）を調べられます。ISS、天宮、ハッブル宇宙望遠鏡が指定した場所の上空を次に通る時刻、方角、地平線からの高さ、明るさ、空が暗いときに衛星に光が当たっているかが分かります。各通過を空の図に描く `<chikyu-passes>` もあります。
- Markers with labels, groups, clusters and events (`/markers`) on either globe.
  <br>どちらの地球儀でも、ラベルやグループ、クラスタ、イベントに対応した目印（`/markers`）を使えます。
- Coloured areas and lines on either globe (`/areas`), and the world's time zones with the time in each (`/time-zones`).
  <br>どちらの地球儀でも、領域に色を付けたり線を引いたりできます（`/areas`）。世界のタイムゾーンと、それぞれの時刻も表示できます（`/time-zones`）。
- Pure functions and data that run on a server: `globe()`, the rotation and view maths, `COUNTRIES` and `countryList()`.
  <br>サーバーでも動く純粋な部分として、`globe()`、回転や表示の計算、`COUNTRIES`、`countryList()` があります。
- Every live view can be zoomed, panned and turned without a toolbar, using kazoku-ui's controls: drag, pinch, Ctrl with the mouse wheel, or the keyboard. At Fit, the wheel alone scrolls the page. The line globe zooms from a tenth of Fit to 20 times Fit ([each range and why](docs/guides/zoom-and-pan.md)). Add `<kazoku-view-controls>` for buttons and to keep the view in the page address.
  <br>操作バーがなくても、どのビューでも kazoku-ui の操作でズーム、移動、回転ができます。ドラッグ、2本指でのピンチ、Ctrl を押しながらのホイール操作、キー操作に対応します。全体表示でホイールだけを回すとページがスクロールします。線画の地球儀では、全体表示の10分の1から20倍までズームできます（[各範囲とその理由](docs/guides/zoom-and-pan.md)）。ボタンを表示し、表示状態をアドレスに残すには `<kazoku-view-controls>` を追加します。
- Names in English and Japanese, and it works under a strict content security policy.
  <br>名前は英語と日本語に対応し、厳格なコンテンツセキュリティポリシーのもとでも使えます。

## Install and use / インストールと使い方

```sh
npm install @johnmorrisdotca/chikyu-earth
```

You can also use it without installing anything. `pnpm test:usage` runs, builds or type-checks every example below against the packed npm package, and the guides use the same code.

インストールせずに使うこともできます。以下の例はすべて、npm が梱包したパッケージを使って `pnpm test:usage` でブラウザー実行、ビルド、または型チェックをしています。ガイドにも同じ内容を載せています。

### In a plain HTML page / HTML ページで使う

Add one script tag from [jsDelivr](https://www.jsdelivr.com/package/npm/@johnmorrisdotca/chikyu-earth), then the element. [The CDN guide](docs/guides/html-and-cdn.md) covers unpkg, the realistic Earth and pinning a version.

[jsDelivr](https://www.jsdelivr.com/package/npm/@johnmorrisdotca/chikyu-earth) から読み込む script タグと、地球儀のタグを1つずつ置きます。unpkg からの読み込み、リアルな地球、バージョンの固定については[CDN ガイド](docs/guides/html-and-cdn.md)をご覧ください。

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Chikyu Earth from jsDelivr</title>
    <script type="module" src="https://cdn.jsdelivr.net/npm/@johnmorrisdotca/chikyu-earth/element/+esm"></script>
  </head>
  <body>
    <chikyu-earth center="139.7,35.7" look="thick" graticule size="320"></chikyu-earth>
  </body>
</html>
```

The globe opens at `center`. The default is 0,0, where the Greenwich meridian crosses the equator. It never asks the browser for the reader's location. If your page wants it, request it when the reader presses a button, then set `center`. `look` is `line` or `thick`. You can drag, pinch, use Ctrl with the mouse wheel, or press the arrow keys to zoom and turn the globe. `controls="none"` turns this off.

地球儀は指定した場所を中心に開きます。`center` がなければ、赤道とグリニッジ子午線が交わる 0,0 を中心にします。地球儀はブラウザーに見る人の現在地を尋ねません。現在地を使いたい場合は、ページ側でボタンなどが押されたときに尋ねて `center` を設定します。`look` は `line` または `thick` です。ドラッグ、ピンチ、Ctrl を押しながらのホイール操作、矢印キーでズームや回転もできます（`controls="none"` で操作を無効にできます）。

### With the shared controls / 共通の操作バーを使う

The [kazoku-ui](https://github.com/johnmorrisdotca/kazoku-ui) view controls add buttons and a slider, and keep the view in the page address. One event listener passes their camera to the globe:

[kazoku-ui](https://github.com/johnmorrisdotca/kazoku-ui) の操作バーにはボタンとスライダーがあり、表示状態をアドレスに残せます。イベントリスナー1つでカメラの設定を渡します。

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Chikyu Earth with the shared controls</title>
    <script type="module">
      import "https://cdn.jsdelivr.net/npm/@johnmorrisdotca/kazoku-ui/view-controls/define/+esm";
      import "https://cdn.jsdelivr.net/npm/@johnmorrisdotca/chikyu-earth/element/+esm";

      const earth = document.querySelector("chikyu-earth");
      document.querySelector("kazoku-view-controls").addEventListener("kazoku-viewchange", (event) => {
        earth.setView(event.detail, event.detail.final, event.detail.reason !== "auto");
      });
    </script>
  </head>
  <body>
    <chikyu-earth id="earth" size="420" look="thick" center="139.7,35.7" tabindex="0"></chikyu-earth>
    <kazoku-view-controls for="earth" address grab-radius="fit" controls="advanced" tilt-max="90" speed="0.004178"></kazoku-view-controls>
  </body>
</html>
```

Add `autoplay` to turn the globe at the Earth's own rate: `0.004178` degrees per second, or one revolution per sidereal day (23 h 56 min 4.0905 s).

`autoplay` を付けると、地球と同じ速さで自動回転します。毎秒 `0.004178` 度で、1恒星日（23時間56分4.0905秒）で1回転です。

### In React / React で使う

The element needs a browser, so import it inside the effect, not at the top of the file. This keeps server rendering working. Vue, Svelte and Angular work the same way ([frameworks guide](docs/guides/frameworks.md)).

この要素にはブラウザーが必要です。サーバーでの描画が動くように、ファイルの先頭ではなく effect の中で読み込みます。Vue、Svelte、Angular でも同じです（[フレームワークのガイド](docs/guides/frameworks.md)）。

```tsx
import { useEffect, useRef } from "react";

export function ChikyuEarth({ center = "139.7,35.7", look = "thick" }: { center?: string; look?: "line" | "thick" }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // The element needs a browser, so it is imported here, never at the top of the file: a server render never reaches an effect.
    void import("@johnmorrisdotca/chikyu-earth/element");
  }, []);
  return (
    <div ref={host}>
      <chikyu-earth center={center} look={look} graticule />
    </div>
  );
}
```

### Every other way / ほかの使い方

| How / 使い方 | Where / 参照先 |
|---|---|
| A script tag from jsDelivr or unpkg, including the realistic Earth<br>jsDelivr や unpkg の script タグ、CDN から読み込むリアルな地球 | [CDN guide](docs/guides/html-and-cdn.md) |
| An ES module in Vite or webpack<br>Vite や webpack で使う ES モジュール | [bundlers guide](docs/guides/bundlers.md) |
| React, Vue, Svelte, Angular; Next.js, Nuxt, SvelteKit | [frameworks guide](docs/guides/frameworks.md) |
| An `<iframe>` of the embed page, with no script of your own<br>埋め込みページを `<iframe>` で表示し、スクリプトは自分で書かずに使えます | [iframe guide](docs/guides/embed-in-an-iframe.md) |
| TypeScript types, an SVG string on a server, Node<br>TypeScript の型、サーバー上の SVG 文字列、Node | [TypeScript and Node guide](docs/guides/typescript-and-node.md) |
| The web component (`<chikyu-earth>`, `<chikyu-earth-realistic>`)<br>Web コンポーネント（`<chikyu-earth>`、`<chikyu-earth-realistic>`） | every one of the above; its attributes are in [The element](docs/guides/controls-and-element.md#the-element)<br>上記のどの方法でも使えます。属性は[要素](docs/guides/ja/controls-and-element.md#要素)をご覧ください。 |
| When something does not appear<br>何も表示されないとき | [troubleshooting](docs/guides/troubleshooting.md) |

The guides are also in Japanese (日本語), one language to a page: [docs/guides/ja/](docs/guides/ja/getting-started.md).

ガイドは日本語でも読めます。1ページにつき1言語です。[docs/guides/ja/](docs/guides/ja/getting-started.md) をご覧ください。

## Two packages: the Earth here, the rest in wakusei-planets / 2つのパッケージ：地球はこちら、ほかの天体は wakusei-planets

Chikyu Earth covers the Earth: countries, day and night, city lights, clouds, markers and the satellites around it. [wakusei-planets](https://github.com/johnmorrisdotca/wakusei-planets) covers the Sun, the other planets and the moons, their positions on any date, and the solar system as a scene. The dependency runs one way: wakusei-planets may use chikyu-earth, but chikyu-earth never needs wakusei-planets. For a page about a city or a flight, install only Chikyu Earth. For a page about Saturn, install only wakusei-planets. For a page about the Earth in the solar system, install both. With both, the line Earth in wakusei-planets is this package's globe with its countries:

Chikyu Earth は、国々、昼と夜、街の明かり、雲、目印、地球を回る衛星など、地球だけを扱いたい方に向いています。太陽、ほかの惑星やその衛星、指定した日の各天体の位置、太陽系全体の表示は [wakusei-planets](https://github.com/johnmorrisdotca/wakusei-planets) が扱います。依存関係は一方向です。wakusei-planets は chikyu-earth を使えますが、chikyu-earth に wakusei-planets は不要です。都市や飛行を扱うページにはこちらだけ、土星を扱うページにはもう一方だけ、太陽系の中の地球を扱うページには両方を入れます。両方を入れると、wakusei-planets の線画の地球は、このパッケージの国の輪郭入り地球儀になります。

```sh
npm install @johnmorrisdotca/chikyu-earth @johnmorrisdotca/wakusei-planets
```

```ts no-run
import "@johnmorrisdotca/chikyu-earth/element";
import "@johnmorrisdotca/wakusei-planets/element";
import "@johnmorrisdotca/wakusei-planets/earth";
```

[Why two packages](docs/guides/two-packages.md) has a complete example page, the rule for choosing and what each package contains. `pnpm test:usage` runs each of its examples.

ページ全体の例、使い分けの決まり、各パッケージが担当するものは、[2つのパッケージに分ける理由](docs/guides/two-packages.md)をご覧ください。各例は `pnpm test:usage` で実行しています。

## Guides / ガイド

Each guide has a Japanese version in [docs/guides/ja](docs/guides/ja/getting-started.md).

各ガイドの日本語版は [docs/guides/ja](docs/guides/ja/getting-started.md) にあります。

| Guide / ガイド | What it covers / 内容 |
| --- | --- |
| [The Earth from space, the planets and meteors](docs/guides/the-views.md) | The realistic Earth, the Sun, Moon and planets, and meteors<br>リアルな地球、太陽と月と惑星、流星を説明します。 |
| [Names, borders and grid lines](docs/guides/layers.md) | The Earth's name, star and city names, borders, and the grid with country names<br>地球に書く名前、星と都市の名前、国境、経線と緯線と国名を説明します。 |
| [Your places and your own data](docs/guides/places-and-data.md) | The reader's location and favourite places, and your own data through the data door<br>現在地とお気に入りの場所、データの入口から渡す外部データを説明します。 |
| [Satellites, passes, riding along and sheets](docs/guides/satellites-and-passes.md) | Satellites, ISS passes, riding along and printable sheets<br>人工衛星、ISS の通過予報、乗って見る表示、印刷用のシートを説明します。 |
| [Markers, controls, the element and the data](docs/guides/controls-and-element.md) | Markers, mouse, touch and keyboard controls, SVG strings, the element's attributes and the data<br>目印、ビューの操作、文字列としての描画、要素の属性、データを説明します。 |
| [Examples, the code builder and the API](docs/guides/reference.md) | Copy-paste examples, the code builder and the package's exports<br>使用例、コード作成ツール、パッケージが公開するものをまとめています。 |
| [Limits, accessibility and support](docs/guides/limits-and-support.md) | What the package does not do, accessibility, supported browsers, languages and architecture<br>制限、アクセシビリティ、対応ブラウザー、言語、構成を説明します。 |
| [Getting started](docs/guides/getting-started.md) | Put a globe on a page<br>ページに地球儀を置きます。 |
| [HTML and CDN](docs/guides/html-and-cdn.md) | A script tag from jsDelivr or unpkg<br>jsDelivr や unpkg の script タグを使います。 |
| [Bundlers](docs/guides/bundlers.md) | Vite and webpack |
| [Frameworks](docs/guides/frameworks.md) | React, Vue, Svelte, Angular |
| [Embed in an iframe](docs/guides/embed-in-an-iframe.md) | Embedding without a script of your own<br>自分でスクリプトを書かずに埋め込みます。 |
| [TypeScript and Node](docs/guides/typescript-and-node.md) | Types and the pure functions<br>型と純粋な部分を使います。 |
| [The realistic Earth and markers](docs/guides/realistic-and-markers.md) | The Earth from space, markers<br>宇宙から見た地球と目印を扱います。 |
| [Aurora forecast](docs/guides/aurora.md) | The current NOAA SWPC forecast on the night side of either 3D Earth<br>どちらの3D地球でも、夜側に NOAA SWPC の最新予報を表示します。 |
| [Earth tiles](docs/guides/earth-tiles.md) | Higher-resolution Earth imagery and how to host it<br>細かい地球画像とその配信方法を説明します。 |
| [The real planets](docs/guides/the-real-planets.md) | Planet and moon drawings from wakusei-planets<br>wakusei-planets で惑星と衛星を描きます。 |
| [Satellites](docs/guides/satellites.md) | SGP4 and the space view<br>SGP4 と宇宙ビューを扱います。 |
| [Full screen, the camera in the stars and every satellite](docs/guides/full-screen-and-camera.md) | `immersive`, `camera="space"`, the Earth's appearance, and every satellite group on the realistic Earth<br>`immersive`、`camera="space"`、地球の見た目、リアルな地球での全衛星グループの表示を扱います。 |
| [When can I see the ISS?](docs/guides/passes.md) | Passes over a place, the sky dome, and how the predictions were checked<br>ある場所の上空の通過、空の図、検証方法を説明します。 |
| [Satellites on a flat map](docs/guides/flat-map.md) | `<chikyu-flat>`: groups, orbital planes, footprints, ground tracks, the clock, the photo look (`look="photo"`) and facts about a group<br>`<chikyu-flat>` のグループ、軌道面、地表のカバー範囲、地上軌跡、時計、写真表示（`look="photo"`）と、グループの情報を扱います。 |
| [Ground track](docs/guides/ground-track.md) | The path of one satellite over the Earth<br>1機の衛星が地球上を通る道すじを表示します。 |
| [Satellite history](docs/guides/satellite-history.md) | Dated element sets and an orbiter's trail<br>日付付きの軌道要素と、周回する衛星の航跡を扱います。 |
| [Space Shuttle flights](docs/guides/missions.md) | Flight facts, historical orbits and Hubble visits<br>飛行の記録、過去の軌道、ハッブル宇宙望遠鏡への訪問を扱います。 |
| [Nearest satellites](docs/guides/nearest.md) | The satellites closest to a place<br>ある場所に最も近い衛星を調べます。 |
| [The place under a point](docs/guides/place-of.md) | Find the country, sea, continent or nearest city<br>国、海、大陸、最寄りの都市を調べます。 |
| [Satellite photos](docs/guides/satellite-photos.md) | A NASA GIBS picture of the ground under a point<br>指定した地点の地表を写した NASA GIBS 画像を表示します。 |
| [Routes on the globe](docs/guides/routes.md) | The great-circle route between two places<br>2地点を結ぶ大圏経路を描きます。 |
| [Ride along](docs/guides/ride-along.md) | A camera on a moving body<br>動く天体や衛星にカメラを乗せます。 |
| [The date follows the clock, and Play](docs/guides/time-and-play.md) | The `chikyu-timechange` event, `speed` on the space view and the realistic Earth, and Play, Pause and Back<br>`chikyu-timechange` イベント、宇宙ビューとリアルな地球での `speed`、再生、一時停止、もとの日付に戻る操作を扱います。 |
| [Names on the stars and faint constellation lines](docs/guides/sky-names.md) | Names on the brightest stars and faint constellation lines, using hoshi-stars' attribute names<br>hoshi-stars と同じ属性名で、明るい星の名前と淡い星座線を空に表示します。 |
| [City names on the Earth](docs/guides/city-names.md) | City names from kuni's list in the page's language, with more shown as the Earth gets larger on screen<br>ページの言語で kuni の一覧の都市名を表示します。画面で地球が大きくなると都市名が増えます。 |
| [Borders on the Earth](docs/guides/borders.md) | Country borders, finer when the Earth is large, and chizu's regions and their names when it is larger still<br>国境を表示します。地球が大きくなるとより細かくなり、さらに大きくすると chizu の地域とその名前を表示します。 |
| [The grid and country names on the Earth](docs/guides/grid-and-country-names.md) | Meridians and parallels with the special lines highlighted, and the names of visible countries in the page's language<br>経線と緯線を描いて特別な線を目立たせ、見えている国の名前をページの言語で表示します。 |
| [A beam from a satellite to the ground](docs/guides/beam.md) | A soft cone of light from the chosen satellite to a lit footprint, sized for its altitude, with optional spot cells. It works in a ride too<br>選んだ衛星の高度に合わせ、地表を照らす淡い円錐形の光を描きます。範囲内にスポットを表示することもでき、衛星に乗る表示でも使えます。 |
| [A name on the Earth](docs/guides/body-label.md) | The Earth's name written on the globe, using the attribute names shared across the family<br>シリーズ共通の属性名を使って、地球儀に地球の名前を描きます。 |
| [Marks from your page's list](docs/guides/page-marks.md) | Draw your own list (id, lat, lon, size in pixels, name) in one call, and get a mark's id when it is pressed. Off until you set a list<br>ページ独自の一覧（id、lat、lon、ピクセル単位の大きさ、名前）を1回で描き、押すと id を取得できます。一覧を設定するまでは無効です。 |
| [You are here, and places on the Earth](docs/guides/places.md) | The reader's location and favourite places as markers that stand out from the Earth. The location is requested only on a press, and stored on the device<br>見る人の現在地とお気に入りを、地表から立ち上がる目印で示します。現在地は押されたときにだけ尋ね、端末に保存します。 |
| [Meteors seen from space](docs/guides/meteors.md) | Streaks over the night side, the shower table, and what is real and what is illustration<br>夜側の流星、流星群の表、実際のデータと演出の違いを説明します。 |
| [Your own data: the data door](docs/guides/data-door.md) | Pass in your own Earth maps or orbit data with their licence and credit, turn them off, and show whose data is on screen<br>独自の地図や軌道データをライセンスと出典と一緒に渡し、オン・オフを切り替え、画面に表示しているデータの出典を示します。 |
| [Zoom, pan and turn](docs/guides/zoom-and-pan.md) | The controls built into every view, each zoom range and why<br>各ビューに組み込まれた操作と、ズームの範囲、その理由を説明します。 |
| [Printable sheets](docs/guides/printable-sheets.md) | A globe, a world map, my country, day and night, and the seasons, to print and colour<br>地球儀、世界地図、わたしの国、昼と夜、季節を印刷し、色を塗れます。 |
| [Why two packages](docs/guides/two-packages.md) | Whether to install this package, wakusei-planets or both<br>このパッケージと wakusei-planets を単独で使う場合と一緒に使う場合を説明します。 |
| [How it stays light](docs/guides/how-it-works.md) | The performance budget<br>処理の上限を説明します。 |
| [How accurate it is](docs/guides/accuracy.md) | The Sun's overhead point, the day-night line and SGP4, each measured against a published reference, with sources and limits<br>太陽が真上に来る点、昼と夜の境目の線、SGP4 をそれぞれ公開されている参照値と比べた結果と、出典、限界を示します。 |
| [Architecture](docs/guides/architecture.md) | How the layers fit together<br>各層がどうつながっているかを説明します。 |
| [Troubleshooting](docs/guides/troubleshooting.md) | What to check when something does not appear<br>何かが表示されないときに確認します。 |
| [Upgrading](docs/guides/upgrading.md) | What you need to change when upgrading<br>バージョンを更新するときに必要な対応を説明します。 |
| [The catalogue of objects in Earth orbit](docs/guides/catalogue.md) | Each object's orbit class and type, colours, fleets, and the packed file your site hosts for up to 200,000 objects<br>各物体の軌道の区分、種類、色、衛星群、サイト側で配信する最大20万件のパック形式のファイルを扱います。 |

## How to cite / 引用方法

> Morris, J. (2026). *Chikyu Earth* (version 0.84.0) [Computer software]. https://github.com/johnmorrisdotca/chikyu-earth

GitHub's "Cite this repository" button reads [CITATION.cff](CITATION.cff) and gives BibTeX and APA. Cite the version you used (`npm ls @johnmorrisdotca/chikyu-earth`), and credit the sources of the numbers and pictures. [NOTICE.md](NOTICE.md) lists who made each one and under what terms.

GitHub の「Cite this repository」ボタンは [CITATION.cff](CITATION.cff) を読み込み、BibTeX と APA の形式で引用情報を表示します。使ったバージョン（`npm ls @johnmorrisdotca/chikyu-earth`）を引用し、数値や画像の出典も明記してください。[NOTICE.md](NOTICE.md) に各データの作成元と利用条件があります。

## Development / 開発

```sh
pnpm install
pnpm check         # Biome, strict TypeScript, Vitest coverage, the build and the packed package
pnpm lint          # Biome lint
pnpm test:coverage # Vitest with the V8 report and coverage floors
pnpm test:readme   # the README's ts blocks, type-checked and run against the packed package
pnpm test:usage    # every way of using it, built or run
pnpm docs:check    # the reference site's checks
pnpm test:demo     # Playwright for the demo, embed and docs, including screenshots and axe
pnpm dev           # the demo on http://127.0.0.1:8200/chikyu-earth/
```

Coverage thresholds can be raised but not lowered. The development checks are also documented in the [Japanese architecture guide](docs/guides/ja/architecture.md).

カバレッジの下限は引き上げることだけができます。開発時のチェックは日本語でも説明しています。[日本語の構成ガイド](docs/guides/ja/architecture.md)をご覧ください。

## Contributing / 開発に参加する

See [CONTRIBUTING.md](CONTRIBUTING.md). Work in a git worktree from `origin/main`, one branch per change:

[CONTRIBUTING.md](CONTRIBUTING.md) をご覧ください。`origin/main` から git worktree を作って作業し、変更ごとにブランチを1つ使います。

```sh
git worktree add ../chikyu-work -b my-change origin/main
```

The most important rules:

- Draw from public facts and cite them.
- Do not add data of our own.
- A look changes lines and fills, never the geometry.
- Leave out any fact that has no source.

主な決まりは、公開されている事実をもとに描いて出典を示すこと、独自のデータを持たないこと、見た目の変更は線や塗りだけにとどめて形は変えないこと、出典のない情報は載せないことです。

## Changes / 変更履歴

[CHANGELOG.md](CHANGELOG.md) lists every release with its date.

[CHANGELOG.md](CHANGELOG.md) にすべてのリリースとその日付が載っています。

## Licence / ライセンス

MIT: see [LICENSE](LICENSE). The outlines are from Natural Earth (public domain), and the pictures of the realistic Earth are made from NASA Earth Observatory images. [NOTICE.md](NOTICE.md) gives the source and terms of each.

MIT ライセンスです。[LICENSE](LICENSE) をご覧ください。輪郭は Natural Earth（パブリックドメイン）、リアルな地球の画像は NASA Earth Observatory の画像をもとにしています。それぞれの出典は [NOTICE.md](NOTICE.md) にあります。

<a name="the-name"></a>
## The name / 名前の由来

Chikyu (地球, ちきゅう) is Japanese for the Earth.

Chikyu（地球、ちきゅう）は、英語の Earth にあたる日本語です。

## The family / ファミリー

<!-- family:start (made by kazoku-family-readme from @johnmorrisdotca/kazoku-ui/family-template; change that, not this) -->
Chikyu Earth is one of a family of small packages, all made for the same site. [See them all](https://johnmorrisdotca.github.io/).
Each is at [github.com/johnmorrisdotca](https://github.com/johnmorrisdotca) or [github.com/spxis](https://github.com/spxis). Each is MIT unless it says otherwise.

Chikyu Earth は、同じサイトのために作られた小さなパッケージのファミリーの一つです。すべてのパッケージは[一覧ページ](https://johnmorrisdotca.github.io/)で見られます。どのパッケージも上の2つのアカウントのどちらかにあります。特に書かれていなければ、ライセンスは MIT です。

**Space Program X**

- [Chikyu Earth](https://github.com/johnmorrisdotca/chikyu-earth) (地球), [demo](https://johnmorrisdotca.github.io/chikyu-earth/): a line-drawn globe.
  線画の地球儀。
- [Hoshi Stars](https://github.com/johnmorrisdotca/hoshi-stars) (星), [demo](https://johnmorrisdotca.github.io/hoshi-stars/): stars, constellations and sky maps.
  恒星、星座、星図。
- [Uchusen Rockets](https://github.com/johnmorrisdotca/uchusen-rockets) (宇宙船), [demo](https://johnmorrisdotca.github.io/uchusen-rockets/): rocket drawings and 3D views.
  ロケットの図と3D表示。
- [Wakusei Planets](https://github.com/johnmorrisdotca/wakusei-planets) (惑星), [demo](https://johnmorrisdotca.github.io/wakusei-planets/): the Sun, planets and moons.
  太陽、惑星、衛星。

**Games / ゲーム**

- [Domino](https://github.com/johnmorrisdotca/domino) (ドミノ), [demo](https://johnmorrisdotca.github.io/domino/): dominoes and Mexican Train.
  ドミノとメキシカントレイン。
- [Gunjin](https://github.com/johnmorrisdotca/gunjin) (軍人), [demo](https://johnmorrisdotca.github.io/gunjin/): hidden-rank strategy games.
  駒の階級を隠して遊ぶ戦略ゲーム。
- [Hitotsu](https://github.com/johnmorrisdotca/hitotsu) (一つ), [demo](https://johnmorrisdotca.github.io/hitotsu/): a coloured-card shedding game.
  色つきのカードを出し切るゲーム。
- [Houseki](https://github.com/johnmorrisdotca/houseki) (宝石), [demo](https://johnmorrisdotca.github.io/houseki/): gem matching puzzles.
  宝石をそろえるパズル。
- [Jarajara](https://github.com/johnmorrisdotca/jarajara) (ジャラジャラ), [demo](https://johnmorrisdotca.github.io/jarajara/): mahjong tiles as SVG.
  SVG の麻雀牌。
- [Jirai](https://github.com/johnmorrisdotca/jirai) (地雷), [demo](https://johnmorrisdotca.github.io/jirai/): minesweeper with no guessing.
  当てずっぽうに頼らず解けるマインスイーパー。
- [Karakuri](https://github.com/johnmorrisdotca/karakuri) (からくり), [demo](https://johnmorrisdotca.github.io/karakuri/): eight hyper-casual puzzles.
  手軽に遊べる8種類のパズル。
- [Kazu](https://github.com/johnmorrisdotca/kazu) (数), [demo](https://johnmorrisdotca.github.io/kazu/): Sudoku and other number puzzles.
  ナンプレなどの数字パズル。
- [Korokoro](https://github.com/johnmorrisdotca/korokoro) (コロコロ), [demo](https://johnmorrisdotca.github.io/korokoro/): dice and their odds.
  ダイスと出目の確率。
- [Kumimoji](https://github.com/johnmorrisdotca/kumimoji) (組み文字), [demo](https://johnmorrisdotca.github.io/kumimoji/): a fast crossword tile game.
  文字タイルをクロスワードのように並べて速さを競うゲーム。
- [Kyuubu](https://github.com/johnmorrisdotca/kyuubu) (キューブ), [demo](https://johnmorrisdotca.github.io/kyuubu/): a cube puzzle, 2×2 to 7×7.
  回して遊ぶキューブパズル（2×2〜7×7）。
- [Meikyuu](https://github.com/johnmorrisdotca/meikyuu) (迷宮), [demo](https://johnmorrisdotca.github.io/meikyuu/): mazes on grids of many shapes.
  さまざまな形のマスで作る迷路。
- [Narabe](https://github.com/johnmorrisdotca/narabe) (並べ), [demo](https://johnmorrisdotca.github.io/narabe/): abstract board games on one engine.
  一つのエンジンで動くアブストラクトゲーム。
- [Sugoroku](https://github.com/johnmorrisdotca/sugoroku) (双六), [demo](https://johnmorrisdotca.github.io/sugoroku/): backgammon and its variants.
  バックギャモンとその派生ルール。
- [Suido](https://github.com/johnmorrisdotca/suido) (水道), [demo](https://johnmorrisdotca.github.io/suido/): a pipe puzzle.
  パイプをつなぐパズル。
- [Tenka](https://github.com/johnmorrisdotca/tenka) (天下), [demo](https://johnmorrisdotca.github.io/tenka/): a conquest game on a real map.
  実際の地図で遊ぶ征服ゲーム。
- [Tobiishi](https://github.com/johnmorrisdotca/tobiishi) (飛び石), [demo](https://johnmorrisdotca.github.io/tobiishi/): peg solitaire.
  ペグ・ソリティア。
- [Toranpu](https://github.com/johnmorrisdotca/toranpu) (トランプ), [demo](https://johnmorrisdotca.github.io/toranpu/): playing cards and solitaire.
  トランプとソリティア。
- [Tsunagi](https://github.com/johnmorrisdotca/tsunagi) (繋ぎ), [demo](https://johnmorrisdotca.github.io/tsunagi/): a connect-the-pairs puzzle.
  線をつなぐ論理パズル。

**Drawings / 図とイラスト**

- [Chizu](https://github.com/johnmorrisdotca/chizu) (地図), [demo](https://johnmorrisdotca.github.io/chizu/): maps of the world and its regions.
  世界と各地域の地図。
- [Dougu Sports](https://github.com/johnmorrisdotca/dougu-sports) (道具), [demo](https://johnmorrisdotca.github.io/dougu-sports/): sports emblems and gear as SVG.
  SVG のスポーツのエンブレムと用具。
- [Fuda Cards](https://github.com/johnmorrisdotca/fuda-cards) (札), [demo](https://johnmorrisdotca.github.io/fuda-cards/): frames for collectible cards.
  コレクション用のカード枠。
- [Hako Devices](https://github.com/johnmorrisdotca/hako-devices) (箱), [demo](https://johnmorrisdotca.github.io/hako-devices/): computer, phone and console drawings.
  コンピューター、携帯電話、ゲーム機の図。
- [Hata](https://github.com/johnmorrisdotca/hata) (旗), [demo](https://johnmorrisdotca.github.io/hata/): flags as SVG.
  SVG の旗。
- [Kamon Crests](https://github.com/johnmorrisdotca/kamon-crests) (家紋), [demo](https://johnmorrisdotca.github.io/kamon-crests/): Japanese family crests as SVG.
  日本の家紋を SVG で。
- [Koyomi Calendars](https://github.com/johnmorrisdotca/koyomi-calendars) (暦), [demo](https://johnmorrisdotca.github.io/koyomi-calendars/): calendar icons and calendars as SVG.
  SVG のカレンダーアイコンと月間カレンダー。
- [Kyogijo Stadiums](https://github.com/johnmorrisdotca/kyogijo-stadiums) (競技場), [demo](https://johnmorrisdotca.github.io/kyogijo-stadiums/): sports venues drawn to scale.
  縮尺どおりに描いた競技場。
- [Senshu Jerseys](https://github.com/johnmorrisdotca/senshu-jerseys) (選手), [demo](https://johnmorrisdotca.github.io/senshu-jerseys/): sports jerseys and kits as SVG.
  SVG のスポーツ用ジャージとユニフォーム。
- [Taisen Brackets](https://github.com/johnmorrisdotca/taisen-brackets) (対戦), [demo](https://johnmorrisdotca.github.io/taisen-brackets/): tournament brackets as SVG.
  SVG のトーナメント表。

**Look-ups / 辞典・データ**

- [Bushu](https://github.com/johnmorrisdotca/bushu) (部首), [demo](https://johnmorrisdotca.github.io/bushu/): find a kanji by its parts.
  漢字を部品から探す。
- [Darekana](https://github.com/johnmorrisdotca/darekana) (誰かな), [demo](https://johnmorrisdotca.github.io/darekana/): Japanese family names looked up.
  日本の名字を調べる。
- [Jisho](https://github.com/johnmorrisdotca/jisho) (辞書), [demo](https://johnmorrisdotca.github.io/jisho/): Japanese words and kanji.
  日本語の単語と漢字。
- [Kinshu](https://github.com/johnmorrisdotca/kinshu) (金種), [demo](https://johnmorrisdotca.github.io/kinshu/): currencies, cash and exchange rates.
  通貨、現金、為替レート。
- [Kotoba](https://github.com/johnmorrisdotca/kotoba) (言葉), [demo](https://johnmorrisdotca.github.io/kotoba/): word lists and word-game rules.
  単語リストとことば遊びのルール。
- [Kuni](https://github.com/johnmorrisdotca/kuni) (国), [demo](https://johnmorrisdotca.github.io/kuni/): countries and their regions.
  世界の国と行政区画。
- [Meigen Sports](https://github.com/johnmorrisdotca/meigen-sports) (名言), [demo](https://johnmorrisdotca.github.io/meigen-sports/): sports quotations and history.
  スポーツの名言と歴史。
- [Nanori](https://github.com/johnmorrisdotca/nanori) (名乗り), [demo](https://johnmorrisdotca.github.io/nanori/): Japanese names for test data.
  テストデータ用の日本人の名前。

**Text tools / テキストツール**

- [Address Plus](https://github.com/johnmorrisdotca/address-plus) (アドレスプラス), [demo](https://johnmorrisdotca.github.io/address-plus/): address parsing and formatting.
  住所の解析と整形。
- [Dokokana](https://github.com/johnmorrisdotca/dokokana) (どこかな), [demo](https://johnmorrisdotca.github.io/dokokana/): Japanese name search.
  日本人の名前の検索。
- [Hikidashi](https://github.com/johnmorrisdotca/hikidashi) (引き出し), [demo](https://johnmorrisdotca.github.io/hikidashi/): tools for Japanese text.
  日本語の文章に使える小さなツール。
- [Kirimoji](https://github.com/johnmorrisdotca/kirimoji) (切り文字), [demo](https://johnmorrisdotca.github.io/kirimoji/): a Japanese word splitter, with readings.
  日本語の文章の分かち書きと読み。
- [Korasiku](https://github.com/johnmorrisdotca/korasiku) (コラシック), [demo](https://johnmorrisdotca.github.io/korasiku/): many terms found in a text at once.
  文章の中の多くの語をまとめて検索。
- [Ludishtein](https://github.com/johnmorrisdotca/ludishtein) (ルーディシュタイン), [demo](https://johnmorrisdotca.github.io/ludishtein/): the closest word in a list.
  いちばん近い単語の検索。

**Developer tools / 開発ツール**

- [REST in Pieces](https://github.com/spxis/rest-in-pieces) (レスト・イン・ピーシーズ), [demo](https://spxis.github.io/rest-in-pieces/): seeded test data and REST APIs.
  シード値で再現できるテストデータと REST API。
- [SumiLabu Client](https://github.com/johnmorrisdotca/sumilabu-client) (スミラブ・クライアント), [demo](https://johnmorrisdotca.github.io/sumilabu-client/): a ticket and telemetry client.
  チケットとテレメトリーのクライアント。
- [Tane](https://github.com/johnmorrisdotca/tane) (種), [demo](https://johnmorrisdotca.github.io/tane/): seeded random numbers.
  シード値で再現できる乱数。

**Fonts / フォント**

- [Asanova](https://github.com/johnmorrisdotca/asanova) (アサノヴァ), [demo](https://johnmorrisdotca.github.io/asanova/): a single-case Latin and kana display font.
  欧文大文字とかなの見出し用書体。
- [Dotastra](https://github.com/johnmorrisdotca/dotastra) (ドタストラ), [demo](https://johnmorrisdotca.github.io/dotastra/): an alphabet of bars and dots.
  棒と点だけのアルファベットのフォント。
- [Kamon Font](https://github.com/johnmorrisdotca/kamon-font) (家紋フォント), [demo](https://johnmorrisdotca.github.io/kamon-font/): Japanese family crests as a font. Not on npm yet.
  日本の家紋を収録したフォント。npm ではまだ公開していません。
- [Microma JP](https://github.com/johnmorrisdotca/michroma-jp) (ミクロマ), [demo](https://johnmorrisdotca.github.io/michroma-jp/): a wide Latin and kana display font.
  横長の欧文・かなの見出し用書体。
- [Moji Editor](https://github.com/johnmorrisdotca/moji-editor) (文字エディター), [demo](https://johnmorrisdotca.github.io/moji-editor/): an open-source glyph editor.
  フォントの字形を描くオープンソースのエディター。


**This package is Chikyu Earth.** All the demos share one header and footer and link to each other.

**このパッケージは Chikyu Earth です。** デモはすべて同じヘッダーとフッターを使っていて、どのデモからもほかのデモに移れます。
<!-- family:end -->

## The rest / 関連資料

[CONTRIBUTING.md](CONTRIBUTING.md) · [docs/](docs/index.md) · [NOTICE.md](NOTICE.md) ·
[CHANGELOG.md](CHANGELOG.md) · MIT licence. Dependencies: d3-geo and chizu (MIT); shared view controls are
kazoku-ui (MIT).

[CONTRIBUTING.md](CONTRIBUTING.md) · [docs/](docs/index.md) · [NOTICE.md](NOTICE.md) · [CHANGELOG.md](CHANGELOG.md) · MIT ライセンス。依存パッケージは d3-geo と chizu（MIT）です。共通の操作機能には、このパッケージの持ち主が保守する kazoku-ui（MIT）を使っています。
