import { expect, test } from "@playwright/test";

test("a keyboard pick reads the signed height at the right pixel and zoom asks for finer tiles", async ({ page }) => {
  await page.route("**/surface/manifest.json", (route) => route.fulfill({ json: { relief: 2, heights: 3 } }));
  await page.route("**/surface/relief/**/*.webp", (route) => {
    const url = route.request().url();
    const colour = url.endsWith("/0/1/0.webp") ? "red" : url.endsWith("/1/3/0.webp") ? "blue" : url.endsWith("/2/5/1.webp") ? "lime" : "black";
    return route.fulfill({
      contentType: "image/svg+xml",
      body: `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${colour}"/></svg>`,
    });
  });
  const tile = Buffer.alloc(512 * 512 * 2);
  tile.writeInt16LE(-45, 128);
  await page.route("**/surface/heights/3/8/4.bin", (route) => route.fulfill({ body: tile }));
  await page.goto("/chikyu-earth/surface.html?lang=en");
  await page.locator("body[data-ready=true]").waitFor();
  const map = page.locator("#map");
  const edge = () => map.evaluate((el) => Array.from((el as HTMLCanvasElement).getContext("2d")!.getImageData(1023, 128, 1, 1).data));
  await map.press("ArrowRight");
  await expect(page.locator("#height")).toHaveText("0.000°, 2.813° · Elevation -45 m");
  const finer = page.waitForResponse("**/surface/relief/1/2/1.webp");
  await page.locator("#in").click();
  expect((await finer).ok()).toBe(true);
  await expect.poll(edge).toEqual([0, 0, 255, 255]);
  await page.locator("#in").click();
  await expect.poll(edge).toEqual([0, 255, 0, 255]);
  await page.locator("#out").click();
  await expect.poll(edge).toEqual([0, 0, 255, 255]);
  await page.locator("#out").click();
  await expect.poll(edge).toEqual([255, 0, 0, 255]);
  await expect(page.locator("#height")).toContainText("-45 m");
  await map.evaluate((canvas) => {
    const rect = canvas.getBoundingClientRect();
    canvas.dispatchEvent(new MouseEvent("click", { clientX: Math.ceil(rect.left), clientY: Math.ceil(rect.top) }));
  });
  const start = (await page.locator("#height").innerText()).split(" · ")[0]!;
  expect(start).toMatch(/, -1(78|79|80)\.\d{3}°$/);
  await map.press("ArrowLeft");
  await expect(page.locator("#height")).toContainText(/, 17[78]\.\d{3}°/);
  await map.press("ArrowRight");
  await expect(page.locator("#height")).toContainText(start);
});

test("the dated cloud picture gives way to Blue Marble if the file is missing", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-28T17:00:00Z"));
  await page.route("**/surface/manifest.json", (route) => route.fulfill({ json: { clouds: "2026-12-27" } }));
  await page.route("**/surface/clouds/2026-12-27.webp", (route) => route.fulfill({ path: "textures/clouds-1024.webp" }));
  await page.goto("/chikyu-earth/surface.html?lang=ja");
  await page.locator("body[data-ready=true]").waitFor();
  await expect(page.locator("#height")).toHaveText("標高データを利用できません。");
  await page.locator("#clouds").click();
  await expect(page.locator("#source")).toContainText("2026-12-27（世界時）");
  await expect(page.locator("#picture")).toHaveJSProperty("naturalWidth", 1024);
  await page.route("**/surface/clouds/2026-12-27.webp", (route) => route.fulfill({ status: 404 }));
  await page.reload();
  await page.locator("body[data-ready=true]").waitFor();
  await page.locator("#clouds").click();
  await expect(page.locator("#picture")).toHaveAttribute("src", "textures/clouds-2048.webp");
  await expect(page.locator("#source")).toContainText("ブルーマーブル");
});
