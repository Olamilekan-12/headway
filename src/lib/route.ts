import { isClosed, type Status } from "./status";

export type Stop = { key: string; title: string; status: Status };
export type StopPosition = "passed" | "here" | "ahead";
export type SegmentState = "travelled" | "next" | "ahead";

/**
 * Read a list of stops as a journey. Stops before the first unfinished one are passed, that one is
 * where the work is now, and the rest are ahead. A segment is travelled when the stop before it and
 * the stop it leads to are both finished; "next" is the one stretch leading into where the work is now.
 */
export function routeState(stops: readonly Stop[]): { positions: StopPosition[]; segments: SegmentState[]; here: number; percent: number } {
  const here = stops.findIndex((s) => !isClosed(s.status));
  const positions = stops.map<StopPosition>((_, i) => (here === -1 || i < here ? "passed" : i === here ? "here" : "ahead"));
  const segments = stops.slice(1).map<SegmentState>((s, i) => {
    if (isClosed(stops[i].status) && isClosed(s.status)) return "travelled";
    // Only the stretch leading into the current stop runs. Finished work further along does not make a second "now".
    return i + 1 === here ? "next" : "ahead";
  });
  const finished = stops.filter((s) => s.status === "done").length;
  return { positions, segments, here, percent: stops.length ? Math.round((finished / stops.length) * 100) : 0 };
}
