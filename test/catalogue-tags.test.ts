import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "vitest";
import { TAGS, packCatalogue, readCatalogueRecords, unpackCatalogue } from "../src/catalogue/index.ts";
import { countryList, findCountries } from "../src/index.ts";
import { CATALOGUE, SATELLITE_GROUPS, catalogueFacets, catalogueRows, findCatalogueTags, findInCatalogue } from "../src/satellites/index.ts";

const SAMPLE = readFileSync(new URL("./recorded/catalogue-gp-sample-2026-11-11.json", import.meta.url), "utf8");
const { records: sample } = readCatalogueRecords(SAMPLE);
const outer = readCatalogueRecords(JSON.stringify({ ...sample[0]!.set, NORAD_CAT_ID: 123456, MEAN_MOTION: 10, OBJECT_TYPE: "PAYLOAD" })).records[0]!;

test("all tags have English and Japanese words, readings and valid parent chains", () => {
  const byId = new Map(TAGS.map((tag) => [tag.id, tag]));
  assert.equal(byId.size, TAGS.length);
  for (const tag of TAGS) {
    assert.match(tag.id, /^[a-z]+(?:-[a-z]+)*$/);
    assert.ok(tag.en.trim() && tag.ja.trim());
    assert.match(tag.reading, /^[ぁ-ゖー]+$/);
    for (const terms of [tag.search.en, tag.search.ja]) {
      assert.ok(terms.length > 0 && terms.every((term) => term.trim() !== ""));
    }
    for (const text of [tag.id, tag.en, tag.ja, tag.reading, ...tag.search.en, ...tag.search.ja]) {
      assert.ok(findCatalogueTags(text).includes(tag), text);
    }
    const ancestors = new Set([tag.id]);
    let parent = tag.parent;
    while (parent) {
      const next = byId.get(parent);
      assert.ok(next, parent);
      assert.ok(!ancestors.has(parent), `cycle at ${parent}`);
      ancestors.add(parent);
      parent = next.parent;
    }
  }
});

test("all catalogue records and rows carry sorted tags with every parent, and every tag is used", () => {
  const byId = new Map(TAGS.map((tag) => [tag.id, tag]));
  const used = new Set<string>();
  for (const record of [...CATALOGUE, ...SATELLITE_GROUPS, ...catalogueRows(), ...sample, outer, ...countryList()]) {
    assert.ok(record.tags.length > 0);
    assert.deepEqual(record.tags, [...new Set(record.tags)].sort());
    for (const id of record.tags) {
      const tag = byId.get(id);
      assert.ok(tag, id);
      if (tag.parent) assert.ok(record.tags.includes(tag.parent), id);
      used.add(id);
    }
  }
  assert.deepEqual(used, new Set(byId.keys()));
  const ids = findCatalogueTags("GNSS").map((tag) => tag.id);
  const groups = catalogueRows().filter((row) => row.tags.some((id) => ids.includes(id)));
  assert.deepEqual(groups.map((row) => row.id), ["gps", "glonass", "galileo", "beidou"]);
  assert.deepEqual(JSON.parse(JSON.stringify(catalogueRows())), catalogueRows());
});

test("tag queries reach the intended named satellites in both languages and kana", () => {
  const geo = [60133, 41836, 54743, 41882];
  for (const query of ["静止軌道", "せいしきどう", "geostationary-orbit", "geostationary orbits"]) {
    assert.deepEqual(findInCatalogue(query).map((record) => record.noradId), geo);
  }
  assert.equal(findInCatalogue("robotic space telescope")[0]?.noradId, 20580);
  assert.ok(findInCatalogue("robotic space telescope").some((record) => record.noradId === 25867));
  assert.equal(findInCatalogue("low Earth orbit")[0]?.noradId, 25544);
  assert.equal(findInCatalogue("ＴＥＲＲＡ")[0]?.noradId, 25994);
  assert.equal(findInCatalogue("２５５４４")[0]?.noradId, 25544);
  assert.equal(findInCatalogue("R/B")[0]?.noradId, 44909);
  assert.ok(findInCatalogue("remote sensing", 8).some((entry) => entry.noradId === 41335));
  for (const text of ["", "  ", "...", "globe-tag-zzq-2026"]) assert.deepEqual(findInCatalogue(text), []);
});

test("filters and tag facets count each named satellite before the result limit", () => {
  const filters = { group: "weather", tag: ["low-earth-orbit", "geostationary-orbit"] };
  assert.equal(findInCatalogue("weather satellites", 2, filters).length, 2);
  assert.deepEqual(catalogueFacets("weather satellites", filters), {
    total: 8,
    tags: { "low-earth-orbit": 4, "geostationary-orbit": 4, "geosynchronous-orbit": 4, payload: 8, weather: 8 },
  });
  assert.equal(catalogueFacets("", { group: "weather", tag: "geosynchronous-orbit" }).total, 4);
  assert.equal(catalogueFacets().total, CATALOGUE.length);
  assert.deepEqual(catalogueFacets("globe-tag-zzq-2026"), { total: 0, tags: {} });
});

test("imported OMM tags agree with packed readers and reflect the current kind", () => {
  const file = unpackCatalogue(packCatalogue([...sample, outer]));
  assert.deepEqual(file.records().map((record) => record.tags), [...sample, outer].map((record) => record.tags));
  assert.deepEqual(file.recordAt(0).tags, ["low-earth-orbit", "payload"]);
  assert.deepEqual(outer.tags, ["outer-low-orbit", "payload"]);
  const record = file.recordAt(0);
  record.kind = "RB";
  assert.deepEqual(record.tags, ["low-earth-orbit", "rocket-body"]);
});

test("outlines inherit Chizu's group and keep names and codes searchable", () => {
  assert.deepEqual(findCountries("ＪＰ")[0]?.tags, ["asia", "country-outline"]);
  assert.equal(findCountries("北米").length, findCountries("North American countries").length);
  assert.ok(findCountries("北米").some((country) => country.alpha2 === "CA"));
  assert.equal(findCountries("country-outline").length, countryList().length);
  assert.deepEqual(findCountries("globe-tag-zzq-2026"), []);
});
