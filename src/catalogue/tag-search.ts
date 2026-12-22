import { foldKana } from "../satellites/kana.ts";
import { TAGS, type CatalogueTag } from "./tags.ts";

/** A Latin name made easy to compare: upper case, letters and digits only. */
export const squash = (text: string): string => text.toUpperCase().replace(/[^A-Z0-9]+/g, "");

function tagKey(text: string): string {
  const widthFolded = text.normalize("NFKC");
  return /[぀-ヿ一-鿿]/.test(widthFolded) ? foldKana(widthFolded).toLowerCase().trim() : squash(widthFolded);
}

let TAG_SEARCH_TERMS: Map<string, readonly CatalogueTag[]> | undefined;

function tagSearchTerms(): Map<string, readonly CatalogueTag[]> {
  const index = new Map<string, CatalogueTag[]>();
  for (const tag of TAGS) {
    const keys = new Set([tag.id, tag.en, tag.ja, tag.reading, ...tag.search.en, ...tag.search.ja].map(tagKey));
    for (const key of keys) {
      const previous = index.get(key);
      if (previous) previous.push(tag);
      else index.set(key, [tag]);
    }
  }
  return index;
}

/**
 * Look up a tag by ID, label, kana reading or search word. Use its ID to filter groups, outlines or imported records.
 *
 * @param text - The reader's whole term, in English or Japanese.
 * @returns Matching tags in vocabulary order.
 * @example
 * ```ts
 * import { catalogueRows, findCatalogueTags } from "@johnmorrisdotca/chikyu-earth/satellites";
 *
 * const ids = findCatalogueTags("GNSS").map((tag) => tag.id);
 * console.log(catalogueRows().filter((row) => row.tags.some((id) => ids.includes(id))).map((row) => row.id));
 * ```
 */
export function findCatalogueTags(text: string): readonly CatalogueTag[] {
  const key = tagKey(text);
  if (key === "") return [];
  TAG_SEARCH_TERMS ??= tagSearchTerms();
  return TAG_SEARCH_TERMS.get(key) ?? [];
}
