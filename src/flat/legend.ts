import { say, type FlatLang } from "./words.ts";

/** One line of the key: the little picture it has (a class of the stylesheet), its words, and the colours of its dots. */
export interface LegendEntry {
  glyph: string;
  text: string;
  colours?: readonly string[];
}

/** Writes the key: the button that folds it and the list under it. */
export function fillLegend(box: HTMLElement, lang: FlatLang, open: boolean, entries: readonly LegendEntry[]): void {
  const d = box.ownerDocument;
  const toggle = d.createElement("button");
  toggle.type = "button";
  toggle.setAttribute("part", "button");
  toggle.dataset["act"] = "key";
  toggle.setAttribute("aria-expanded", String(open));
  toggle.setAttribute("aria-controls", "legend-list");
  toggle.setAttribute("aria-label", say(lang, open ? "keyHide" : "keyShow"));
  toggle.textContent = `${say(lang, "key")} ${open ? "▾" : "▸"}`;
  const list = d.createElement("ul");
  list.id = "legend-list";
  list.setAttribute("aria-label", say(lang, "keyMarks"));
  list.hidden = !open;
  for (const entry of entries) {
    const item = d.createElement("li");
    const glyph = d.createElement("span");
    glyph.className = `g ${entry.glyph}`;
    glyph.setAttribute("aria-hidden", "true");
    for (const colour of entry.colours ?? []) {
      const dot = d.createElement("i");
      dot.style.setProperty("--c", colour);
      glyph.append(dot);
    }
    item.append(glyph, entry.text);
    list.append(item);
  }
  box.replaceChildren(toggle, list);
}
