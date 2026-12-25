// What the pointer does over a 3D element's satellites and paths: the name and faint orbit of the one it rests on, and the path under it.
import type { SatelliteInfo, SatelliteRef } from "../satellites/types.ts";
import { bindPaths, type PathControls } from "./path-controls.ts";
import type { PathHit } from "./paths.ts";
import { bindSatelliteHover, hoverPathOn, hoverStyleOf, namesOnHover, type SatelliteHover } from "./satellite-hover.ts";
import type { SatelliteState } from "./satellite-layer.ts";

export function bindSatellitePointer(options: {
  element: HTMLElement & { placeSatellite(ref: SatelliteRef): { x: number; y: number; visible: boolean } | null; satelliteInfo(ref: SatelliteRef): SatelliteInfo | undefined; readonly selectedSatellite: SatelliteRef | null };
  model: { satellites: SatelliteState; pick: ((x: number, y: number, radius: number) => SatelliteRef | null) | null; pathAt: ((x: number, y: number, radius: number) => Omit<PathHit, "pointer"> | null) | null };
  request(): void;
  /** Where the name under the pointer is written. */
  labelParent(): HTMLElement | null;
  riding(): boolean;
}): { hover: SatelliteHover; paths: PathControls } {
  const { element, model, request } = options;
  const pick = (x: number, y: number): SatelliteRef | null => model.pick?.(x, y, 12) ?? null;
  const hover = bindSatelliteHover({
    element,
    state: model.satellites,
    pick,
    place: (ref) => element.placeSatellite(ref),
    name: (ref) => element.satelliteInfo(ref)?.name,
    selected: () => element.selectedSatellite,
    request,
    labelParent: options.labelParent,
    pathOn: () => hoverPathOn(element.getAttribute("hover-path"), element.getAttribute("names-on-hover")),
    namesOn: () => namesOnHover(element.getAttribute("names-on-hover")),
    style: () => hoverStyleOf(element),
  });
  hover.sync();
  const paths = bindPaths({ element, state: model.satellites, request, pathAt: (x, y, radius) => model.pathAt?.(x, y, radius) ?? null, pick, riding: options.riding });
  paths.sync();
  return { hover, paths };
}
