import { fetchAuroraForecast, FORECAST_PAGE, type AuroraForecast, type AuroraStatus } from "./forecast.ts";

const REFRESH_AGE_MS = 30 * 60_000;
const REQUEST_LIMIT_MS = 2_000;
const words = {
  en: { loading: "Loading the aurora forecast…", unavailable: "The aurora forecast is unavailable right now.", source: "NOAA SWPC aurora forecast", observed: "Observed", forecast: "Forecast" },
  ja: { loading: "オーロラ予報を読み込んでいます…", unavailable: "現在、オーロラ予報を利用できません。", source: "NOAA SWPCのオーロラ予報", observed: "観測", forecast: "予報" },
};

export function auroraEnabled(owner: HTMLElement): boolean {
  return owner.hasAttribute("aurora") && owner.getAttribute("aurora") !== "off";
}

/** The shared forecast lifecycle and its credit line, for both three-dimensional Earth views. */
export function createAuroraHost(owner: HTMLElement, changed: (snapshot: AuroraForecast | null) => void) {
  let doc: Document | undefined;
  let note: HTMLElement | undefined;
  let enabled = false;
  let active: AbortController | undefined;
  let lastRead: number | undefined;
  let snapshot: AuroraForecast | null = null;
  let status: AuroraStatus = { state: "off" };

  function renderNote(): void {
    if (!note) return;
    note.hidden = status.state === "off";
    const language = (owner.closest("[lang]")?.getAttribute("lang") ?? "").toLowerCase().startsWith("ja") ? "ja" : "en";
    note.lang = language;
    const label = words[language];
    if (status.state === "ready") {
      const date = new Intl.DateTimeFormat(language, { dateStyle: "medium", timeStyle: "short", timeZone: "UTC", hourCycle: "h23" });
      const utc = (ms: number): string => `${date.format(ms)} UTC`;
      const link = owner.ownerDocument.createElement("a");
      link.href = FORECAST_PAGE;
      link.textContent = label.source;
      note.replaceChildren(link, ` · ${label.observed} ${utc(status.observedAt)} · ${label.forecast} ${utc(status.forecastAt)} · Kp ${status.kp} (${utc(status.kpAt)})`);
    } else {
      note.textContent = status.state === "off" ? "" : label[status.state];
    }
  }

  function show(next: AuroraStatus, forecast: AuroraForecast | null = null): void {
    const dirty = snapshot !== forecast;
    status = next;
    snapshot = forecast;
    renderNote();
    if (dirty) changed(snapshot);
  }

  function abort(): void {
    active?.abort();
    active = undefined;
  }

  async function read(): Promise<void> {
    if (!enabled || !doc || doc.hidden || active) return;
    const request = new AbortController();
    active = request;
    lastRead = Date.now();
    const started = performance.now();
    const deadline = setTimeout(() => {
      if (active !== request) return;
      abort();
      show({ state: "unavailable" });
    }, REQUEST_LIMIT_MS);
    show({ state: "loading" });
    try {
      const forecast = await fetchAuroraForecast(request.signal);
      if (active !== request) return;
      if (request.signal.aborted || performance.now() - started > REQUEST_LIMIT_MS) {
        show({ state: "unavailable" });
      } else {
        const { observedAt, forecastAt, kp, kpAt } = forecast;
        show({ state: "ready", observedAt, forecastAt, kp, kpAt }, forecast);
      }
    } catch {
      if (active === request) show({ state: "unavailable" });
    } finally {
      clearTimeout(deadline);
      request.abort();
      if (active === request) active = undefined;
    }
  }

  function visibility(): void {
    if (doc?.hidden) {
      if (active) {
        abort();
        show({ state: "unavailable" });
      }
    } else if (lastRead === undefined || Date.now() - lastRead > REFRESH_AGE_MS) {
      void read();
    }
  }

  function sync(): void {
    const wanted = auroraEnabled(owner);
    if (!doc || wanted === enabled) {
      renderNote();
      return;
    }
    enabled = wanted;
    lastRead = undefined;
    abort();
    show({ state: enabled ? "loading" : "off" });
    if (enabled) void read();
  }

  return {
    get status(): AuroraStatus { return { ...status }; },
    connect(line: HTMLElement): void {
      doc = owner.ownerDocument;
      note = line;
      doc.addEventListener("visibilitychange", visibility);
      doc.addEventListener("kazoku-languagechange", renderNote);
      sync();
    },
    sync,
    disconnect(): void {
      doc?.removeEventListener("visibilitychange", visibility);
      doc?.removeEventListener("kazoku-languagechange", renderNote);
      doc = undefined;
      note = undefined;
      enabled = false;
      lastRead = undefined;
      abort();
      show({ state: "off" });
    },
  };
}
