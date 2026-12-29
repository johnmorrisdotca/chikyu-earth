// Build the demo into site/ for GitHub Pages, served at /chikyu-earth/: the page and the embed frame (made by page.ts from the family's shared header and footer), their scripts
// (split, so three.js is its own file fetched only when the realistic look is chosen), the stylesheets, the textures, and the kazoku-ui parts the header uses.
import { existsSync, readFileSync } from "node:fs";
import { cp, mkdir, rm, writeFile } from "node:fs/promises";
import { build } from "esbuild";
import { wideCss } from "@johnmorrisdotca/kazoku-ui/wide-layout";
import { publishThumbnails, thumbnailHead } from "./family-thumbnail.mjs";
import { publishedManifest, type TileManifest } from "./tiles-gate.ts";
import { renderBuilder, renderEmbed, renderFullscreen, renderIndex, renderFlat, renderKids, renderPasses, renderPassesEmbed, renderSurface, renderTrack } from "./page.ts";

const at = (path: string) => new URL(`../${path}`, import.meta.url).pathname;

const pkg = JSON.parse(readFileSync(at("package.json"), "utf8"));
await rm(at("site/"), { recursive: true, force: true });
await mkdir(at("site/"), { recursive: true });
await build({
  entryPoints: [at("demo/demo.ts"), at("demo/fullscreen.ts"), at("demo/embed.ts"), at("demo/builder.ts"), at("demo/kids.ts"), at("demo/passes.ts"), at("demo/passes-embed.ts"), at("demo/flat.ts"), at("demo/track.ts"), at("demo/surface.ts")],
  bundle: true,
  splitting: true,
  format: "esm",
  minify: true,
  outdir: at("site/"),
  chunkNames: "[name]-[hash]",
  define: { __CHIKYU_VERSION__: JSON.stringify(pkg.version) },
  logLevel: "silent",
});
// The family header's language picker and theme switch: one small module for every page of the site.
await writeFile(at("site/kazoku-parts.src.js"), `import "@johnmorrisdotca/kazoku-ui/language-picker/define";\nimport "@johnmorrisdotca/kazoku-ui/theme-switch/define";\nimport "@johnmorrisdotca/kazoku-ui/page-frame/define";\nimport "@johnmorrisdotca/kazoku-ui/menu/define";\n`);
await build({ entryPoints: [at("site/kazoku-parts.src.js")], outfile: at("site/kazoku-parts.js"), bundle: true, format: "esm", minify: true, logLevel: "silent", absWorkingDir: at("") });
await rm(at("site/kazoku-parts.src.js"));
await cp(at("demo/demo.css"), at("site/demo.css"));
await cp(at("demo/family"), at("site/family"), { recursive: true });
// the Wide layout's rule, from kazoku-ui, as a stylesheet so the page lays out right before any script runs
await writeFile(at("site/wide.css"), `${wideCss({ side: "22rem" })}\n`, "utf8");
await cp(at("textures"), at("site/textures"), { recursive: true });
// Microma JP for the Earth and sky labels, with both SIL Open Font License 1.1 notices (OFL-Michroma.txt and OFL-M-PLUS-2.txt)
await cp(at("node_modules/@johnmorrisdotca/kazoku-ui/dist/body-label/fonts"), at("site/fonts"), { recursive: true });
// the Earth tile pyramid (made by `pnpm tiles`, never committed): served beside the demo when it has been built
// without it, an empty manifest, so the demo's one request for it is answered (no 404 in the console) and the Earth keeps its own pictures
if (existsSync(at(".cache/earth-tiles-out/manifest.json"))) {
  await cp(at(".cache/earth-tiles-out"), at("site/tiles"), { recursive: true });
  // The levels above the ones the published packages' loaders read (day 5, night 4) are published only when EARTH_TILES_ALL=yes (the Pages workflow passes the repository variable of that name). A loader before the one
  // that reads the manifest's levels (chikyu-earth up to 0.43) would take a manifest with a level 5, want it, and fetch the level 4 tile for each quarter of it: a wrong picture. So a pyramid with finer levels is
  // published whole only once the sites that read it have the newer loader; until then the manifest and the folders stop at day 4 and night 3, as they always did.
  const trimmed = publishedManifest(JSON.parse(readFileSync(at("site/tiles/manifest.json"), "utf8")) as TileManifest, process.env.EARTH_TILES_ALL === "yes");
  for (const folder of trimmed.remove) await rm(at(`site/tiles/${folder}`), { recursive: true, force: true });
  if (trimmed.remove.length > 0) await writeFile(at("site/tiles/manifest.json"), `${JSON.stringify(trimmed.manifest, null, 1)}\n`, "utf8");
} else {
  await mkdir(at("site/tiles"), { recursive: true });
  await writeFile(at("site/tiles/manifest.json"), JSON.stringify({ tileSize: 512, layers: {} }), "utf8");
}
// the pictures of the Sun, planets and moons (wakusei-planets, an optional peer the demo draws them with): the two smaller widths ship in its package, the sharpest come from the repository by jsDelivr
await cp(at("node_modules/@johnmorrisdotca/wakusei-planets/dist/textures"), at("site/planets"), { recursive: true });
await cp(at("demo/elements"), at("site/elements"), { recursive: true });
await cp(at("demo/missions"), at("site/missions"), { recursive: true });
// the Earth-orbit catalogue (made by scripts/catalogue.ts, never committed): published beside the demo once it has been made
if (existsSync(at("demo/catalogue/manifest.json"))) await cp(at("demo/catalogue"), at("site/catalogue"), { recursive: true });
// The family's card in the demo's <head> (og:image, twitter:image, the icon), and the three pictures published beside it.
const ALT = "Chikyu Earth: the globe as a line drawing over Europe and Africa, and as the realistic Earth over Asia with evening in the east.";
await writeFile(at("site/index.html"), renderIndex().replace("  </head>", `    ${thumbnailHead(pkg, { alt: ALT })}\n  </head>`), "utf8");
publishThumbnails(at(""), at("site/"));
await writeFile(at("site/embed.html"), renderEmbed(), "utf8");
await writeFile(at("site/kids.html"), renderKids(), "utf8");
await writeFile(at("site/passes.html"), renderPasses(), "utf8");
await writeFile(at("site/passes-embed.html"), renderPassesEmbed(), "utf8");
await writeFile(at("site/flat.html"), renderFlat(), "utf8");
await writeFile(at("site/surface.html"), renderSurface(), "utf8");
await mkdir(at("site/surface"), { recursive: true });
const surface = at(".cache/surface/manifest.json");
const maps = existsSync(surface) ? JSON.parse(readFileSync(surface, "utf8")) : {};
for (const name of ["relief", "heights"]) {
  if (maps[name] !== undefined) await cp(at(`.cache/surface/${name}`), at(`site/surface/${name}`), { recursive: true });
}
if (typeof maps.clouds === "string" && /^\d{4}-\d{2}-\d{2}$/.test(maps.clouds)) {
  await mkdir(at("site/surface/clouds"));
  const name = `surface/clouds/${maps.clouds}.webp`;
  await cp(at(`.cache/${name}`), at(`site/${name}`));
}
await writeFile(at("site/surface/manifest.json"), JSON.stringify(maps), "utf8");
await writeFile(at("site/track.html"), renderTrack(), "utf8");
await writeFile(at("site/builder.html"), renderBuilder(), "utf8");
await writeFile(at("site/fullscreen.html"), renderFullscreen(), "utf8");
console.log("site built: index.html, embed.html, kids.html, passes.html, flat.html, track.html, passes-embed.html, builder.html, demo.js, embed.js, kazoku-parts.js, demo.css, family.css, textures/, elements/, missions/");
