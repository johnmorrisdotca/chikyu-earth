// What an element reads from the page around it, and how it tells the page that something could not be drawn.

/** The language of the element or of the nearest thing round it that says one. */
export const languageOf = (element: Element): "en" | "ja" => ((element.closest("[lang]")?.getAttribute("lang") ?? "").toLowerCase().startsWith("ja") ? "ja" : "en");

/** A layer's `onError`: sends `type` from the element, with the reason in words. */
export const tellError =
  (element: Element, type: string) =>
  (error: unknown): void => {
    element.dispatchEvent(new CustomEvent(type, { detail: { reason: error instanceof Error ? error.message : String(error) } }));
  };

/** Writes a line under the picture, only where something changed, so a draw costs the page no layout. */
export function writeNote(note: HTMLElement, text: string, lang: "en" | "ja", hidden = text === ""): void {
  if (note.textContent !== text) note.textContent = text;
  if (note.lang !== lang) note.lang = lang;
  if (note.hidden !== hidden) note.hidden = hidden;
}

/** The least time between two `chikyu-timechange` events while time runs: a few a second at most, however fast the picture is drawn. */
const TIME_EVENT_MS = 250;

/** Tells the page the moment shown: at most four times a second while time runs (`running`, and not from a hidden tab), and once, at once, when it holds. */
export function createTimeTeller(element: Element): (running: boolean, time: number) => void {
  let told = -Infinity;
  return (running, time) => {
    const now = performance.now();
    if (running && (now - told < TIME_EVENT_MS || document.visibilityState === "hidden")) return;
    told = running ? now : -Infinity;
    element.dispatchEvent(new CustomEvent("chikyu-timechange", { detail: { time, running } }));
  };
}
