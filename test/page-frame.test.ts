// The build puts kazoku-ui's page frame into every demo page. The checker's comment is only the marker the build replaces.
import assert from "node:assert/strict";
import { test } from "vitest";
import { renderBuilder, renderEmbed, renderFullscreen, renderIndex, renderKids } from "../scripts/page.ts";

test("the home page says what it is and credits its data", () => {
  const html = renderIndex();
  assert.match(html, /<h1>Chikyu Earth <span lang="ja">地球<\/span><\/h1>/);
  assert.match(html, /<footer[\s\S]*Projection: d3-geo/);
  assert.match(html, /role="tab" id="tab-earth"/);
  assert.doesNotMatch(html, /<!--(frame|family|tab):/);
});

test("a page that already has Japanese words uses them in the frame", () => {
  const html = renderKids();
  assert.match(html, /印刷するシート/);
});

test("the embed credits its data and has no page header", () => {
  const html = renderEmbed();
  assert.match(html, /<kazoku-page-credits/);
  assert.doesNotMatch(html, /<kazoku-page-header/);
});

test("the home page's tab and credits, and the code builder's header line, are in Japanese too", () => {
  assert.match(renderIndex(), /id="tab-earth"[^>]*data-text-ja="地球"/);
  assert.match(renderIndex(), /<footer[\s\S]*投影: d3-geo/);
  assert.match(renderBuilder(), /what-ja="コード作成ツール"/);
});

test("the full screen page and the code builder say what they are", () => {
  assert.match(renderFullscreen(), /<kazoku-page-header/);
  assert.match(renderBuilder(), /<kazoku-page-header/);
});
