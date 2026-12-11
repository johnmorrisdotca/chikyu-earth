// The demo's own tests: a real browser, real taps. `pnpm test:demo` builds the site and runs them.
// The server is scripts/dev.ts on port 8201, at the site's real address /chikyu-earth/: this package's block of ports is 8200 to 8224.
import { defineConfig, devices } from "@playwright/test";
import { SOFTWARE_GL_ARGS } from "@johnmorrisdotca/kazoku-ui/testing";

const port = Number(process.env.TEST_PORT ?? 8201);
const COST = "*-cost.gl.ts";
const phone = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };

export default defineConfig({
  testDir: "e2e",
  globalSetup: "@johnmorrisdotca/kazoku-ui/testing/global-setup",
  // CI splits the Chromium desk and phone suite: DEMO_SET=freeze is the graphics-memory file alone (15 minutes of the 20 the first half took), DEMO_SET=rest is every other file. Left out, every file runs.
  testMatch: process.env.DEMO_SET === "freeze" ? /[\\/]freeze\.demo\.ts$/ : process.env.DEMO_SET === "rest" ? /^(?!.*[\\/]freeze\.demo\.ts$).*\.demo\.(ts|mjs)$/ : "*.demo.{ts,mjs}",
  fullyParallel: true,
  forbidOnly: true,
  workers: process.env.CI ? 1 : 3,
  timeout: 60_000,
  reporter: "list",
  use: { baseURL: `http://127.0.0.1:${port}`, reducedMotion: "reduce", locale: "en-US" },
  webServer: {
    command: "node scripts/dev.ts",
    env: { PORT: String(port), WITHOUT_TILES: "1" },
    url: `http://127.0.0.1:${port}/chikyu-earth/`,
    reuseExistingServer: false,
  },
  projects: [
    // The realistic Earth: Chromium only (WebGL in software), with precise memory readings and gc() for the leak checks. `pnpm test:soak` runs the long one.
    {
      name: "chromium-gl",
      testMatch: "*.gl.ts",
      // the update-cost check is the next project's, so that it runs alone
      testIgnore: COST,
      use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 900 }, launchOptions: { args: [...SOFTWARE_GL_ARGS, "--enable-precise-memory-info", "--js-flags=--expose-gc"] } },
    },
    // What the satellites cost a frame in JavaScript, timed by the page's wall clock: run it with nothing beside it (`--workers=1`, after the other projects: `pnpm test:demo`, and its own job in CI), or another browser's drawing takes its CPU and the reading doubles (MODULES-1585).
    {
      name: "chromium-cost",
      testMatch: COST,
      use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 900 }, launchOptions: { args: [...SOFTWARE_GL_ARGS, "--enable-precise-memory-info", "--js-flags=--expose-gc"] } },
    },
    {
      name: "soak",
      testMatch: "*.soak.ts",
      timeout: (Number(process.env.SOAK_MINUTES ?? 10) + 4) * 60_000,
      use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 900 }, launchOptions: { args: [...SOFTWARE_GL_ARGS, "--enable-precise-memory-info", "--js-flags=--expose-gc"] } },
    },
    { name: "chromium-desk", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 900 }, launchOptions: { args: [...SOFTWARE_GL_ARGS] } } },
    { name: "chromium-phone", use: { ...devices["Desktop Chrome"], ...phone, launchOptions: { args: [...SOFTWARE_GL_ARGS] } } },
    // WebKit on a desktop viewport with touch: `isMobile` is Chromium's to honour.
    { name: "webkit-desk", use: { ...devices["Desktop Safari"], viewport: { width: 1280, height: 900 } } },
    { name: "webkit-phone", use: { ...devices["Desktop Safari"], viewport: phone.viewport, hasTouch: true } },
  ],
});
