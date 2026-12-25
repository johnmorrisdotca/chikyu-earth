// Every way of using the package that the guides and the README show, run against the package as npm packs it: the files in examples/ are copied beside a copy of the
// packed package (.usage/node_modules/@johnmorrisdotca/chikyu-earth) and each one is built, type-checked or run, and the ones with a page are opened in a browser,
// which must show a globe. The guides and the README must hold these files' text, word for word, so what a reader copies is what was tested.
// `pnpm test:usage` (builds the package and the site first). One browser, one page at a time.
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { extname, join, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium, type Browser, type Page } from "@playwright/test";
import { acquireBrowserLock, SOFTWARE_GL_ARGS } from "@johnmorrisdotca/kazoku-ui/testing";
import { build as esbuild } from "esbuild";
import { checkHands, readElement } from "../e2e/hands.ts";

const root = fileURLToPath(new URL("..", import.meta.url));
const at = (...parts: string[]) => join(root, ...parts);
const usage = at(".usage");
const NAME = "@johnmorrisdotca/chikyu-earth";
const require = createRequire(import.meta.url);

/** Run a program and, if it fails, say what it printed. */
const sh = (program: string, args: string[], cwd: string): string => {
  try {
    return execFileSync(program, args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  } catch (error) {
    const out = error as { stdout?: string; stderr?: string };
    throw new Error(`${program} ${args.join(" ")} failed:\n${out.stdout ?? ""}${out.stderr ?? ""}`);
  }
};

const only = process.argv.slice(2);
const results: string[] = [];
const failures: string[] = [];
const step = async (name: string, run: () => Promise<void> | void): Promise<void> => {
  if (only.length > 0 && !only.includes(name)) return;
  const started = Date.now();
  try {
    await run();
    results.push(`ok   ${name} (${((Date.now() - started) / 1000).toFixed(1)} s)`);
  } catch (error) {
    failures.push(`${name}: ${error instanceof Error ? (error.stack ?? error.message) : String(error)}`);
    results.push(`FAIL ${name}`);
  }
  console.log(results[results.length - 1]);
};

// 1. The package as npm packs it, installed beside the examples.
rmSync(usage, { recursive: true, force: true });
mkdirSync(usage, { recursive: true });
const packed = JSON.parse(execFileSync("npm", ["pack", "--json", "--pack-destination", usage], { cwd: root, encoding: "utf8" })) as { filename: string }[];
const tarball = join(usage, packed[0]!.filename);
const installed = join(usage, "node_modules", "@johnmorrisdotca", "chikyu-earth");
mkdirSync(installed, { recursive: true });
execFileSync("tar", ["-xzf", tarball, "-C", installed, "--strip-components=1"]);
cpSync(at("examples"), join(usage, "examples"), { recursive: true });
const examples = (name: string) => join(usage, "examples", name);

// 2. A page that is a folder of built files, served to the browser without a port.
const TYPES: Record<string, string> = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".webp": "image/webp" };
const serve = async (page: Page, origin: string, folder: string, prefix = ""): Promise<void> => {
  await page.route(`${origin}${prefix}/**`, (route) => {
    const pathname = new URL(route.request().url()).pathname.slice(prefix.length);
    const file = join(folder, decodeURIComponent(pathname.endsWith("/") ? `${pathname}index.html` : pathname));
    if (!existsSync(file)) return route.fulfill({ status: 404, body: "" });
    return route.fulfill({ body: readFileSync(file), contentType: TYPES[extname(file)] ?? "application/octet-stream" });
  });
};

const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };
let browser: Promise<Browser> | undefined;
const opened = async (run: (page: Page, errors: string[]) => Promise<void>, phone = false): Promise<void> => {
  browser ??= acquireBrowserLock().then(() => chromium.launch({ args: [...SOFTWARE_GL_ARGS] }));
  const instance = await browser;
  const context = await instance.newContext({ ...(phone ? PHONE : { viewport: { width: 800, height: 700 } }), reducedMotion: "reduce" });
  const page = await context.newPage();
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
  try {
    await run(page, errors);
  } finally {
    await context.close();
  }
  if (errors.length > 0) throw new Error(`the page reported errors:\n${errors.join("\n")}`);
};

/** The globe is drawn: an <svg> with the countries in the element's shadow root. */
const seesGlobe = async (page: Page, selector = "chikyu-earth"): Promise<void> => {
  await page.locator(selector).first().waitFor({ state: "attached", timeout: 20_000 });
  await page.waitForFunction((css) => (document.querySelector(css)?.shadowRoot?.querySelectorAll("svg path").length ?? 0) > 50, selector, { timeout: 20_000 });
  // Every example asks for look="thick": the outlines are drawn 1.2 wide, not 0.5.
  const width = await page.locator(selector).first().evaluate((el) => el.shadowRoot?.querySelectorAll("svg path")[3]?.getAttribute("stroke-width"));
  if (width !== "1.2") throw new Error(`the look was not applied: outline width ${width}`);
};

// 3. A bundle of one entry, as a CDN's bundler (jsDelivr's /+esm) or a bundler of your own makes it, to stand in for a CDN's answer.
const bundles = new Map<string, string>();
const bundleOf = async (entry: string): Promise<string> => {
  const found = bundles.get(entry);
  if (found !== undefined) return found;
  const out = await esbuild({ entryPoints: [entry], bundle: true, format: "esm", write: false, minify: true, absWorkingDir: root, logLevel: "silent" });
  const text = out.outputFiles[0]!.text;
  bundles.set(entry, text);
  return text;
};
const modules = (name: string) => join(installed, "dist", name);

/** unpkg's `?module`: a file of the package with its bare imports made into unpkg addresses, and a dependency's own bundle. */
const unpkgAnswer = async (pathname: string): Promise<string | null> => {
  const own = /^\/@johnmorrisdotca\/chikyu-earth(?:@[^/]+)?\/(.+)$/.exec(pathname);
  if (own) {
    const file = join(installed, own[1]!);
    if (!existsSync(file)) return null;
    return readFileSync(file, "utf8")
      .replace(/(from\s+|import\s*\()"([^./"][^"]*)"/g, (_, lead: string, bare: string) => `${lead}"https://unpkg.com/${bare}?module"`)
      .replace(/(from\s+|import\s*\()"(\.[^"?]*)"/g, (_, lead: string, relative: string) => `${lead}"${relative}?module"`);
  }
  const dependency = decodeURIComponent(pathname.slice(1)).replace(/@[\d.]+(?=\/|$)/, "");
  try {
    return await bundleOf(require.resolve(dependency, { paths: [root] }).replace(/\\/g, "/"));
  } catch {
    return null;
  }
};

const pageOf = (file: string) => readFileSync(file, "utf8");

/** The globe on the page carries its own hands: drag, wheel, keys and its range (0.1 to 20 times). */
const hands = (page: Page): Promise<unknown> => checkHands(page, { selector: "chikyu-earth", read: readElement(page, "chikyu-earth"), tall: true, limits: { zoomMin: 0.1, zoomMax: 20 } });

await step("readme", () => {
  // The TypeScript and JavaScript blocks of the README and of the guides that hold its longer sections: each one is type-checked, and run unless it says `no-run` (it needs a browser).
  const folder = join(usage, "readme");
  mkdirSync(folder, { recursive: true });
  const pages = ["README.md", ...["the-views", "layers", "places-and-data", "satellites-and-passes", "controls-and-element", "reference", "limits-and-support"].map((name) => `docs/guides/${name}.md`)];
  const blocks = pages.flatMap((page) => [...readFileSync(at(page), "utf8").matchAll(/^```(ts|js|mjs)( [^\n]*)?\n([\s\S]*?)^```$/gm)]);
  if (blocks.length < 3) throw new Error("the README has no code blocks to check");
  const names = blocks.map((block, index) => {
    const name = `block-${index + 1}.${block[1] === "ts" ? "ts" : "mjs"}`;
    // A block that only shows a call leaves its value unused; making it a module keeps the files apart.
    writeFileSync(join(folder, name), `${block[3]}\nexport {};\n`);
    return { name, run: !(block[2] ?? "").includes("no-run") };
  });
  writeFileSync(join(folder, "tsconfig.json"), JSON.stringify({ compilerOptions: { target: "ES2022", module: "esnext", moduleResolution: "bundler", strict: true, noEmit: true, allowImportingTsExtensions: true, lib: ["es2023", "dom", "dom.iterable"], types: [], skipLibCheck: true }, include: names.filter((one) => one.name.endsWith(".ts")).map((one) => one.name) }));
  sh(process.execPath, [require.resolve("typescript/bin/tsc"), "-p", join(folder, "tsconfig.json")], usage);
  for (const one of names) if (one.run) sh(process.execPath, [join(folder, one.name)], usage);
});

await step("node", () => {
  const out = execFileSync(process.execPath, [join(examples("node"), "server.mjs")], { cwd: usage, encoding: "utf8" }).trim();
  if (!/^\d+ 177$/.test(out)) throw new Error(`unexpected output: ${out}`);
});

await step("node-satellites", () => {
  const out = execFileSync(process.execPath, [join(examples("node"), "satellites.mjs")], { cwd: usage, encoding: "utf8" }).trim();
  if (!/^ISS \(ZARYA\): \d+ km up, 7\.\d\d km\/s$/.test(out)) throw new Error(`unexpected output: ${out}`);
});

await step("node-place", () => {
  const out = execFileSync(process.execPath, [join(examples("node"), "place.mjs")], { cwd: usage, encoding: "utf8" }).trim().split("\n");
  const want = ["FR europe", "pacific-ocean true", "Paris 157", "atlantic-ocean ES FR"];
  if (out.join("|") !== want.join("|")) throw new Error(`unexpected output: ${out.join("|")}`);
});

await step("node-photos", () => {
  const out = execFileSync(process.execPath, [join(examples("node"), "photos.mjs")], { cwd: usage, encoding: "utf8" }).trim().split("\n");
  const want = ["VIIRS_NOAA20_CorrectedReflectance_TrueColor 2026-11-10", "2 283+229", "2026-11-10 2026-11-09 2026-11-08", "Imagery: NASA GIBS / Worldview (NASA). Not endorsed by NASA."];
  if (out.join("|") !== want.join("|")) throw new Error(`unexpected output: ${out.join("|")}`);
});

await step("node-catalogue-rows", () => {
  const out = execFileSync(process.execPath, [join(examples("node"), "catalogue-rows.mjs")], { cwd: usage, encoding: "utf8" }).trim().split("\n");
  const want = ["Hubble / ハッブル (HST)", "HST", "14"];
  if (out.join("|") !== want.join("|")) throw new Error(`unexpected output: ${out.join("|")}`);
});

await step("node-meteors", () => {
  const out = execFileSync(process.execPath, [join(examples("node"), "meteors.mjs")], { cwd: usage, encoding: "utf8" }).trim().split("\n");
  if (!/^Perseids \(PER\): \d+\.\d an hour$/.test(out[0] ?? "")) throw new Error(`unexpected output: ${out.join("|")}`);
  if (!/^Overhead at 58 N, -?\d+ E; Tokyo: \d+ an hour$/.test(out.at(-1) ?? "")) throw new Error(`unexpected output: ${out.join("|")}`);
});

await step("node-meteor-strength", () => {
  const out = execFileSync(process.execPath, [join(examples("node"), "meteor-strength.mjs")], { cwd: usage, encoding: "utf8" }).trim().split("\n");
  const want = ["1 0.3 1 1", "strength 1: 2.5 a second", "strength 0.3: 0.75 a second", "strength 0: 0 a second"];
  if (out.join("|") !== want.join("|")) throw new Error(`unexpected output: ${out.join("|")}`);
});

await step("node-catalogue", () => {
  const out = execFileSync(process.execPath, [join(examples("node"), "catalogue.mjs")], { cwd: usage, encoding: "utf8" }).trim().split("\n");
  const want = ["MADE-UP COMSAT PAY geo", "MADE-UP DEB DEB leo", "2 100123 PRC Payloads, Rocket bodies, Debris, Unknown"];
  if (out.join("|") !== want.join("|")) throw new Error(`unexpected output: ${out.join("|")}`);
});

await step("node-body-label", () => {
  const out = execFileSync(process.execPath, [join(examples("node"), "body-label.mjs")], { cwd: usage, encoding: "utf8" }).trim().split("\n");
  const want = ['null {"look":"painted","strength":0.5,"repeat":"once","latitude":0,"facing":false}', '{"look":"etched","strength":0.8,"repeat":"both","latitude":55,"facing":false}', "EARTH 地球 7"];
  if (out.join("|") !== want.join("|")) throw new Error(`unexpected output: ${out.join("|")}`);
});

await step("door-node", () => {
  const out = execFileSync(process.execPath, [join(examples("door"), "source.mjs")], { cwd: usage, encoding: "utf8" }).trim().split("\n");
  const want = [/^1 element set kept, 1 left out: ISS \(ZARYA\)$/, /^the day map answers mine\/3\/7\/3, mine\/3\/8\/3, mine\/3\/7\/4, mine\/3\/8\/4$/, /^Earth pictures: NASA Earth Observatory .*\(Public domain\); My map, A\. Person \(2026\) \(CC BY-NC 4\.0; non-commercial\)\.$/, /^地球の画像：NASA Earth Observatory.*（パブリックドメイン）／私のデータ（A\. Person、2026年）（CC BY-NC 4\.0、非営利のみ）$/, /^0 day maps with the source off$/];
  want.forEach((pattern, at) => {
    if (!pattern.test(out[at] ?? "")) throw new Error(`line ${at + 1} is not what the guide says: ${out[at]}`);
  });
});

await step("node-passes", () => {
  const out = execFileSync(process.execPath, [join(examples("node"), "passes.mjs")], { cwd: usage, encoding: "utf8" }).trim();
  if (!/^ISS \(ZARYA\): highest \d+ degrees in the [NESW]+, (visible|daylight|shadow|faint)$/.test(out)) throw new Error(`unexpected output: ${out}`);
});

await step("node-history", () => {
  const out = execFileSync(process.execPath, [join(examples("node"), "history.mjs")], { cwd: usage, encoding: "utf8" }).trim().split("\n");
  const want = [/^1998-01-01: before-launch$/, /^2026-11-05: tracked, within \d+ km$/, /^2026-11-20: predicted, within \d+ km$/, /^2031-06-01: decayed$/, /^2026-11-02 \d+ km, 2026-11-09 \d+ km$/];
  want.forEach((pattern, at) => {
    if (!pattern.test(out[at] ?? "")) throw new Error(`line ${at + 1} is not what the guide says: ${out[at]}`);
  });
});

await step("node-flat", () => {
  const out = execFileSync(process.execPath, [join(examples("node"), "flat.mjs")], { cwd: usage, encoding: "utf8" }).trim();
  if (out !== "6 satellites, 20189 km up, 55 degrees, 3 planes (A:2 B:2 C:2)") throw new Error(`unexpected output: ${out}`);
});

await step("node-track", () => {
  const out = execFileSync(process.execPath, [join(examples("node"), "track.mjs")], { cwd: usage, encoding: "utf8" }).trim();
  if (out !== "mark night") throw new Error(`unexpected output: ${out}`);
});

await step("node-missions", () => {
  const out = execFileSync(process.execPath, [join(examples("node"), "missions.mjs")], { cwd: usage, encoding: "utf8" }).trim();
  if (!/^135 flights; STS-1 Columbia, 2 crew: \d+ km up over -?\d+ degrees$/.test(out)) throw new Error(`unexpected output: ${out}`);
});
await step("node-sheets", () => {
  const out = execFileSync(process.execPath, [join(examples("node"), "sheets.mjs")], { cwd: usage, encoding: "utf8" }).trim().split("\n");
  if (out[0] !== "globe map japan night seasons true") throw new Error(`unexpected output: ${out.join("|")}`);
  if (!/^(-?\d+,-?\d+ ){5}-?\d+,-?\d+$/.test(out[1] ?? "")) throw new Error(`unexpected output: ${out.join("|")}`);
});
await step("node-ride", () => {
  const out = execFileSync(process.execPath, [join(examples("node"), "ride.mjs")], { cwd: usage, encoding: "utf8" }).trim();
  if (out !== "The horizon is 70 degrees from straight down; the camera looks -0.53, 0.00, -0.85.") throw new Error(`unexpected output: ${out}`);
});

await step("node-track-state", () => {
  const out = execFileSync(process.execPath, [join(examples("node"), "track-state.mjs")], { cwd: usage, encoding: "utf8" }).trim();
  if (!/^Heading (N|NE|E|SE|S|SW|W|NW) \d+ degrees, going (north|south), (in sunlight|in the Earth's shadow)\.$/.test(out)) throw new Error(`unexpected output: ${out}`);
});

await step("typescript", () => {
  writeFileSync(join(examples("typescript"), "tsconfig.json"), JSON.stringify({ compilerOptions: { target: "ES2022", module: "esnext", moduleResolution: "bundler", strict: true, noEmit: true, lib: ["es2023", "dom", "dom.iterable"], types: [], skipLibCheck: true }, include: ["index.ts"] }));
  sh(process.execPath, [require.resolve("typescript/bin/tsc"), "-p", join(examples("typescript"), "tsconfig.json")], usage);
  // The same file, run: types are erased, so it is plain JavaScript to Node.
  const run = execFileSync(process.execPath, [join(examples("typescript"), "index.ts")], { cwd: usage, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  if (!/\d+ Japan 177/.test(run)) throw new Error(`unexpected output: ${run}`);
});

// The star names are hoshi-stars' sky labels, an optional peer: a page without it still type-checks (the look of the names is chikyu-earth's own type), and bundles with it left out.
await step("sky-names-without-hoshi", () => {
  if (existsSync(join(usage, "node_modules", "@johnmorrisdotca", "hoshi-stars"))) throw new Error("hoshi-stars is installed: this step is about a page without it");
  writeFileSync(join(examples("typescript"), "tsconfig.sky.json"), JSON.stringify({ compilerOptions: { target: "ES2022", module: "esnext", moduleResolution: "bundler", strict: true, noEmit: true, lib: ["es2023", "dom", "dom.iterable"], types: [], skipLibCheck: false }, include: ["sky-names.ts"] }));
  sh(process.execPath, [require.resolve("typescript/bin/tsc"), "-p", join(examples("typescript"), "tsconfig.sky.json")], usage);
});

// The one script tag and the one element: with nothing else on the page it zooms, drags and takes the keys, at a desk's size and a phone's.
for (const [name, phone] of [["cdn-jsdelivr", false], ["cdn-jsdelivr-phone", true]] as const) {
  await step(name, async () => {
    await opened(
      async (page) => {
        await page.route("https://cdn.jsdelivr.net/**", async (route) => {
          const { pathname } = new URL(route.request().url());
          if (pathname !== "/npm/@johnmorrisdotca/chikyu-earth/element/+esm") return route.fulfill({ status: 404, body: "" });
          return route.fulfill({ body: await bundleOf(modules("element.js")), contentType: "text/javascript" });
        });
        await page.route("https://page.test/**", (route) => route.fulfill({ body: pageOf(join(examples(""), "cdn-jsdelivr.html")), contentType: "text/html" }));
        await page.goto("https://page.test/");
        await seesGlobe(page);
        if ((await page.locator("chikyu-earth").getAttribute("center")) !== "139.7,35.7") throw new Error("the element lost its attributes");
        await checkHands(page, { selector: "chikyu-earth", read: readElement(page, "chikyu-earth"), tall: true, limits: { zoomMin: 0.1, zoomMax: 20 }, touch: true });
      },
      phone,
    );
  });
}

await step("cdn-unpkg", async () => {
  await opened(async (page) => {
    await page.route("https://unpkg.com/**", async (route) => {
      const { pathname, searchParams } = new URL(route.request().url());
      if (!searchParams.has("module")) return route.fulfill({ status: 404, body: "" });
      const body = await unpkgAnswer(pathname);
      return body === null ? route.fulfill({ status: 404, body: "" }) : route.fulfill({ body, contentType: "text/javascript" });
    });
    await page.route("https://page.test/**", (route) => route.fulfill({ body: pageOf(join(examples(""), "cdn-unpkg.html")), contentType: "text/html" }));
    await page.goto("https://page.test/");
    await seesGlobe(page);
  });
});

await step("cdn-passes", async () => {
  // The one script tag and the one element: with the orbit data it is given the element lists the passes over Tokyo and draws the sky dome of the first.
  const sets = (JSON.parse(readFileSync(at("test", "recorded", "passes-elements-2026-11-09.json"), "utf8")) as { sets: unknown[] }).sets;
  await opened(async (page) => {
    await page.clock.setFixedTime(new Date("2026-11-10T00:00:00Z"));
    await page.route("https://cdn.jsdelivr.net/**", async (route) => {
      const { pathname } = new URL(route.request().url());
      if (pathname !== "/npm/@johnmorrisdotca/chikyu-earth/passes/element/+esm") return route.fulfill({ status: 404, body: "" });
      return route.fulfill({ body: await bundleOf(modules("passes/element.js")), contentType: "text/javascript" });
    });
    await page.route("https://example.org/elements.json", (route) => route.fulfill({ body: JSON.stringify(sets), contentType: "application/json", headers: { "access-control-allow-origin": "*" } }));
    await page.route("https://page.test/**", (route) => route.fulfill({ body: pageOf(join(examples(""), "passes.html")), contentType: "text/html" }));
    await page.goto("https://page.test/");
    await page.waitForFunction(() => (document.querySelector("chikyu-passes")?.shadowRoot?.querySelectorAll(".row").length ?? 0) > 0, undefined, { timeout: 20_000 });
    const dome = await page.locator("chikyu-passes").evaluate((el) => el.shadowRoot?.querySelector(".dome svg")?.getAttribute("aria-label") ?? "");
    if (!/ISS|crosses the sky/.test(dome)) throw new Error(`no sky dome: ${dome}`);
  });
});

await step("cdn-flat", async () => {
  // The one script tag and the one element: with the orbit data it is given, the element draws the GPS satellites as dots on the map, coloured by plane, with a marker at the reader's place.
  const file = JSON.parse(readFileSync(at("demo", "elements", "gps.json"), "utf8")) as { fields: string[]; rows: unknown[][] };
  const sets = file.rows.map((row) => Object.fromEntries(file.fields.map((field, i) => [field, row[i]])));
  await opened(async (page) => {
    await page.clock.setFixedTime(new Date("2026-11-04T00:00:00Z"));
    await page.route("https://cdn.jsdelivr.net/**", async (route) => {
      const { pathname } = new URL(route.request().url());
      if (pathname !== "/npm/@johnmorrisdotca/chikyu-earth/flat/define/+esm") return route.fulfill({ status: 404, body: "" });
      return route.fulfill({ body: await bundleOf(modules("flat/define.js")), contentType: "text/javascript" });
    });
    await page.route("https://example.org/gps.json", (route) => route.fulfill({ body: JSON.stringify(sets), contentType: "application/json", headers: { "access-control-allow-origin": "*" } }));
    await page.route("https://page.test/**", (route) => route.fulfill({ body: pageOf(join(examples(""), "flat.html")), contentType: "text/html" }));
    await page.goto("https://page.test/");
    await page.waitForFunction(() => ((document.querySelector("chikyu-flat") as unknown as { stats: { dots: number } } | null)?.stats.dots ?? 0) > 20, undefined, { timeout: 20_000 });
    const planes = await page.locator("chikyu-flat").evaluate((el) => (Reflect.get(el, "planes") as unknown[]).length);
    if (planes !== 6) throw new Error(`the GPS satellites came out in ${planes} planes, not 6`);
  });
});

await step("cdn-realistic", async () => {
  await opened(async (page) => {
    await page.route("https://cdn.jsdelivr.net/**", async (route) => {
      const { pathname } = new URL(route.request().url());
      if (pathname === "/npm/@johnmorrisdotca/chikyu-earth/realistic/element/+esm") return route.fulfill({ body: await bundleOf(modules("realistic/element.js")), contentType: "text/javascript" });
      const picture = /^\/npm\/@johnmorrisdotca\/chikyu-earth\/dist\/textures\/([\w.-]+)$/.exec(pathname);
      if (picture && existsSync(join(installed, "dist", "textures", picture[1]!))) return route.fulfill({ body: readFileSync(join(installed, "dist", "textures", picture[1]!)), contentType: "image/webp" });
      return route.fulfill({ status: 404, body: "" });
    });
    await page.route("https://page.test/**", (route) => route.fulfill({ body: pageOf(join(examples(""), "cdn-realistic.html")), contentType: "text/html" }));
    await page.goto("https://page.test/");
    await page.locator("chikyu-earth-realistic[data-state=live]").waitFor({ timeout: 30_000 });
  });
});

await step("controls", async () => {
  await opened(async (page) => {
    await page.route("https://cdn.jsdelivr.net/**", async (route) => {
      const { pathname } = new URL(route.request().url());
      if (pathname === "/npm/@johnmorrisdotca/chikyu-earth/element/+esm") return route.fulfill({ body: await bundleOf(modules("element.js")), contentType: "text/javascript" });
      if (pathname === "/npm/@johnmorrisdotca/kazoku-ui/view-controls/define/+esm") return route.fulfill({ body: await bundleOf(require.resolve("@johnmorrisdotca/kazoku-ui/view-controls/define", { paths: [root] })), contentType: "text/javascript" });
      return route.fulfill({ status: 404, body: "" });
    });
    await page.route("https://page.test/**", (route) => route.fulfill({ body: pageOf(join(examples(""), "controls.html")), contentType: "text/html" }));
    await page.goto("https://page.test/");
    await seesGlobe(page);
    await page.locator("kazoku-view-controls .bar").waitFor({ timeout: 20_000 });
    const before = await page.locator("chikyu-earth").evaluate((el) => el.shadowRoot?.innerHTML ?? "");
    await page.locator("chikyu-earth").focus();
    for (let at = 0; at < 4; at += 1) await page.keyboard.press("ArrowRight");
    await page.waitForFunction((was) => document.querySelector("chikyu-earth")?.shadowRoot?.innerHTML !== was, before, { timeout: 10_000 });
  });
});

await step("iframe", async () => {
  if (!existsSync(at("site", "embed.html"))) throw new Error("site/ is not built: `pnpm test:usage` builds it");
  await opened(async (page) => {
    await serve(page, "https://johnmorrisdotca.github.io", at("site"), "/chikyu-earth");
    await page.route("https://page.test/**", (route) => route.fulfill({ body: pageOf(join(examples(""), "iframe.html")), contentType: "text/html" }));
    await page.goto("https://page.test/");
    const frame = page.frameLocator("iframe");
    await frame.locator("chikyu-earth svg").waitFor({ timeout: 20_000 });
    if ((await frame.locator("chikyu-earth").getAttribute("center")) !== "139.7,35.7") throw new Error("the embed ignored center");
  });
});

// The bundlers and frameworks: built, then opened.
const { build: viteBuild } = await import("vite");
const viteApp = async (name: string, plugins: unknown[] = []): Promise<void> => {
  const dir = examples(name);
  const out = join(usage, "out", name);
  await viteBuild({ root: dir, plugins: plugins as never[], logLevel: "warn", build: { outDir: out, emptyOutDir: true }, base: "./", configFile: false });
  await opened(async (page) => {
    await serve(page, "https://app.test", out);
    await page.goto("https://app.test/");
    await seesGlobe(page);
    await hands(page);
  });
};

await step("vite", () => viteApp("vite"));
await step("react", () => viteApp("react"));
await step("vue", async () => viteApp("vue", [(await import("@vitejs/plugin-vue")).default()]));
await step("svelte", async () => viteApp("svelte", [(await import("@sveltejs/vite-plugin-svelte")).svelte()]));

await step("satellites", async () => {
  // The space view with a satellite on it, built by Vite from the package as npm packs it (three, astronomy-engine and satellite.js are the peers): it must come up live and place the satellite.
  const out = join(usage, "out", "satellites");
  await viteBuild({ root: examples("satellites"), logLevel: "warn", build: { outDir: out, emptyOutDir: true }, base: "./", configFile: false });
  await opened(async (page) => {
    await serve(page, "https://app.test", out);
    await page.route("https://app.test/textures/**", (route) => {
      const file = join(installed, "dist", "textures", new URL(route.request().url()).pathname.slice("/textures/".length));
      return existsSync(file) ? route.fulfill({ body: readFileSync(file), contentType: "image/webp" }) : route.fulfill({ status: 404, body: "" });
    });
    await page.goto("https://app.test/");
    await page.locator("chikyu-space[data-state=live]").waitFor({ timeout: 60_000 });
    await page.waitForFunction(() => (Reflect.get(document.querySelector("chikyu-space")!, "stats") as { satellites: { placed: number } }).satellites.placed === 1, undefined, { timeout: 20_000 });
    await checkHands(page, { selector: "chikyu-space", read: readElement(page, "chikyu-space"), tall: true, limits: { zoomMin: 0.000001, zoomMax: 2.5 } });
  });
});

await step("paths", async () => {
  // The page's own orbit line, built by Vite from the package as npm packs it: the chosen satellite's own line is left out, and one path is drawn in one call.
  const out = join(usage, "out", "paths");
  await viteBuild({ root: examples("paths"), logLevel: "warn", build: { outDir: out, emptyOutDir: true }, base: "./", configFile: false });
  await opened(async (page) => {
    await serve(page, "https://app.test", out);
    await page.route("https://app.test/textures/**", (route) => {
      const file = join(installed, "dist", "textures", new URL(route.request().url()).pathname.slice("/textures/".length));
      return existsSync(file) ? route.fulfill({ body: readFileSync(file), contentType: "image/webp" }) : route.fulfill({ status: 404, body: "" });
    });
    await page.goto("https://app.test/");
    await page.locator("chikyu-space[data-state=live]").waitFor({ timeout: 60_000 });
    await page.waitForFunction(() => {
      const stats = Reflect.get(document.querySelector("chikyu-space")!, "stats") as { paths: { requested: number; drawn: number; draws: number; selectedDrawn: boolean } };
      return stats.paths.requested === 1 && stats.paths.drawn === 1 && stats.paths.draws === 1 && !stats.paths.selectedDrawn;
    }, undefined, { timeout: 20_000 });
  });
});

await step("estimate", async () => {
  // A satellite far from its elements, as an estimate, built by Vite from the package as npm packs it: it must be placed, and said to be an estimate.
  const out = join(usage, "out", "estimate");
  await viteBuild({ root: examples("estimate"), logLevel: "warn", build: { outDir: out, emptyOutDir: true }, base: "./", configFile: false });
  await opened(async (page) => {
    await serve(page, "https://app.test", out);
    await page.route("https://app.test/textures/**", (route) => {
      const file = join(installed, "dist", "textures", new URL(route.request().url()).pathname.slice("/textures/".length));
      return existsSync(file) ? route.fulfill({ body: readFileSync(file), contentType: "image/webp" }) : route.fulfill({ status: 404, body: "" });
    });
    await page.goto("https://app.test/");
    await page.locator("chikyu-space[data-state=live]").waitFor({ timeout: 60_000 });
    await page.waitForFunction(() => {
      const stats = Reflect.get(document.querySelector("chikyu-space")!, "stats") as { satellites: { placed: number; estimated: number } };
      return stats.satellites.placed === 1 && stats.satellites.estimated === 1;
    }, undefined, { timeout: 20_000 });
  });
});

await step("ride", async () => {
  // Riding along with a satellite, built by Vite from the package as npm packs it: the camera must come up at the ISS's height and be moving a minute a second.
  const out = join(usage, "out", "ride");
  await viteBuild({ root: examples("ride"), logLevel: "warn", build: { outDir: out, emptyOutDir: true }, base: "./", configFile: false });
  await opened(async (page) => {
    await serve(page, "https://app.test", out);
    await page.route("https://app.test/textures/**", (route) => {
      const file = join(installed, "dist", "textures", new URL(route.request().url()).pathname.slice("/textures/".length));
      return existsSync(file) ? route.fulfill({ body: readFileSync(file), contentType: "image/webp" }) : route.fulfill({ status: 404, body: "" });
    });
    await page.goto("https://app.test/");
    await page.locator("chikyu-space[data-state=live]").waitFor({ timeout: 60_000 });
    await page.waitForFunction(() => {
      const stats = Reflect.get(document.querySelector("chikyu-space")!, "stats") as { ride: { riding: boolean }; camera: { position: number[] } };
      const height = (Math.hypot(...(stats.camera.position as [number, number, number])) - 1) * 6371;
      return stats.ride.riding && height > 380 && height < 470;
    }, undefined, { timeout: 20_000 });
    await page.waitForFunction(() => (Reflect.get(document.querySelector("chikyu-space")!, "controller") as { limits: { zoomMin: number } }).limits.zoomMin === 0.5, undefined, { timeout: 5000 });
    await checkHands(page, { selector: "chikyu-space", read: readElement(page, "chikyu-space"), tall: true, limits: { zoomMin: 0.5, zoomMax: 40 } });
  });
});

await step("history", async () => {
  // A satellite's history and the Observe view, built by Vite from the package as npm packs it: the satellite must be placed from its set, and a trail of 3 orbits built behind it.
  const out = join(usage, "out", "history");
  await viteBuild({ root: examples("history"), logLevel: "warn", build: { outDir: out, emptyOutDir: true }, base: "./", configFile: false });
  await opened(async (page) => {
    await serve(page, "https://app.test", out);
    await page.route("https://app.test/textures/**", (route) => {
      const file = join(installed, "dist", "textures", new URL(route.request().url()).pathname.slice("/textures/".length));
      return existsSync(file) ? route.fulfill({ body: readFileSync(file), contentType: "image/webp" }) : route.fulfill({ status: 404, body: "" });
    });
    await page.goto("https://app.test/");
    await page.locator("chikyu-space[data-state=live]").waitFor({ timeout: 60_000 });
    await page.waitForFunction(() => {
      const stats = Reflect.get(document.querySelector("chikyu-space")!, "stats") as { satellites: { placed: number; estimated: number; trailPoints: number } };
      return stats.satellites.placed === 1 && stats.satellites.estimated === 1 && stats.satellites.trailPoints >= 3 * 96;
    }, undefined, { timeout: 20_000 });
  });
});

await step("together", async () => {
  // chikyu-earth and wakusei-planets on one page, built by Vite from the package as npm packs it: the Earth's line look must be chikyu-earth's globe with the countries, and Mars must stay wakusei-planets' own line drawing.
  // wakusei-planets sits beside chikyu-earth in node_modules as npm would put it (a copy, not pnpm's link into its store), because it loads chikyu-earth's element by name.
  const wakusei = join(usage, "node_modules", "@johnmorrisdotca", "wakusei-planets");
  cpSync(realpathSync(require.resolve("@johnmorrisdotca/wakusei-planets/package.json", { paths: [root] }).replace(/package\.json$/, "")), wakusei, { recursive: true });
  const out = join(usage, "out", "together");
  await viteBuild({ root: examples("together"), logLevel: "warn", build: { outDir: out, emptyOutDir: true }, base: "./", configFile: false });
  await opened(async (page) => {
    await serve(page, "https://app.test", out);
    await page.goto("https://app.test/");
    await page.waitForFunction(() => (document.querySelector('wakusei-body[body="earth"]')?.shadowRoot?.querySelector("chikyu-earth")?.shadowRoot?.querySelectorAll("svg path").length ?? 0) > 50, undefined, { timeout: 30_000 });
    await page.waitForFunction(() => document.querySelector('wakusei-body[body="mars"]')?.shadowRoot?.querySelector("#stage svg") != null, undefined, { timeout: 30_000 });
    if (await page.locator('wakusei-body[body="mars"]').evaluate((el) => el.shadowRoot?.querySelector("chikyu-earth") != null)) throw new Error("Mars was drawn as a globe");
  });
});

await step("earth-only", async () => {
  // Every entry point of chikyu-earth bundles with wakusei-planets missing: nothing in the package imports it.
  const refuse = { name: "no-wakusei", setup: (build: import("esbuild").PluginBuild) => build.onResolve({ filter: /wakusei-planets/ }, (args) => ({ errors: [{ text: `${args.importer} imports ${args.path}` }] })) };
  for (const entry of ["index.js", "element.js", "realistic/element.js", "markers/index.js", "satellites/index.js", "passes/index.js", "passes/element.js", "flat/index.js", "flat/define.js", "space/element.js", "catalogue/index.js", "track/index.js"]) {
    await esbuild({ entryPoints: [modules(entry)], bundle: true, format: "esm", write: false, absWorkingDir: root, logLevel: "silent", plugins: [refuse], external: ["three", "astronomy-engine", "satellite.js", "@johnmorrisdotca/kazoku-ui", "@johnmorrisdotca/kazoku-ui/*", "three/*"] });
  }
  await esbuild({ entryPoints: [modules("track/define.js")], bundle: true, format: "esm", write: false, absWorkingDir: root, logLevel: "silent", plugins: [refuse], external: ["three", "astronomy-engine", "satellite.js", "@johnmorrisdotca/kazoku-ui", "@johnmorrisdotca/kazoku-ui/*", "three/*", "@johnmorrisdotca/chizu", "@johnmorrisdotca/chizu/*"] });
});

await step("no-cultures", async () => {
  // The entries without sky cultures bundle with every `hoshi-stars/cultures/*` import refused, so nothing of the Chinese, Japanese or Western sky is in a build that uses them; the default entries do import all three (the control: the refusal would be vacuous otherwise).
  const external = ["three", "astronomy-engine", "satellite.js", "@johnmorrisdotca/kazoku-ui", "@johnmorrisdotca/kazoku-ui/*", "three/*", "@johnmorrisdotca/hoshi-stars", "@johnmorrisdotca/hoshi-stars/*"];
  for (const [entry, bare] of [["space/no-cultures.js", "space/element.js"], ["realistic/no-cultures.js", "realistic/element.js"]] as const) {
    const refused: string[] = [];
    const refuse = { name: "no-cultures", setup: (build: import("esbuild").PluginBuild) => build.onResolve({ filter: /hoshi-stars\/cultures\// }, (args) => {
      refused.push(args.path);
      return { errors: [{ text: `${args.importer} imports ${args.path}` }] };
    }) };
    await esbuild({ entryPoints: [modules(entry)], bundle: true, format: "esm", write: false, absWorkingDir: root, logLevel: "silent", plugins: [refuse], external });
    if (refused.length > 0) throw new Error(`${entry} imports ${refused.join(", ")}`);
    const seen: string[] = [];
    const watch = { name: "watch-cultures", setup: (build: import("esbuild").PluginBuild) => build.onResolve({ filter: /hoshi-stars\/cultures\// }, (args) => {
      seen.push(args.path);
      return { path: args.path, external: true };
    }) };
    await esbuild({ entryPoints: [modules(bare)], bundle: true, format: "esm", write: false, absWorkingDir: root, logLevel: "silent", plugins: [watch], external });
    if (new Set(seen).size !== 3) throw new Error(`${bare} should import the three cultures, it imports ${[...new Set(seen)].join(", ") || "none"}`);
  }
});

await step("react-ssr", async () => {
  const script = join(usage, "ssr-react.tsx");
  writeFileSync(script, `import { renderToString } from "react-dom/server";\nimport { ChikyuEarth } from "./examples/react/ChikyuEarth";\nconst html = renderToString(<ChikyuEarth />);\nif (!html.includes("<chikyu-earth")) throw new Error("no element in " + html);\nconsole.log(html);\n`);
  const out = join(usage, "ssr-react.mjs");
  await esbuild({ entryPoints: [script], outfile: out, bundle: true, platform: "node", format: "esm", jsx: "automatic", absWorkingDir: root, logLevel: "silent", external: ["react", "react-dom"], splitting: false });
  const html = execFileSync(process.execPath, [out], { cwd: root, encoding: "utf8" });
  if (!html.includes('center="139.7,35.7"')) throw new Error(`the server render lost the attributes: ${html}`);
});

await step("webpack", async () => {
  const { default: webpack } = await import("webpack");
  const dir = examples("webpack");
  const config = (await import(pathToFileURL(join(dir, "webpack.config.mjs")).href)).default as Record<string, unknown>;
  const stats = await new Promise<import("webpack").Stats>((resolve, reject) => {
    webpack({ ...config, context: dir, output: { ...(config["output"] as object), path: join(usage, "out", "webpack") } } as import("webpack").Configuration, (error, result) => (error || !result ? reject(error ?? new Error("no result")) : resolve(result)));
  });
  if (stats.hasErrors()) throw new Error(stats.toString({ colors: false, errors: true }));
  const out = join(usage, "out", "webpack");
  writeFileSync(join(out, "index.html"), `<!doctype html><html><body><script src="main.js"></script></body></html>`);
  await opened(async (page) => {
    await serve(page, "https://app.test", out);
    await page.goto("https://app.test/");
    await seesGlobe(page);
    await hands(page);
  });
});

await step("angular", async () => {
  const dir = examples("angular");
  const out = join(usage, "out", "angular");
  writeFileSync(join(dir, "tsconfig.json"), JSON.stringify({ compilerOptions: { target: "ES2022", module: "esnext", experimentalDecorators: true, useDefineForClassFields: false } }));
  await esbuild({ entryPoints: [join(dir, "main.ts")], outdir: out, bundle: true, splitting: true, format: "esm", tsconfig: join(dir, "tsconfig.json"), absWorkingDir: root, logLevel: "silent", minify: true });
  writeFileSync(join(out, "index.html"), readFileSync(join(dir, "index.html")));
  await opened(async (page) => {
    await serve(page, "https://app.test", out);
    await page.goto("https://app.test/");
    await seesGlobe(page);
    await hands(page);
  });
});

await browser?.then((instance) => instance.close(), () => undefined);

// 4. The guides and the README hold what was tested, word for word.
const FILES: Record<string, string[]> = {
  "cdn-jsdelivr.html": ["README.md", "docs/guides/html-and-cdn.md", "docs/guides/ja/html-and-cdn.md"],
  "cdn-realistic.html": ["docs/guides/html-and-cdn.md", "docs/guides/ja/html-and-cdn.md"],
  "controls.html": ["README.md", "docs/guides/getting-started.md", "docs/guides/ja/getting-started.md"],
  "cdn-unpkg.html": ["docs/guides/html-and-cdn.md", "docs/guides/ja/html-and-cdn.md"],
  "iframe.html": ["docs/guides/embed-in-an-iframe.md", "docs/guides/ja/embed-in-an-iframe.md"],
  "vite/main.ts": ["docs/guides/bundlers.md", "docs/guides/ja/bundlers.md", "docs/guides/two-packages.md", "docs/guides/ja/two-packages.md"],
  "vite/index.html": ["docs/guides/bundlers.md", "docs/guides/ja/bundlers.md"],
  "webpack/src/index.js": ["docs/guides/bundlers.md", "docs/guides/ja/bundlers.md"],
  "webpack/webpack.config.mjs": ["docs/guides/bundlers.md", "docs/guides/ja/bundlers.md"],
  "react/ChikyuEarth.tsx": ["README.md", "docs/guides/frameworks.md", "docs/guides/ja/frameworks.md"],
  "react/chikyu-earth.d.ts": ["docs/guides/frameworks.md", "docs/guides/ja/frameworks.md"],
  "vue/EarthGlobe.vue": ["docs/guides/frameworks.md", "docs/guides/ja/frameworks.md"],
  "vue/main.ts": ["docs/guides/frameworks.md", "docs/guides/ja/frameworks.md"],
  "svelte/ChikyuEarth.svelte": ["docs/guides/frameworks.md", "docs/guides/ja/frameworks.md"],
  "angular/chikyu-earth.component.ts": ["docs/guides/frameworks.md", "docs/guides/ja/frameworks.md"],
  "typescript/index.ts": ["docs/guides/typescript-and-node.md", "docs/guides/ja/typescript-and-node.md"],
  "typescript/sky-names.ts": ["docs/guides/sky-names.md", "docs/guides/ja/sky-names.md"],
  "node/server.mjs": ["docs/guides/typescript-and-node.md", "docs/guides/ja/typescript-and-node.md"],
  "node/satellites.mjs": ["docs/guides/satellites.md", "docs/guides/ja/satellites.md"],
  "node/catalogue-rows.mjs": ["docs/guides/satellites.md", "docs/guides/ja/satellites.md"],
  "node/place.mjs": ["docs/guides/place-of.md", "docs/guides/ja/place-of.md"],
  "node/photos.mjs": ["docs/guides/satellite-photos.md", "docs/guides/ja/satellite-photos.md"],
  "node/meteors.mjs": ["docs/guides/meteors.md", "docs/guides/ja/meteors.md"],
  "node/meteor-strength.mjs": ["docs/guides/meteors.md", "docs/guides/ja/meteors.md"],
  "node/body-label.mjs": ["docs/guides/body-label.md", "docs/guides/ja/body-label.md"],
  "node/catalogue.mjs": ["docs/guides/catalogue.md", "docs/guides/ja/catalogue.md"],
  "door/source.mjs": ["docs/guides/places-and-data.md", "docs/guides/ja/places-and-data.md", "docs/guides/data-door.md", "docs/guides/ja/data-door.md"],
  "satellites/index.html": ["docs/guides/satellites.md", "docs/guides/ja/satellites.md"],
  "satellites/main.ts": ["docs/guides/satellites.md", "docs/guides/ja/satellites.md"],
  "node/passes.mjs": ["docs/guides/passes.md", "docs/guides/ja/passes.md"],
  "passes.html": ["docs/guides/passes.md", "docs/guides/ja/passes.md"],
  "node/history.mjs": ["docs/guides/satellite-history.md", "docs/guides/ja/satellite-history.md"],
  "history/index.html": ["docs/guides/satellite-history.md", "docs/guides/ja/satellite-history.md"],
  "history/main.ts": ["docs/guides/satellite-history.md", "docs/guides/ja/satellite-history.md"],
  "node/flat.mjs": ["docs/guides/flat-map.md", "docs/guides/ja/flat-map.md"],
  "node/track.mjs": ["docs/guides/ground-track.md", "docs/guides/ja/ground-track.md"],
  "flat.html": ["docs/guides/flat-map.md", "docs/guides/ja/flat-map.md"],
  "node/missions.mjs": ["docs/guides/missions.md", "docs/guides/ja/missions.md"],
  "node/sheets.mjs": ["docs/guides/printable-sheets.md", "docs/guides/ja/printable-sheets.md"],
  "node/ride.mjs": ["docs/guides/ride-along.md", "docs/guides/ja/ride-along.md"],
  "node/track-state.mjs": ["docs/guides/ride-along.md", "docs/guides/ja/ride-along.md"],
  "paths/index.html": ["docs/guides/satellites.md", "docs/guides/ja/satellites.md"],
  "paths/main.ts": ["docs/guides/satellites.md", "docs/guides/ja/satellites.md"],
  "estimate/index.html": ["docs/guides/satellites.md", "docs/guides/ja/satellites.md"],
  "estimate/main.ts": ["docs/guides/satellites.md", "docs/guides/ja/satellites.md"],
  "ride/index.html": ["docs/guides/ride-along.md", "docs/guides/ja/ride-along.md"],
  "ride/main.ts": ["docs/guides/ride-along.md", "docs/guides/ja/ride-along.md"],
  "together/index.html": ["docs/guides/two-packages.md", "docs/guides/ja/two-packages.md"],
  "together/main.ts": ["docs/guides/two-packages.md", "docs/guides/ja/two-packages.md"],
};
const normal = (text: string) => text.replace(/\r\n/g, "\n").trim();
const unlisted = (folder: string): string[] => readdirSync(at("examples", folder), { withFileTypes: true }).flatMap((entry) => (entry.isDirectory() ? unlisted(join(folder, entry.name)) : [relative("", join(folder, entry.name)).split("\\").join("/")]));
const known = new Set([...Object.keys(FILES), "angular/index.html", "angular/main.ts", "react/index.html", "react/main.tsx", "svelte/index.html", "svelte/main.ts", "vue/index.html"]);
await step("guide-examples", () => {
  const problems: string[] = [];
  for (const [file, places] of Object.entries(FILES)) {
    const code = normal(readFileSync(at("examples", file), "utf8"));
    for (const place of places) {
      if (!normal(readFileSync(at(place), "utf8")).includes(code)) problems.push(`${place} does not hold examples/${file} word for word`);
    }
  }
  for (const file of unlisted("")) {
    if (!known.has(file)) problems.push(`examples/${file} is not listed in scripts/check-usage.ts: say where the guides show it`);
  }
  if (problems.length) throw new Error(problems.join("\n"));
});

console.log(failures.length === 0 ? `\nusage ok: ${results.length} ways to use ${NAME}` : `\n${failures.length} failure${failures.length === 1 ? "" : "s"}:\n- ${failures.join("\n- ")}`);
if (failures.length > 0) process.exit(1);
