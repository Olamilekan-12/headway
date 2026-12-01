/**
 * Day service and night service. The choice is stored under one key, and a tiny script sets it on <html>
 * before the first paint, so the page never flashes the wrong one. With no stored choice it follows the system.
 */
export const SERVICE_KEY = "headway:service";
export type Service = "day" | "night";

export const resolveService = (stored: string | null, systemDark: boolean): Service => (stored === "day" || stored === "night" ? stored : systemDark ? "night" : "day");

/** Runs inline in <head>. Kept as a string so it can run before React and before any bundle loads. */
export const serviceBootScript = `(function(){try{var s=localStorage.getItem(${JSON.stringify(SERVICE_KEY)});var d=window.matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.dataset.service=(s==="day"||s==="night")?s:(d?"night":"day")}catch(e){document.documentElement.dataset.service="day"}})()`;

/**
 * Change service. Where the browser supports view transitions, the new service spreads out as a circle from
 * the point that was pressed; otherwise, and whenever the reader prefers less motion, it simply changes.
 */
export function changeService(target: Service, origin?: { x: number; y: number }) {
  const apply = () => {
    document.documentElement.dataset.service = target;
    try {
      localStorage.setItem(SERVICE_KEY, target);
    } catch {
      // Storage can be blocked. The choice still applies until the page is closed.
    }
  };
  const doc = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void> } };
  if (!doc.startViewTransition || !origin || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return apply();
  const { x, y } = origin;
  const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  doc.startViewTransition(apply).ready.then(() => {
    document.documentElement.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] }, { duration: 750, easing: "cubic-bezier(0.16, 1, 0.3, 1)", pseudoElement: "::view-transition-new(root)" });
  });
}
