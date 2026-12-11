# Contributing

Chikyu Earth is a small TypeScript package: a line-drawn globe, a web component, and the data baked in.
These are the rules and the commands.

## Set up

```sh
pnpm install
pnpm check        # Biome, strict TypeScript, Vitest coverage, build, package check
```

Work in a git worktree from `origin/main`, one branch per change. Ports: this package owns **8200–8224**
(8200 the demo, 8201 the tests); check a port is free before you use it, and stop only your own processes by PID.

## The rules

- **Draw from public facts, and cite them.** The outlines are Natural Earth's (public domain); names and codes
  are chizu's world-geo (kuni's, by way of chizu). Never copy or trace a map's artwork, a flag, an emblem or any official mark. No SPX, SPXN or SPXIS
  marks in this MIT package.
- **No data of our own, nothing fetched.** The outlines are `@johnmorrisdotca/chizu/world-geo`, shaped by
  `src/countries.ts`. Take newer outlines by updating chizu, and say what a change adds in bytes.
- **Keep it small.** d3-geo and chizu are the runtime dependencies (kazoku-ui is for the demo); do not add another without saying so.
  `globe()` and the rotation helpers stay pure: the same arguments give the same markup.
- **Two looks, one geometry.** A style changes lines and fills, never the shape. Add a look in `src/styles.ts`.
- **A fact with no source is left out, never guessed.**

## Checks

Run these before every push, all green:

```sh
pnpm check        # Biome, strict TypeScript, Vitest coverage, build, package check
pnpm test:demo    # Playwright for the demo, embed and docs, including screenshots and axe
                  # Install browsers with pnpm exec playwright install chromium webkit
pnpm test:usage   # every way to use the package, built or run from the package as npm packs it, and the README's code
pnpm test:readme  # the README's ts blocks, type-checked and run against the packed package
```

Run `pnpm lint` for Biome and `pnpm test:coverage` for the Vitest V8 report. Coverage floors can only rise.

The same tests in CI's Playwright image, when a run on this Mac is not the one that failed:

```sh
pnpm test:e2e:image   # 4 CPUs, all demo tests
pnpm test:e2e:image --project=chromium-desk   # 4 CPUs, desktop Chromium only
```

The screenshot baselines use Chromium desktop in the Linux Playwright image. In a Linux checkout using that image, regenerate intentional changes with `TEST_PORT=8201 pnpm test:demo:one e2e/quality.demo.ts --project=chromium-desk --workers=1 --update-snapshots=changed` and review the PNGs before committing them.

**The docs.** Every export has a TSDoc summary, `@param`, `@returns` and an `@example` that imports the package by its name (`pnpm docs:check` runs them). Guides are Markdown in `docs/guides/` with their Japanese twins in `docs/guides/ja/`: one language to a page. A way of using the package is a file in `examples/`, listed in `scripts/check-usage.ts`, and the guides hold its text word for word. `scripts/docs-site.mjs`, `scripts/family-*.mjs` and `demo/family.css` are the family's shared files: never edit them here.

The demo runs at `pnpm dev` → http://127.0.0.1:8200/chikyu-earth/. If you change what a person sees, look at it:
render it, screenshot it, compare it with the line style of Hako Devices and Uchusen Rockets, and fix what is off.

## Release

Do not tag and do not publish. A release is prepared by bumping `package.json`, moving the CHANGELOG's unreleased
notes under the new version, and pushing; the coordinating session tags when CI is green and the Release workflow
publishes to npm by trusted publishing. Ask first before a new package name, a first publish, a major version, a
deprecation or a licence change.
