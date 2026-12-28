// The code builder: choose a place, how the globe is drawn and its size, and copy the code for any way a page is made. The page is the family's embed panel with this package's choices.
import type { EmbedPanelElement } from "@johnmorrisdotca/kazoku-ui/embed-panel/element";
import { mountEmbedSection } from "./embed-section.ts";

const chooser = (): { word(key: string): string | undefined } | undefined => Reflect.get(globalThis, "chikyuLanguage") as { word(key: string): string | undefined } | undefined;
const section = mountEmbedSection(document.getElementById("embed-panel") as EmbedPanelElement, {
  flatPreview: false,
  say: (key, fallback) => chooser()?.word(key) ?? fallback,
  lang: () => (document.documentElement.lang === "ja" ? "ja" : "en"),
});
document.addEventListener("kazoku-languagechange", () => queueMicrotask(section.update));
document.documentElement.dataset["ready"] = "true";
