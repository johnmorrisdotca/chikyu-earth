// The moves of `flyTo` and `goToPlace` that both 3D elements run: how low one may come, which move is running, and the frames that carry it.
import { descentFloorKm, FLY_HEIGHT_KM, FLY_MIN_KM, flyAt, flyStateAt, type FlyPhase, type FlyPlan, type FlyPoint, type FlyState } from "./fly.ts";

/** What the controls say a reader's own hand did: any of these ends a move where it is. */
export const HANDS = new Set(["drag", "pinch", "wheel", "key", "zoom", "pan", "front", "fit"]);

type Held = "no-finer" | "zoom-max" | null;
type Reason = "arrived" | "redirected" | "stopped";
interface End {
  reason: Reason;
  lon: number;
  lat: number;
  phase: FlyPhase;
  heightKm: number;
  held: Held;
}

/** The part of a fly-to that is asked for and the height it may come down to: all the way only where finer pictures lie under the place. */
export async function planDescent(lat: number, lon: number, options: { height?: number; phase?: FlyPhase }, finer: boolean): Promise<{ phase: FlyPhase; heightKm: number | null; held: Held }> {
  const phase = options.phase ?? "both";
  const heightKm = phase === "across" ? null : Math.max(FLY_MIN_KM, Number.isFinite(options.height) ? options.height! : FLY_HEIGHT_KM);
  if (heightKm === null) return { phase, heightKm, held: null };
  // only with finer pictures asked for is it worth knowing whether the place is on land: the outlines are loaded then, and once
  const land = finer ? await import("../place/land.ts").then(({ landAt }) => landAt(lon, lat)).then((answer) => answer.country !== null || answer.near !== null) : false;
  const floor = descentFloorKm({ finer, land, lat });
  return floor !== null && floor > heightKm ? { phase, heightKm: floor, held: "no-finer" } : { phase, heightKm, held: null };
}

export interface Move {
  plan: FlyPlan;
  phase: FlyPhase;
  to: { lon: number; lat: number };
  held: Held;
  signal?: AbortSignal;
  /** A shared control bar bound to the view: a change it makes for a hand ends the move too. */
  bar: Element | null;
  /** The height the camera is at now, in kilometres. */
  heightKm(): number;
  /** Hands one point of the move to the view. */
  show(point: FlyPoint, final: boolean): void;
  /** Whether the view can still be moved. */
  goesOn(): boolean;
  done?(end: End): void;
}

export function createFlights<M extends Move>(element: HTMLElement) {
  let running: (M & { finish(reason: Reason): void }) | null = null;
  /** Counts the moves asked for, so one still finding its floor knows a later one took over. */
  let asks = 0;
  /** A frame of the move is asked for and not yet run. */
  let asked = false;
  const counts = { moves: 0, redirects: 0, held: null as Held };

  const frame = (): void => {
    asked = false;
    const move = running;
    if (!move) return;
    if (!element.isConnected || !move.goesOn()) {
      move.finish("stopped");
      return;
    }
    const now = performance.now();
    const last = now >= move.plan.end;
    move.show(flyAt(move.plan, now), last);
    if (last) move.finish("arrived");
    else askFrame();
  };
  // once: a move that takes over another goes on in the frame already asked for
  const askFrame = (): void => {
    if (asked) return;
    asked = true;
    requestAnimationFrame(frame);
  };

  return {
    /** Notes a new ask; the answer says, later, whether it is still the latest. */
    ask(): () => boolean {
      asks += 1;
      const mine = asks;
      return () => mine === asks;
    },
    get current(): (M & { finish(reason: Reason): void }) | null {
      return running;
    },
    /** Ends the running move as taken over, and gives the state it had reached, for the next one to go on from. */
    takeOver(at: number): FlyState | null {
      if (!running) return null;
      const state = flyStateAt(running.plan, at);
      counts.redirects += 1;
      running.finish("redirected");
      return state;
    },
    /** A hand on the view, or the like: the move ends where it is. */
    stop(): void {
      running?.finish("stopped");
    },
    /** Starts `move`; `jump` goes straight to its end. `started` is told before the first step. */
    start(move: M, jump: boolean, started?: () => void): void {
      counts.moves += 1;
      counts.held = move.held;
      const abort = (): void => flight.finish("stopped");
      const hand = (event: Event): void => {
        if (HANDS.has((event as CustomEvent<{ reason?: string }>).detail?.reason ?? "")) flight.finish("stopped");
      };
      const flight = {
        ...move,
        finish: (reason: Reason): void => {
          if (running !== flight) return;
          running = null;
          move.signal?.removeEventListener("abort", abort);
          move.bar?.removeEventListener("kazoku-viewchange", hand);
          move.done?.({ reason, lon: move.to.lon, lat: move.to.lat, phase: move.phase, heightKm: move.heightKm(), held: move.held });
        },
      };
      running = flight;
      move.signal?.addEventListener("abort", abort, { once: true });
      move.bar?.addEventListener("kazoku-viewchange", hand);
      started?.();
      if (jump) {
        move.show(flyAt(move.plan, move.plan.end), true);
        flight.finish("arrived");
        return;
      }
      askFrame();
    },
    get stats(): { flying: boolean; phase: "across" | "down" | null; moves: number; redirects: number; held: Held } {
      return { flying: running !== null, phase: running ? (running.phase === "across" || performance.now() < running.plan.across ? "across" : "down") : null, ...counts };
    },
  };
}
