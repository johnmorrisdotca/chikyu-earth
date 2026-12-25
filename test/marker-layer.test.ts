import { afterEach, expect, test, vi } from "vitest";
import { attachMarkers, type MarkerEventDetail, type MarkerOptions, type OverlayElement, type OverlayPose } from "../src/markers/index.ts";

const ctx = {
  setTransform: () => undefined,
  clearRect: () => undefined,
  beginPath: () => undefined,
  arc: () => undefined,
  rect: () => undefined,
  moveTo: () => undefined,
  lineTo: () => undefined,
  closePath: () => undefined,
  fill: () => undefined,
  stroke: () => undefined,
  fillText: () => undefined,
  measureText: (text: string) => ({ width: text.length * 7 }),
};

class Node extends EventTarget {
  readonly children: Node[] = [];
  readonly dataset: Record<string, string> = {};
  readonly style: Record<string, string> = {};
  readonly attributes = new Map<string, string>();
  readonly ownerDocument = { createElement: () => new Node() };
  parent?: Node;
  className = "";
  textContent = "";
  hidden = false;

  append(...children: Node[]) {
    for (const child of children) child.parent = this;
    this.children.push(...children);
  }

  replaceChildren() {
    this.children.length = 0;
  }

  remove() {
    const siblings = this.parent?.children;
    if (siblings) siblings.splice(siblings.indexOf(this), 1);
  }

  getRootNode() {
    return this;
  }

  setAttribute(name: string, value: string) {
    this.attributes.set(name, value);
  }

  getAttribute(name: string) {
    return this.attributes.get(name) ?? null;
  }

  removeAttribute(name: string) {
    this.attributes.delete(name);
  }

  toggleAttribute(name: string, on: boolean) {
    if (on) this.setAttribute(name, "");
    else this.removeAttribute(name);
  }

  getContext() {
    return ctx;
  }

  getBoundingClientRect() {
    return { left: 10, top: 20, width: 210 };
  }
}

const pose: OverlayPose = { lon: 0, lat: 0, radius: 180, cx: 210, cy: 210, width: 420, height: 420, transform: "translateX(12px)" };

function setup(options?: MarkerOptions) {
  const root = new Node();
  const win = new EventTarget();
  const claim = vi.fn();
  let draw: ((next: OverlayPose) => void) | undefined;
  const globe = Object.assign(new Node(), {
    overlay: {
      overlayRoot: root,
      pose: null,
      subscribe(listener: (next: OverlayPose) => void) {
        draw = listener;
        return () => { draw = undefined; };
      },
      claim,
    },
  });
  vi.stubGlobal("window", win);
  const markers = attachMarkers(globe as unknown as OverlayElement, options);
  return { root, globe, win, claim, markers, draw: (next: OverlayPose) => draw?.(next) };
}

const pointer = (type: string, clientX: number, clientY: number, button = 0) => Object.assign(new Event(type), { clientX, clientY, button });

afterEach(() => vi.unstubAllGlobals());

test("the public overlay batches marker changes and draws only the visible groups at the current pose", async () => {
  const { root, draw, claim, markers } = setup({ maxLabels: 1 });
  markers.addAll([
    { id: "west", label: "West", description: "Western station", lon: -30, lat: 0, group: "stations", icon: "diamond" },
    { id: "east", label: "East", lon: 30, lat: 0, icon: "ring" },
    { id: "far", label: "Far", lon: 180, lat: 0, group: "stations" },
  ]);
  markers.add({ id: "centre", lon: 0, lat: 0, icon: "square" });
  await Promise.resolve();
  expect(markers.size).toBe(4);
  expect(markers.stats.renders).toBe(0);
  draw(pose);
  expect(markers.stats).toEqual({ markers: 3, clusters: 0, labels: 1, renders: 1 });
  expect(root.style.transform).toBe(pose.transform);
  const list = root.children.find((child) => child.className === "cm-list");
  expect(list?.children.map((child) => child.textContent)).toEqual(["4 places marked on the globe", "Western station", "East", "Far", "0.0, 0.0"]);
  expect(claim).toHaveBeenLastCalledWith(markers, expect.arrayContaining([expect.objectContaining({ width: 20 })]), [expect.objectContaining({ height: 20 })]);

  expect(markers.toggleGroup("stations")).toBe(false);
  markers.update("centre", { lon: 180 });
  markers.remove("east");
  await Promise.resolve();
  expect(markers.stats).toEqual({ markers: 0, clusters: 0, labels: 0, renders: 2 });
  expect(markers.get("centre")?.lon).toBe(180);
  expect(markers.groups()).toEqual([{ name: "stations", count: 2, visible: false }]);
  expect(list?.children.map((child) => child.textContent)).toEqual(["1 place marked on the globe", "0.0, 180.0"]);

  markers.showGroup("stations");
  draw({ ...pose, lon: 180 });
  expect(markers.stats.markers).toBe(0);
  expect(markers.stats.clusters).toBe(1);
  markers.clear();
  await Promise.resolve();
  expect(markers.list()).toEqual([]);
  expect(markers.stats.clusters).toBe(0);
  markers.detach();
  expect(root.children).toEqual([]);
  expect(root.style.transform).toBe("");
  expect(claim).toHaveBeenLastCalledWith(markers, []);
  const renders = markers.stats.renders;
  draw(pose);
  expect(markers.stats.renders).toBe(renders);
});

test("a click identifies a cluster or a marker at scaled coordinates, and a drag does not pick", async () => {
  const { globe, win, draw, markers } = setup();
  const picks: MarkerEventDetail[] = [];
  globe.addEventListener("chikyu-marker-click", (event) => picks.push((event as CustomEvent<MarkerEventDetail>).detail));
  markers.addAll([
    { id: "a", lon: -1, lat: 0 },
    { id: "b", lon: 1, lat: 0 },
    { id: "station", lon: 30, lat: 0, data: { code: "A" } },
  ]);
  draw(pose);
  await Promise.resolve();
  expect(markers.stats).toMatchObject({ markers: 1, clusters: 1 });

  globe.dispatchEvent(pointer("pointerdown", 115, 125));
  win.dispatchEvent(pointer("pointerup", 122, 125));
  expect(picks).toEqual([]);
  globe.dispatchEvent(pointer("pointerdown", 115, 125));
  win.dispatchEvent(pointer("pointerup", 115, 125));
  expect(picks).toEqual([{ marker: null, cluster: ["a", "b"], x: 210, y: 210 }]);
  globe.dispatchEvent(pointer("pointerdown", 160, 125));
  win.dispatchEvent(pointer("pointerup", 160, 125));
  expect(picks[1]).toMatchObject({ x: 300, y: 210, marker: { id: "station", data: { code: "A" } } });

  markers.detach();
  globe.dispatchEvent(pointer("pointerdown", 160, 125));
  win.dispatchEvent(pointer("pointerup", 160, 125));
  expect(picks).toHaveLength(2);
});

const labels = (root: Node) => root.children.find((child) => child.className === "cm-labels")!.children;

test("a new label or description reaches a label already on screen", async () => {
  const { root, draw, markers } = setup();
  markers.add({ id: "a", label: "Old", lon: 0, lat: 0 });
  await Promise.resolve();
  draw(pose);
  markers.update("a", { label: "New", description: "A new place" });
  await Promise.resolve();
  expect(labels(root)[0]!.textContent).toBe("New");
  expect(labels(root)[0]!.attributes.get("aria-label")).toBe("A new place");
});

test("markers changed round `detach` draw nothing and claim no room", async () => {
  const { draw, claim, markers } = setup();
  draw(pose);
  markers.add({ id: "a", label: "A", lon: 0, lat: 0 });
  markers.detach();
  markers.add({ id: "b", label: "B", lon: 1, lat: 0 });
  await Promise.resolve();
  expect(claim).toHaveBeenLastCalledWith(markers, []);
});
