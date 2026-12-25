// The satellite groups a 3D element holds, in the state its picture draws from: adding and taking away, and what may be read of them.
import type { SatelliteRef, Satellites } from "../satellites/types.ts";
import { satelliteEmphasis } from "./satellite-focus.ts";
import { MAX_ORBIT_GROUP, type SatelliteState, type SatelliteStyle } from "./satellite-layer.ts";

const SATELLITE_COLORS = ["#ffd54f", "#7fd4ff", "#ff8fa3", "#9ef0a8"];

/** Adds a group, or replaces the one of that name, keeping what `style` does not say. */
export function putGroup(state: SatelliteState, group: string, satellites: Satellites, style: Partial<SatelliteStyle>): void {
  const was = state.groups.get(group);
  state.groups.set(group, {
    satellites,
    color: style.color ?? was?.color ?? SATELLITE_COLORS[state.groups.size % SATELLITE_COLORS.length]!,
    size: style.size ?? was?.size ?? 3,
    orbits: (style.orbits ?? was?.orbits ?? false) && satellites.count <= MAX_ORBIT_GROUP,
    visible: was?.visible ?? true,
  });
}

/** Takes a group away with what pointed into it. `true` when it was the one in focus, which the element then tells. */
export function takeGroup(state: SatelliteState, group: string): boolean {
  state.groups.delete(group);
  if (state.selected?.group === group) state.selected = null;
  if (state.hover.ref?.group === group) {
    state.hover.ref = null;
    state.hover.fade = 0;
  }
  if (state.focus?.name !== group) return false;
  state.focus = null;
  return true;
}

/** `ref` as the chosen satellite when there is one at it, else `null`. */
export function refIn(state: SatelliteState, ref: SatelliteRef | null): SatelliteRef | null {
  const found = ref ? state.groups.get(ref.group) : undefined;
  return ref && found && ref.index >= 0 && ref.index < found.satellites.count ? { group: ref.group, index: ref.index } : null;
}

/** An `estimate-far` attribute: absent or `off` is off, `steady` also switches the drag off, anything else is on. */
export const readEstimateFar = (value: string | null): boolean | "steady" => {
  if (value === null || value === "off") return false;
  return value.trim().toLowerCase() === "steady" ? "steady" : true;
};

/** What an event says of a satellite's place: whether it is an estimate, and how far the moment shown is from its elements' own, in days. */
export function estimateOf(state: SatelliteState, ref: SatelliteRef, time: number): { estimated: boolean; estimatedDays: number } {
  const info = state.groups.get(ref.group)?.satellites.info(ref.index, time);
  return { estimated: info?.estimated ?? false, estimatedDays: info?.estimatedDays ?? 0 };
}

export function setEstimateFar(state: SatelliteState, on: boolean | "steady"): void {
  for (const group of state.groups.values()) group.satellites.estimateFar = on;
}

/** Is any group drawn that holds a satellite? */
export function satellitesDrawn(state: SatelliteState): boolean {
  for (const [name, group] of state.groups) if (satelliteEmphasis(name, group.visible, state.focus).drawn && group.satellites.count > 0) return true;
  return false;
}

/** The fastest a satellite of the groups drawn moves, in Earth radii a second of game time, or 0 when they have not said. */
export function fastestDrawn(state: SatelliteState): number {
  let most = 0;
  for (const [name, group] of state.groups) if (satelliteEmphasis(name, group.visible, state.focus).drawn) most = Math.max(most, group.satellites.fastest);
  return most;
}

/** The figures of `stats.satellites` that both 3D elements give. */
export function satelliteFigures(state: SatelliteState) {
  const drawn = state.drawn;
  let propagations = 0;
  let lastBatchMs = 0;
  let maxBatchMs = 0;
  let epochMs = 0;
  for (const group of state.groups.values()) {
    propagations += group.satellites.propagations;
    lastBatchMs = Math.max(lastBatchMs, group.satellites.timing.lastBatchMs);
    maxBatchMs = Math.max(maxBatchMs, group.satellites.timing.maxBatchMs);
    epochMs = Math.max(epochMs, group.satellites.newestEpochMs);
  }
  return { groups: state.groups.size, placed: drawn.placed, segments: drawn.segments, tooFast: drawn.tooFast, dotScale: drawn.dotScale, longestStreakPx: drawn.longestStreakPx, streakCapPx: drawn.streakCapPx, weight: drawn.weight, fade: drawn.fade, earthPx: drawn.earthPx, epochMs, propagations, lastBatchMs, maxBatchMs, updateMs: drawn.updateMs, maxUpdateMs: drawn.maxUpdateMs, averageUpdateMs: drawn.updates ? drawn.totalMs / drawn.updates : 0, updates: drawn.updates, selectedRing: drawn.selectedRing, hoverPath: drawn.hoverPath, hoverOpacity: drawn.hoverOpacity, selectedOpacity: drawn.selectedOpacity, orbitLines: drawn.orbitLines, estimated: drawn.estimated };
}
